/**
 * Importación de combinaciones (variantes) por CSV: upsert real por referencia.
 *
 * Cada fila se identifica por productoReferencia + referencia (índice único
 * Variante_productoId_referencia_key):
 *  - si la combinación existe, se actualizan SOLO las columnas que traen valor;
 *    una columna ausente o vacía no se toca y el id no cambia;
 *  - si no existe, se crea en el producto indicado;
 *  - las combinaciones que no vienen en el CSV no se tocan; solo se borra con accion=delete.
 * Importar dos veces el mismo CSV deja la base igual (la segunda vez todo es «sin cambios»).
 *
 * El trabajo se hace en dos fases para que sea rápido y no quede a medias:
 *  1. planificarCombinaciones: carga de una vez productos, variantes y atributos y decide
 *     qué le pasa a cada fila (crear / actualizar / sin cambios / eliminar / error).
 *     La prevalidación es solo esta fase.
 *  2. aplicarLote: escribe un lote de filas dentro de una transacción.
 */
import type { PrismaClient } from "../../generated/prisma/client";
import {
  calcularEnlacesDeseados,
  cargarIndiceValoresAtributo,
  claveBD,
  mismosIds,
  normalizarReferencia,
  resolverValoresAtributo,
  sincronizarEnlaces,
  type IndiceValoresAtributo,
  type ValorAtributo,
} from "@/lib/variantes";

export type AccionPlan = "crear" | "actualizar" | "sinCambios" | "eliminar" | "error";

export type FilaPlan = {
  index: number;
  accion: AccionPlan;
  errores: string[];
  avisos: string[];
  productoId?: number;
  varianteId?: number;
  /** crear: datos completos de la variante; actualizar: solo las columnas que cambian */
  datos?: Record<string, any>;
  enlacesActuales?: number[];
  /** null = no se tocan los enlaces con atributos */
  enlacesDeseados?: number[] | null;
};

type Fila = Record<string, any>;

const CAMPOS_TEXTO = ["imagen", "imagenMuestra", "imagenesVariante", "color", "tamano", "tirador"] as const;

function texto(valor: unknown) {
  return String(valor ?? "").trim();
}

/** Una columna «trae valor» si viene en la fila y no está vacía. */
function traeValor(fila: Fila, campo: string) {
  return campo in fila && texto(fila[campo]) !== "";
}

function leerNumero(valor: unknown): number | null {
  const n = Number(texto(valor).replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

const redondear2 = (n: number) => Math.round(n * 100) / 100;

function separarLista(valor: unknown) {
  return String(valor ?? "")
    .split(/[|;\n,]/g)
    .map((parte) => parte.trim())
    .filter(Boolean);
}

export function accionDeFila(fila: Fila): "upsert" | "delete" {
  return texto(fila.accion).toLowerCase() === "delete" ? "delete" : "upsert";
}

/** Tokens de atributo de la fila y si sustituyen todos los enlaces (columna «atributos») o solo sus grupos. */
function tokensDeAtributo(fila: Fila) {
  const explicitos = separarLista(fila.atributos || fila.attributeValues || fila.atributoValores);
  if (explicitos.length) return { tokens: explicitos, reemplazarTodo: true };
  const tokens = (["color", "tamano", "tirador"] as const).filter((c) => traeValor(fila, c)).map((c) => texto(fila[c]));
  return { tokens, reemplazarTodo: false };
}

/** Divide una lista para no mandar cláusulas IN gigantes. */
function trozos<T>(lista: T[], tam = 1000) {
  const salida: T[][] = [];
  for (let i = 0; i < lista.length; i += tam) salida.push(lista.slice(i, i + tam));
  return salida;
}

type VarianteBD = {
  id: number;
  productoId: number;
  referencia: string | null;
  stock: number;
  precio_extra: number | null;
  imagen: string | null;
  imagenMuestra: string | null;
  imagenesVariante: string | null;
  color: string | null;
  tamano: string | null;
  tirador: string | null;
  varianteatributo: { atributoValorId: number; atributovalor: { atributoId: number } }[];
};

export async function planificarCombinaciones(db: PrismaClient, filas: Fila[]): Promise<FilaPlan[]> {
  const plan: FilaPlan[] = filas.map((_, index) => ({ index, accion: "error", errores: [], avisos: [] }));

  // ── 1. Comprobaciones de la propia fila y duplicados dentro del CSV ─────────
  const filasPorClave = new Map<string, number[]>();
  filas.forEach((fila, i) => {
    const productoRef = texto(fila.productoReferencia);
    const referencia = normalizarReferencia(fila.referencia);
    if (!productoRef) plan[i].errores.push("Falta productoReferencia");
    if (!referencia) plan[i].errores.push("Falta referencia");
    if (productoRef && referencia) {
      const clave = `${claveBD(productoRef)}|${claveBD(referencia)}`;
      filasPorClave.set(clave, [...(filasPorClave.get(clave) ?? []), i]);
    }
  });
  for (const indices of filasPorClave.values()) {
    if (indices.length < 2) continue;
    const numeros = indices.map((i) => i + 1).join(", ");
    for (const i of indices) {
      plan[i].errores.push(`La referencia ${texto(filas[i].referencia)} está repetida en el CSV (filas ${numeros})`);
    }
  }

  // ── 2. Productos ─────────────────────────────────────────────────────────────
  const referenciasProducto = [...new Set(filas.map((f) => texto(f.productoReferencia)).filter(Boolean))];
  const productoPorClave = new Map<string, { id: number; referencia: string | null }>();
  for (const trozo of trozos(referenciasProducto)) {
    const productos = await db.producto.findMany({
      where: { referencia: { in: trozo } },
      select: { id: true, referencia: true },
      orderBy: { id: "asc" },
    });
    for (const p of productos) {
      const clave = claveBD(p.referencia);
      if (!productoPorClave.has(clave)) productoPorClave.set(clave, p);
    }
  }

  // ── 3. Variantes actuales de esos productos ──────────────────────────────────
  const idsProducto = [...new Set([...productoPorClave.values()].map((p) => p.id))];
  const variantePorClave = new Map<string, VarianteBD>();
  const clavesRepetidasEnBD = new Map<string, number[]>();
  for (const trozo of trozos(idsProducto, 200)) {
    const variantes = (await db.variante.findMany({
      where: { productoId: { in: trozo } },
      select: {
        id: true,
        productoId: true,
        referencia: true,
        stock: true,
        precio_extra: true,
        imagen: true,
        imagenMuestra: true,
        imagenesVariante: true,
        color: true,
        tamano: true,
        tirador: true,
        varianteatributo: { select: { atributoValorId: true, atributovalor: { select: { atributoId: true } } } },
      },
      orderBy: { id: "asc" },
    })) as VarianteBD[];
    for (const v of variantes) {
      if (v.referencia === null) continue;
      const clave = `${v.productoId}|${claveBD(v.referencia)}`;
      const previa = variantePorClave.get(clave);
      if (previa) {
        clavesRepetidasEnBD.set(clave, [...(clavesRepetidasEnBD.get(clave) ?? [previa.id]), v.id]);
      } else {
        variantePorClave.set(clave, v);
      }
    }
  }

  // ── 4. Atributos (solo si alguna fila los trae) ─────────────────────────────
  let indiceAtributos: IndiceValoresAtributo | null = null;
  if (filas.some((f) => accionDeFila(f) === "upsert" && tokensDeAtributo(f).tokens.length > 0)) {
    indiceAtributos = await cargarIndiceValoresAtributo(db);
  }

  // ── 5. Decidir qué pasa con cada fila ────────────────────────────────────────
  filas.forEach((fila, i) => {
    const p = plan[i];
    if (p.errores.length) return;

    const productoRef = texto(fila.productoReferencia);
    const referencia = normalizarReferencia(fila.referencia)!;
    const producto = productoPorClave.get(claveBD(productoRef));
    if (!producto) {
      p.errores.push(`No existe el producto: ${productoRef}`);
      return;
    }
    p.productoId = producto.id;

    const clave = `${producto.id}|${claveBD(referencia)}`;
    const repetidas = clavesRepetidasEnBD.get(clave);
    if (repetidas) {
      p.errores.push(`La referencia ${referencia} está repetida en el producto ${productoRef} (variantes ${repetidas.join(", ")}); corrígelo antes de importar`);
      return;
    }
    const actual = variantePorClave.get(clave);

    if (accionDeFila(fila) === "delete") {
      if (!actual) {
        p.errores.push(`No existe la combinación: ${productoRef} / ${referencia}`);
        return;
      }
      p.accion = "eliminar";
      p.varianteId = actual.id;
      return;
    }

    // Columnas con valor
    const nuevos: Record<string, any> = {};
    if (traeValor(fila, "stock")) {
      const n = leerNumero(fila.stock);
      if (n === null) p.errores.push(`Stock no válido: ${texto(fila.stock)}`);
      else nuevos.stock = Math.trunc(n);
    }
    if (traeValor(fila, "precio_extra")) {
      const n = leerNumero(fila.precio_extra);
      if (n === null) p.errores.push(`precio_extra no válido: ${texto(fila.precio_extra)}`);
      else nuevos.precio_extra = redondear2(n);
    }
    for (const campo of CAMPOS_TEXTO) {
      if (traeValor(fila, campo)) nuevos[campo] = texto(fila[campo]);
    }

    // Atributos
    const { tokens, reemplazarTodo } = tokensDeAtributo(fila);
    let valoresNuevos: ValorAtributo[] | null = null;
    if (tokens.length && indiceAtributos) {
      const { valores, noEncontrados } = resolverValoresAtributo(tokens, indiceAtributos);
      for (const valor of noEncontrados) p.errores.push(`No existe el valor de atributo: ${valor}`);
      valoresNuevos = valores;
    }
    if (p.errores.length) return;

    if (!actual) {
      p.accion = "crear";
      p.datos = {
        productoId: producto.id,
        referencia,
        stock: 0,
        precio_extra: 0,
        imagen: null,
        imagenMuestra: null,
        imagenesVariante: null,
        color: null,
        tamano: null,
        tirador: null,
        ...nuevos,
      };
      p.enlacesActuales = [];
      p.enlacesDeseados = valoresNuevos ? [...new Set(valoresNuevos.map((v) => v.id))] : null;
      return;
    }

    // Existe: solo lo que cambia
    p.varianteId = actual.id;
    const cambios: Record<string, any> = {};
    if (actual.referencia !== referencia) cambios.referencia = referencia; // mismo valor salvo mayúsculas/acentos
    if ("stock" in nuevos && nuevos.stock !== actual.stock) cambios.stock = nuevos.stock;
    if ("precio_extra" in nuevos && nuevos.precio_extra !== redondear2(actual.precio_extra ?? 0)) cambios.precio_extra = nuevos.precio_extra;
    for (const campo of CAMPOS_TEXTO) {
      if (campo in nuevos && nuevos[campo] !== (actual[campo] ?? null)) cambios[campo] = nuevos[campo];
    }

    const actuales: ValorAtributo[] = actual.varianteatributo.map((va) => ({ id: va.atributoValorId, atributoId: va.atributovalor.atributoId }));
    p.enlacesActuales = actuales.map((v) => v.id);
    p.enlacesDeseados = null;
    if (valoresNuevos) {
      const deseados = calcularEnlacesDeseados(actuales, valoresNuevos, reemplazarTodo);
      if (!mismosIds(p.enlacesActuales, deseados)) p.enlacesDeseados = deseados;
    }

    p.datos = cambios;
    p.accion = Object.keys(cambios).length || p.enlacesDeseados ? "actualizar" : "sinCambios";
  });

  // ── 6. Aviso: referencia nueva en este producto que ya usa otro producto ─────
  // Productos distintos pueden compartir numeración, así que no es error: se crea
  // en el producto del CSV y nunca se mueve de producto.
  const aCrear = plan.filter((p) => p.accion === "crear");
  if (aCrear.length) {
    const refs = [...new Set(aCrear.map((p) => p.datos!.referencia as string))];
    const enOtros = new Map<string, Set<string>>();
    for (const trozo of trozos(refs)) {
      const otras = await db.variante.findMany({
        where: { referencia: { in: trozo } },
        select: { referencia: true, productoId: true, producto: { select: { referencia: true } } },
      });
      for (const o of otras) {
        const clave = claveBD(o.referencia);
        const conjunto = enOtros.get(clave) ?? new Set<string>();
        conjunto.add(`${o.productoId}|${o.producto?.referencia ?? o.productoId}`);
        enOtros.set(clave, conjunto);
      }
    }
    for (const p of aCrear) {
      const otros = [...(enOtros.get(claveBD(p.datos!.referencia)) ?? [])]
        .filter((x) => Number(x.split("|")[0]) !== p.productoId)
        .map((x) => x.split("|")[1]);
      if (otros.length) {
        p.avisos.push(
          `La referencia ${p.datos!.referencia} ya existe en el producto ${otros.join(", ")}; se crea igualmente en ${texto(filas[p.index].productoReferencia)}`
        );
      }
    }
  }

  for (const p of plan) if (p.errores.length) p.accion = "error";
  return plan;
}

/** Escribe un lote de filas planificadas en una sola transacción: o entra entero o no entra nada. */
export async function aplicarLote(db: PrismaClient, lote: FilaPlan[]) {
  const escribir = lote.filter((p) => p.accion === "crear" || p.accion === "actualizar" || p.accion === "eliminar");
  if (!escribir.length) return;

  // Las actualizaciones con exactamente los mismos cambios (lo normal: «stock = N») van en
  // un solo UPDATE ... WHERE id IN (...). La referencia nunca se agrupa: es única por producto.
  const agrupadas = new Map<string, { datos: Record<string, any>; ids: number[] }>();
  for (const p of escribir) {
    if (p.accion !== "actualizar" || !p.datos || !Object.keys(p.datos).length || "referencia" in p.datos) continue;
    const clave = JSON.stringify(Object.entries(p.datos).sort(([a], [b]) => a.localeCompare(b)));
    const grupo = agrupadas.get(clave) ?? { datos: p.datos, ids: [] };
    grupo.ids.push(p.varianteId!);
    agrupadas.set(clave, grupo);
  }
  const yaAgrupada = new Set([...agrupadas.values()].flatMap((g) => g.ids));

  await db.$transaction(
    async (tx) => {
      for (const { datos, ids } of agrupadas.values()) {
        await tx.variante.updateMany({ where: { id: { in: ids } }, data: datos });
      }
      for (const p of escribir) {
        if (p.accion === "eliminar") {
          await tx.variante.delete({ where: { id: p.varianteId! } });
        } else if (p.accion === "crear") {
          const creada = await tx.variante.create({ data: p.datos as any, select: { id: true } });
          if (p.enlacesDeseados?.length) await sincronizarEnlaces(tx, creada.id, [], p.enlacesDeseados);
        } else {
          if (p.datos && Object.keys(p.datos).length && !yaAgrupada.has(p.varianteId!)) {
            await tx.variante.update({ where: { id: p.varianteId! }, data: p.datos });
          }
          if (p.enlacesDeseados) await sincronizarEnlaces(tx, p.varianteId!, p.enlacesActuales ?? [], p.enlacesDeseados);
        }
      }
    },
    { maxWait: 15_000, timeout: 120_000 }
  );
}

/** Mensaje legible para un fallo de escritura de un lote. */
export function mensajeErrorLote(error: any) {
  if (error?.code === "P2002") return "ya existe una combinación con esa referencia en el producto (índice único)";
  return String(error?.message ?? error ?? "Error desconocido").split("\n").filter(Boolean).pop() ?? "Error desconocido";
}
