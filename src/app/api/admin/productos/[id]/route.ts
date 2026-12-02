import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { canEdit } from "@/lib/adminAuth";
import {
  cargarIndiceValoresAtributo,
  claveBD,
  mismosIds,
  normalizarReferencia,
  resolverValoresAtributo,
  sincronizarEnlaces,
  type IndiceValoresAtributo,
} from "@/lib/variantes";

type Params = { params: Promise<{ id: string }> };

type VarianteFormulario = Record<string, any>;

/** Datos de una variante tal como llegan del formulario (mismas conversiones que antes). */
function datosVariante(v: VarianteFormulario) {
  const precioExtra = v.precio_extra ? parseFloat(v.precio_extra) : 0;
  const stock = v.stock ? parseInt(v.stock) : 0;
  return {
    color:            v.color            ?? null,
    imagenMuestra:    v.imagenMuestra    ?? null,
    imagen:           v.imagen           ?? null,
    imagenesVariante: v.imagenesVariante ?? null,
    tamano:           v.tamano           ?? null,
    tirador:          v.tirador          ?? null,
    precio_extra:     parseFloat((Number.isFinite(precioExtra) ? precioExtra : 0).toFixed(2)),
    stock:            Number.isFinite(stock) ? stock : 0,
    referencia:       normalizarReferencia(v.referencia),
  };
}

/** Primera referencia que se repite entre las combinaciones del formulario (índice único productoId + referencia). */
function referenciaRepetida(variantes: VarianteFormulario[]) {
  const vistas = new Set<string>();
  for (const v of variantes) {
    const ref = normalizarReferencia(v.referencia);
    if (!ref) continue;
    const clave = claveBD(ref);
    if (vistas.has(clave)) return ref;
    vistas.add(clave);
  }
  return null;
}

const tokensAtributo = (d: { color: string | null; tamano: string | null; tirador: string | null }) =>
  [d.color, d.tamano, d.tirador].map((t) => String(t ?? "").trim()).filter(Boolean);

async function sincronizarVariantesProducto(
  tx: any,
  productoId: number,
  variantes: VarianteFormulario[],
  indice: IndiceValoresAtributo | null
) {
  const actuales: any[] = await tx.variante.findMany({
    where: { productoId },
    select: {
      id: true, referencia: true, stock: true, imagen: true, color: true, imagenMuestra: true,
      imagenesVariante: true, precio_extra: true, tamano: true, tirador: true,
      varianteatributo: { select: { atributoValorId: true } },
    },
  });
  const porId = new Map(actuales.map((v) => [v.id, v]));

  // Las que traen un id de este producto se actualizan; el resto son nuevas.
  const conservadas = new Set<number>();
  const actualizar: { actual: any; datos: ReturnType<typeof datosVariante> }[] = [];
  const crear: ReturnType<typeof datosVariante>[] = [];
  for (const v of variantes) {
    const vid = Number(v.id);
    if (porId.has(vid) && !conservadas.has(vid)) {
      conservadas.add(vid);
      actualizar.push({ actual: porId.get(vid), datos: datosVariante(v) });
    } else {
      crear.push(datosVariante(v));
    }
  }

  // 1. Borrar solo las que se han quitado en el formulario
  const quitar = actuales.filter((v) => !conservadas.has(v.id)).map((v) => v.id);
  if (quitar.length) await tx.variante.deleteMany({ where: { id: { in: quitar } } });

  // 2. Liberar antes las referencias que cambian, por si dos combinaciones se intercambian la referencia
  const cambianRef = actualizar.filter(({ actual, datos }) => datos.referencia !== actual.referencia).map(({ actual }) => actual.id);
  if (cambianRef.length) await tx.variante.updateMany({ where: { id: { in: cambianRef } }, data: { referencia: null } });

  // 3. Actualizar solo las que cambian
  for (const { actual, datos } of actualizar) {
    const cambios: Record<string, any> = {};
    for (const [campo, valor] of Object.entries(datos)) {
      const previo = campo === "precio_extra" ? parseFloat(Number(actual.precio_extra ?? 0).toFixed(2)) : actual[campo];
      if (valor !== previo || (campo === "referencia" && cambianRef.includes(actual.id))) cambios[campo] = valor;
    }
    if (Object.keys(cambios).length) await tx.variante.update({ where: { id: actual.id }, data: cambios });

    // Enlaces con atributos: se cambian los que correspondían a los textos viejos por los de los nuevos
    if (indice && ["color", "tamano", "tirador"].some((c) => c in cambios)) {
      const enlacesActuales: number[] = actual.varianteatributo.map((va: any) => va.atributoValorId);
      const viejos = new Set(resolverValoresAtributo(tokensAtributo(actual), indice).valores.map((v) => v.id));
      const nuevos = resolverValoresAtributo(tokensAtributo(datos), indice).valores.map((v) => v.id);
      const deseados = [...new Set([...enlacesActuales.filter((idValor) => !viejos.has(idValor)), ...nuevos])];
      if (!mismosIds(enlacesActuales, deseados)) await sincronizarEnlaces(tx, actual.id, enlacesActuales, deseados);
    }
  }

  // 4. Crear las nuevas, con sus enlaces a atributos (antes se creaban sin ellos)
  for (const datos of crear) {
    const creada = await tx.variante.create({ data: { productoId, ...datos }, select: { id: true } });
    if (indice) {
      const enlaces = resolverValoresAtributo(tokensAtributo(datos), indice).valores.map((v) => v.id);
      if (enlaces.length) await sincronizarEnlaces(tx, creada.id, [], enlaces);
    }
  }
}


// ── GET — carga producto completo ─────────────────────────────────
export async function GET(_req: NextRequest, { params }: Params) {
  const { id: idStr } = await params;
  const id = Number(idStr);

  if (!Number.isInteger(id)) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }

  const producto = await prisma.producto.findUnique({
    where: { id },
    select: {
      id: true,
      nombre: true,
      referencia: true,
      precio: true,
      precioOferta: true,
      stock: true,
      activo: true,
      destacado: true,
      tieneVariantes: true,
      productoimagen: {
        orderBy: { orden: "asc" },
        select: { id: true, url: true, orden: true, esPortada: true },
      },
          variante: {
            select: {
              id: true,
              productoId: true,
              referencia: true,
              stock: true,
              imagen: true,
              color: true,
              imagenMuestra: true,
              imagenesVariante: true,
              precio_extra: true,
              tamano: true,
              tirador: true,
            },
      },
      productocategoria: {
        select: {
          categoria: {
            select: { id: true, nombre: true },
          },
        },
        take: 3,
      },
      marca: {
        select: { id: true, nombre: true },
      },
      reglaimpuesto: {
        select: { id: true, nombre: true, porcentaje: true },
      },
      composicion: true,
    },
  });

  if (!producto) {
    return NextResponse.json({ error: "Producto no encontrado" }, { status: 404 });
  }

  return NextResponse.json(producto);
}


// ── PUT — actualiza producto ──────────────────────────────────────
export async function PUT(req: NextRequest, { params }: Params) {
  if (!canEdit(req)) {
    return NextResponse.json({ error: "No tienes permiso para editar productos" }, { status: 403 });
  }

  const { id: idStr } = await params;
  const id = Number(idStr);

if (!Number.isInteger(id)) {
  return NextResponse.json({ error: "ID inválido" }, { status: 400 });
}
  if (isNaN(id)) return NextResponse.json({ error: "ID inválido" }, { status: 400 });

  const body = await req.json();
  const { imagenes, variantes, categoriaId, ...campos } = body;
  if (!campos.referencia) {
    return NextResponse.json({ error: "La referencia es obligatoria" }, { status: 400 });
  }
  if (Array.isArray(variantes)) {
    const repetida = referenciaRepetida(variantes);
    if (repetida) {
      return NextResponse.json(
        { error: `La referencia «${repetida}» está repetida en las combinaciones de este producto. Cada combinación necesita una referencia distinta (o dejarla vacía).` },
        { status: 400 }
      );
    }
  }

  const reglaImpuestoDefault = await prisma.reglaimpuesto.findFirst({
    where: {
      OR: [
        { nombre: "IVA GENERAL" },
        { porcentaje: 21 },
      ],
    },
  });

  const indiceAtributos = Array.isArray(variantes) && variantes.length > 0
    ? await cargarIndiceValoresAtributo(prisma)
    : null;

  try {
    const producto = await prisma.$transaction(async (tx) => {

      // 1. Actualizar campos del producto
      await tx.producto.update({
        where: { id },
        data: {
          nombre:               campos.nombre,
          referencia:           campos.referencia,
          resumen:              campos.resumen              ?? null,
          descripcion:          campos.descripcion          ?? null,
          descripcion_html:     campos.descripcion_html     ?? null,
          precio:               parseFloat(campos.precio)   || 0,
          precioOferta:         campos.precioOferta         ? parseFloat(campos.precioOferta)  : null,
          precioCoste:          campos.precioCoste          ? parseFloat(campos.precioCoste)   : null,
           reglaImpuestoId:      campos.reglaImpuestoId      ?? reglaImpuestoDefault?.id ?? null,
          stock:                parseInt(campos.stock)      || 0,
          stockMinimo:          parseInt(campos.stockMinimo) || 0,
          activo:               campos.activo               ?? true,
          destacado:            campos.destacado            ?? false,
          enOferta:             campos.enOferta             ?? false,
          visibilidad:          campos.visibilidad          ?? "tienda",
          condicion:            campos.condicion            ?? "nuevo",
          mostrarCondicion:     campos.mostrarCondicion     ?? false,
          disponiblePedidos:    campos.disponiblePedidos    ?? true,
          soloWeb:              campos.soloWeb              ?? false,
          // ✅ CORREGIDO: etiquetas es String en BD
          etiquetas:            Array.isArray(campos.etiquetas)
                                  ? JSON.stringify(campos.etiquetas)
                                  : campos.etiquetas ?? null,
          ean13:                campos.ean13                ?? null,
          upc:                  campos.upc                  ?? null,
          isbn:                 campos.isbn                 ?? null,
          tieneVariantes:       campos.tieneVariantes       ?? false,
          anchura:              campos.anchura              ? parseFloat(campos.anchura)       : null,
          altura:               campos.altura               ? parseFloat(campos.altura)        : null,
          profundidad:          campos.profundidad          ? parseFloat(campos.profundidad)   : null,
          peso:                 campos.peso                 ? parseFloat(campos.peso)          : null,
          plazoEntregaStock:    campos.plazoEntregaStock    ?? null,
          plazoEntregaSinStock: campos.plazoEntregaSinStock ?? null,
          // ✅ CORREGIDO: parseFloat puede devolver NaN, usamos || en lugar de ??
          gastosEnvioExtra:     campos.gastosEnvioExtra     ? parseFloat(campos.gastosEnvioExtra) : 0,
          metaTitulo:           campos.metaTitulo           ?? null,
          metaDescripcion:      campos.metaDescripcion      ?? null,
          composicion:          campos.composicion          ?? null,
          slug:                 campos.slug                 ?? null,
          marcaId:              campos.marcaId              ?? null,
          updatedAt:            new Date(),
        },
      });

      // 2. Sincronizar categoría
      // ✅ CORREGIDO: productocategoria en minúsculas
      if (categoriaId !== undefined) {
        await tx.productocategoria.deleteMany({ where: { productoId: id } });
        if (categoriaId) {
          await tx.productocategoria.create({
            data: { productoId: id, categoriaId },
          });
        }
      }

      // 3. Sincronizar imágenes
      // ✅ CORREGIDO: productoimagen en minúsculas
      if (imagenes !== undefined) {
        await tx.productoimagen.deleteMany({ where: { productoId: id } });
        if (imagenes.length > 0) {
          await tx.productoimagen.createMany({
            data: imagenes.map((img: any, i: number) => ({
              productoId: id,
              url:        img.url,
              esPortada:  img.esPortada ?? i === 0,
              // El orden es el de la lista que manda el formulario (arrastrar y soltar).
              orden:      i,
            })),
          });
        }
      }

      // 4. Sincronizar variantes por id: se actualizan en su sitio, se crean las nuevas y
      //    solo se borran las que se han quitado en el formulario. Antes se borraban todas
      //    y se creaban de nuevo, y los pedidos perdían el enlace a su variante.
      if (Array.isArray(variantes)) {
        await sincronizarVariantesProducto(tx, id, variantes, indiceAtributos);
      }

      return tx.producto.findUnique({
        where: { id },
        // ✅ CORREGIDO: nombres de relaciones en minúsculas
        include: { productoimagen: true, variante: true },
      });
    }, { maxWait: 10_000, timeout: 60_000 });

    return NextResponse.json(producto);
  } catch (error) {
    console.error("Error al actualizar producto:", error);
    return NextResponse.json({ error: "Error al actualizar producto" }, { status: 500 });
  }
}

// ── DELETE — elimina producto ─────────────────────────────────────
export async function DELETE(req: NextRequest, { params }: Params) {
  if (!canEdit(req)) {
    return NextResponse.json({ error: "No tienes permiso para eliminar productos" }, { status: 403 });
  }
  const { id: idStr } = await params;
  const id = Number(idStr); 
if (!Number.isInteger(id)) {
  return NextResponse.json({ error: "ID inválido" }, { status: 400 });
}
  if (isNaN(id)) return NextResponse.json({ error: "ID inválido" }, { status: 400 });

  try {
    await prisma.producto.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error al eliminar producto:", error);
    return NextResponse.json({ error: "Error al eliminar producto" }, { status: 500 });
  }
}
