import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminFromRequest } from "@/lib/adminAuth";
import { getClienteFromRequest } from "@/lib/clienteAuth";
import { INCLUDE_CARRITO, mapCarrito } from "@/lib/carritos";

export const dynamic = "force-dynamic";

const texto = (value: unknown, max = 191) => {
  if (typeof value !== "string") return null;
  const limpio = value.trim();
  return limpio ? limpio.slice(0, max) : null;
};

// GET: listado para el panel. Devuelve nombre, email y teléfono de clientes, así
// que solo responde con sesión de administrador (cookie admin_token).
export async function GET(req: NextRequest) {
  if (!getAdminFromRequest(req)) {
    return NextResponse.json({ ok: false, error: "No autorizado" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q")?.trim() || "";
    const estado = searchParams.get("estado")?.trim() || "";
    const sortDir = searchParams.get("sortDir") === "asc" ? "asc" : "desc";

    const where = q
      ? {
          OR: [
            { sessionId: { contains: q } },
            { email: { contains: q } },
            { nombre: { contains: q } },
            { cliente: { is: { nombre: { contains: q } } } },
            { cliente: { is: { apellidos: { contains: q } } } },
            { cliente: { is: { email: { contains: q } } } },
            { carritoitem: { some: { nombre: { contains: q } } } },
          ],
        }
      : {};

    const carts = await prisma.carritocompra.findMany({
      where,
      include: INCLUDE_CARRITO,
      orderBy: { updatedAt: sortDir },
    });

    const mapped = carts.map(mapCarrito);
    const filtered = estado ? mapped.filter((cart) => cart.estado === estado) : mapped;

    return NextResponse.json({ ok: true, carritos: filtered });
  } catch (error: any) {
    console.error("Error GET carritos:", error);
    return NextResponse.json({ ok: false, error: error.message || "Error de servidor" }, { status: 500 });
  }
}

// POST: copia del carrito del navegador (cartService.syncCart). Abierto a propósito:
// lo llama cualquier visitante. Por eso el cliente sale del token verificado, nunca
// de un clienteId del body.
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const sessionId = texto(body.sessionId, 100);
    if (!sessionId) {
      return NextResponse.json({ ok: false, error: "Falta sessionId" }, { status: 400 });
    }

    const items = (Array.isArray(body.items) ? body.items : [])
      .map((item: any) => {
        const productoId = Number(item?.id);
        const cantidad = Math.floor(Number(item?.cantidad ?? 1));
        const precio = Number(item?.precioFinal ?? item?.precio ?? 0);
        const varianteId = Number(item?.varianteId);
        return {
          productoId,
          varianteId: Number.isInteger(varianteId) && varianteId > 0 ? varianteId : null,
          nombre: texto(item?.nombre) ?? `Producto ${productoId}`,
          precio: Number.isFinite(precio) ? precio : 0,
          cantidad,
          imagen: texto(item?.imagen, 2000),
          tamano: texto(item?.tamanoSeleccionado),
          color: texto(item?.colorSeleccionado),
          tirador: texto(item?.tiradorSeleccionado),
          atributo: texto(item?.atributo),
        };
      })
      // Una línea inválida no debe tirar el guardado de las demás
      .filter((item: any) => Number.isInteger(item.productoId) && item.productoId > 0 && item.cantidad >= 1)
      .map((item: any) => ({ ...item, cantidad: Math.min(item.cantidad, 999) }));

    const total = Math.round(items.reduce((sum: number, i: any) => sum + i.precio * i.cantidad, 0) * 100) / 100;

    const sesionCliente = getClienteFromRequest(req);
    const clienteId = sesionCliente
      ? (await prisma.cliente.findUnique({ where: { id: sesionCliente.clienteId }, select: { id: true } }))?.id ?? null
      : null;

    const contacto = body.contacto && typeof body.contacto === "object" ? body.contacto : null;
    const nombreContacto = contacto
      ? texto([contacto.nombre, contacto.apellidos].filter(Boolean).join(" "))
      : null;
    const datosContacto = contacto
      ? { email: texto(contacto.email), nombre: nombreContacto, telefono: texto(contacto.telefono) }
      : {};

    // Carrito vaciado: si no acabó en pedido no aporta nada, se borra.
    if (items.length === 0) {
      await prisma.carritocompra.deleteMany({ where: { sessionId, pedido: { is: null } } });
      return NextResponse.json({ ok: true, carrito: null });
    }

    const guardar = () =>
      prisma.$transaction(async (tx) => {
        const carrito = await tx.carritocompra.upsert({
          where: { sessionId },
          update: {
            ...(clienteId ? { clienteId } : {}),
            ...datosContacto,
            total,
            updatedAt: new Date(),
          },
          create: { sessionId, clienteId, ...datosContacto, total, updatedAt: new Date() },
        });

        await tx.carritoitem.deleteMany({ where: { carritoId: carrito.id } });
        await tx.carritoitem.createMany({
          data: items.map((item: any) => ({ carritoId: carrito.id, ...item })),
        });
        return carrito.id;
      });

    let carritoId: number;
    try {
      carritoId = await guardar();
    } catch (error: any) {
      // Dos guardados casi a la vez del mismo carrito nuevo: el segundo choca con el
      // sessionId único al crear. Al reintentar ya existe y se actualiza.
      if (error?.code !== "P2002") throw error;
      carritoId = await guardar();
    }

    // Solo id y total: esta respuesta la recibe cualquier visitante, no debe llevar
    // datos del cliente (antes devolvía nombre, email y teléfono).
    return NextResponse.json({ ok: true, carrito: { id: carritoId, total } });
  } catch (error: any) {
    console.error("Error POST carritos:", error);
    return NextResponse.json({ ok: false, error: "No se ha podido guardar el carrito" }, { status: 500 });
  }
}
