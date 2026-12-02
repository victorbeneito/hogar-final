/**
 * Utilidades compartidas para las combinaciones (variantes) de producto.
 *
 * Las usan el importador de combinaciones y el guardado de la ficha de producto,
 * que ahora actualizan las variantes en su sitio en vez de borrarlas y crearlas:
 * el id de una variante no debe cambiar, porque lo guardan las líneas de pedido
 * (pedidoproducto.varianteIdRef, ON DELETE SET NULL) y los carritos.
 */

/**
 * Clave de comparación equivalente a la collation utf8mb4_unicode_ci de la base:
 * sin distinguir mayúsculas ni acentos, e ignorando espacios finales.
 * Con ella, lo que se compara en memoria coincide con lo que haría un WHERE.
 * (Ejemplo real: el CSV trae «Ara 105-Gris Marron» y el valor guardado es «Marrón».)
 */
export function claveBD(valor: unknown): string {
  return String(valor ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+$/, "");
}

/** Referencia de variante normalizada: recortada, y vacía pasa a null (el índice único admite varios NULL). */
export function normalizarReferencia(valor: unknown): string | null {
  const texto = String(valor ?? "").trim();
  return texto ? texto : null;
}

export type ValorAtributo = { id: number; atributoId: number };

export type IndiceValoresAtributo = {
  porId: Map<number, ValorAtributo>;
  porValor: Map<string, ValorAtributo>;
};

/**
 * Índice en memoria de atributovalor. Para un mismo texto se queda con el de id más
 * bajo, que es lo que devolvía el antiguo findFirst({ where: { valor } }) (no hay
 * índice por valor, así que MariaDB recorre la tabla en orden de clave primaria).
 */
export function indexarValoresAtributo(valores: { id: number; atributoId: number; valor: string }[]): IndiceValoresAtributo {
  const porId = new Map<number, ValorAtributo>();
  const porValor = new Map<string, ValorAtributo>();
  for (const v of [...valores].sort((a, b) => a.id - b.id)) {
    const item = { id: v.id, atributoId: v.atributoId };
    porId.set(v.id, item);
    const clave = claveBD(v.valor.trim());
    if (!porValor.has(clave)) porValor.set(clave, item);
  }
  return { porId, porValor };
}

export async function cargarIndiceValoresAtributo(db: {
  atributovalor: { findMany: (args: any) => Promise<{ id: number; atributoId: number; valor: string }[]> };
}) {
  const valores = await db.atributovalor.findMany({ select: { id: true, atributoId: true, valor: true } });
  return indexarValoresAtributo(valores);
}

/**
 * Convierte los textos de una combinación (color, tamaño, tirador o una lista de
 * valores/ids) en valores de atributo. Un token numérico entero se toma como id
 * de atributovalor, igual que hacía el importador.
 */
export function resolverValoresAtributo(tokens: string[], indice: IndiceValoresAtributo) {
  const valores: ValorAtributo[] = [];
  const noEncontrados: string[] = [];
  const vistos = new Set<number>();

  for (const token of tokens) {
    const limpio = String(token ?? "").trim();
    if (!limpio) continue;
    const comoId = Number(limpio);
    const valor = Number.isInteger(comoId) ? indice.porId.get(comoId) : indice.porValor.get(claveBD(limpio));
    if (!valor) {
      noEncontrados.push(Number.isInteger(comoId) ? `con id ${comoId}` : limpio);
      continue;
    }
    if (!vistos.has(valor.id)) {
      vistos.add(valor.id);
      valores.push(valor);
    }
  }

  return { valores, noEncontrados };
}

/**
 * Enlaces que debe tener la variante después de aplicar los valores nuevos.
 * - reemplazarTodo: la lista nueva sustituye a todos los enlaces (columna «atributos»).
 * - si no: solo se sustituyen los enlaces de los atributos (grupos) que traen valor;
 *   por ejemplo, si llega color y no tamaño, el enlace de tamaño se conserva.
 */
export function calcularEnlacesDeseados(actuales: ValorAtributo[], nuevos: ValorAtributo[], reemplazarTodo: boolean): number[] {
  if (reemplazarTodo) return [...new Set(nuevos.map((v) => v.id))].sort((a, b) => a - b);
  const gruposNuevos = new Set(nuevos.map((v) => v.atributoId));
  const conservados = actuales.filter((v) => !gruposNuevos.has(v.atributoId)).map((v) => v.id);
  return [...new Set([...conservados, ...nuevos.map((v) => v.id)])].sort((a, b) => a - b);
}

export function mismosIds(a: number[], b: number[]) {
  if (a.length !== b.length) return false;
  const sa = [...a].sort((x, y) => x - y);
  const sb = [...b].sort((x, y) => x - y);
  return sa.every((v, i) => v === sb[i]);
}

type TxEnlaces = {
  varianteatributo: {
    deleteMany: (args: any) => Promise<unknown>;
    createMany: (args: any) => Promise<unknown>;
  };
};

/** Deja los enlaces de la variante exactamente como `deseados`, tocando solo la diferencia. */
export async function sincronizarEnlaces(tx: TxEnlaces, varianteId: number, actuales: number[], deseados: number[]) {
  const sobran = actuales.filter((id) => !deseados.includes(id));
  const faltan = deseados.filter((id) => !actuales.includes(id));
  if (sobran.length) {
    await tx.varianteatributo.deleteMany({ where: { varianteId, atributoValorId: { in: sobran } } });
  }
  if (faltan.length) {
    await tx.varianteatributo.createMany({
      data: faltan.map((atributoValorId) => ({ varianteId, atributoValorId })),
      skipDuplicates: true,
    });
  }
}
