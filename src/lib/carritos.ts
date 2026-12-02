/**
 * Carritos guardados en BD (`carritocompra` + `carritoitem`), para el panel de admin.
 *
 * El carrito de verdad vive en el localStorage del visitante; `cartService.syncCart`
 * manda una copia a `POST /api/carritos` cada vez que cambia. Esa copia es lo único
 * que ve la tienda de un carrito que no llega a pedido.
 */

/** Minutos sin tocar el carrito a partir de los cuales se da por abandonado. */
export const ABANDONO_MINUTOS = 30;

export const INCLUDE_CARRITO = {
  carritoitem: { orderBy: { id: "asc" as const } },
  cliente: {
    select: {
      id: true,
      nombre: true,
      apellidos: true,
      email: true,
      telefono: true,
      empresa: true,
      nif: true,
      direccion: true,
      direccionComplementaria: true,
      codigoPostal: true,
      ciudad: true,
      provincia: true,
      pais: true,
    },
  },
  pedido: {
    select: { id: true, numeroPedido: true, estado: true, estadoPago: true, totalFinal: true, fechaPedido: true },
  },
};

type OpcionesLinea = {
  tamano?: string | null;
  color?: string | null;
  tirador?: string | null;
};

/** Mismo formato que las líneas de pedido del checkout ("Tamaño : 140x180- Tirador : Derecha"). */
export function textoOpciones(item: OpcionesLinea): string {
  const partes: string[] = [];
  if (item.tamano) partes.push(`Tamaño : ${item.tamano}`);
  if (item.color) partes.push(`Color : ${item.color}`);
  if (item.tirador) partes.push(`Tirador : ${item.tirador}`);
  return partes.join("- ");
}

export function estadoCarrito(carrito: { pedido?: unknown; updatedAt?: Date | null; createdAt?: Date | null }) {
  if (carrito.pedido) return "convertido" as const;
  const ultima = new Date(carrito.updatedAt ?? carrito.createdAt ?? Date.now()).getTime();
  return Date.now() - ultima > ABANDONO_MINUTOS * 60 * 1000 ? ("abandonado" as const) : ("activo" as const);
}

export function mapCarrito(carrito: any) {
  const items = carrito.carritoitem || [];
  const c = carrito.cliente;

  return {
    id: carrito.id,
    sessionId: carrito.sessionId || "",
    clienteId: carrito.clienteId,
    cliente: c
      ? {
          id: c.id,
          nombre: `${c.nombre || ""} ${c.apellidos || ""}`.trim(),
          nombreSolo: c.nombre || "",
          apellidos: c.apellidos || "",
          email: c.email,
          telefono: c.telefono || "",
          empresa: c.empresa ?? null,
          nif: c.nif ?? null,
          direccion: c.direccion ?? null,
          direccionComplementaria: c.direccionComplementaria ?? null,
          codigoPostal: c.codigoPostal ?? null,
          ciudad: c.ciudad ?? null,
          provincia: c.provincia ?? null,
          pais: c.pais ?? null,
        }
      : null,
    // Contacto del invitado (sin cuenta) que llegó a escribirlo en el checkout
    contacto:
      carrito.email || carrito.nombre || carrito.telefono
        ? { email: carrito.email || "", nombre: carrito.nombre || "", telefono: carrito.telefono || "" }
        : null,
    total: Number(carrito.total ?? 0),
    totalItems: items.reduce((sum: number, item: any) => sum + Number(item.cantidad || 0), 0),
    estado: estadoCarrito(carrito),
    createdAt: carrito.createdAt?.toISOString?.() ?? null,
    updatedAt: carrito.updatedAt?.toISOString?.() ?? null,
    pedido: carrito.pedido
      ? {
          id: carrito.pedido.id,
          numeroPedido: carrito.pedido.numeroPedido,
          estado: carrito.pedido.estado,
          estadoPago: carrito.pedido.estadoPago ?? null,
          totalFinal: Number(carrito.pedido.totalFinal ?? 0),
          fechaPedido: carrito.pedido.fechaPedido?.toISOString?.() ?? null,
        }
      : null,
    items: items.map((item: any) => ({
      id: item.id,
      productoId: item.productoId,
      varianteId: item.varianteId,
      nombre: item.nombre,
      precio: Number(item.precio ?? 0),
      cantidad: Number(item.cantidad ?? 0),
      imagen: item.imagen || null,
      tamano: item.tamano ?? null,
      color: item.color ?? null,
      tirador: item.tirador ?? null,
      atributo: item.atributo ?? null,
      opciones: textoOpciones(item),
    })),
  };
}
