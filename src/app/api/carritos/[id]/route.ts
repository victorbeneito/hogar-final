import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { canEdit, getAdminFromRequest } from "@/lib/adminAuth";
import { INCLUDE_CARRITO, mapCarrito } from "@/lib/carritos";
import { recalcularLineas } from "@/lib/checkoutPricing";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!getAdminFromRequest(req)) {
    return NextResponse.json({ ok: false, error: "No autorizado" }, { status: 401 });
  }

  try {
    const { id: idString } = await params;
    const id = parseInt(idString, 10);
    if (Number.isNaN(id)) {
      return NextResponse.json({ ok: false, error: "ID inválido" }, { status: 400 });
    }

    const carrito = await prisma.carritocompra.findUnique({ where: { id }, include: INCLUDE_CARRITO });
    if (!carrito) {
      return NextResponse.json({ ok: false, error: "Carrito no encontrado" }, { status: 404 });
    }

    const mapped = mapCarrito(carrito);

    const productos = await prisma.producto.findMany({
      where: { id: { in: [...new Set(mapped.items.map((i: any) => i.productoId))] as number[] } },
      select: { id: true, referencia: true, slug: true, activo: true, tieneVariantes: true },
    });
    const productoPorId = new Map(productos.map((p) => [p.id, p]));

    // Misma resolución que hace el checkout al crear el pedido: variante por
    // tamaño/color/tirador y precio actual de la BD. Línea a línea, para que un
    // producto retirado no impida ver el resto del carrito.
    const items = await Promise.all(
      mapped.items.map(async (item: any) => {
        const producto = productoPorId.get(item.productoId) ?? null;
        let linea: Awaited<ReturnType<typeof recalcularLineas>>[number] | null = null;
        let aviso: string | null = null;
        try {
          [linea] = await recalcularLineas([
            {
              id: item.productoId,
              cantidad: item.cantidad,
              varianteId: item.varianteId,
              tamanoSeleccionado: item.tamano,
              colorSeleccionado: item.color,
              tiradorSeleccionado: item.tirador,
              nombre: item.nombre,
            },
          ]);
        } catch (error: any) {
          aviso = error?.message || "No se ha podido recalcular la línea";
        }

        if (!aviso && producto?.tieneVariantes && !linea?.varianteIdRef) {
          aviso = item.opciones
            ? "No se encuentra la combinación elegida en el producto"
            : "El carrito no guardó la combinación elegida";
        }

        return {
          ...item,
          producto: producto
            ? { referencia: producto.referencia, slug: producto.slug, activo: producto.activo }
            : null,
          varianteIdResuelta: linea?.varianteIdRef ?? null,
          precioActual: linea?.precioUnitario ?? null,
          aviso,
        };
      })
    );

    return NextResponse.json({ ok: true, carrito: { ...mapped, items } });
  } catch (error: any) {
    console.error("Error GET carrito:", error);
    return NextResponse.json({ ok: false, error: error.message || "Error de servidor" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!canEdit(req)) {
    return NextResponse.json({ ok: false, error: "No tienes permiso para eliminar carritos" }, { status: 403 });
  }

  try {
    const { id: idString } = await params;
    const id = parseInt(idString, 10);
    if (Number.isNaN(id)) {
      return NextResponse.json({ ok: false, error: "ID inválido" }, { status: 400 });
    }

    await prisma.carritocompra.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error: any) {
    console.error("Error DELETE carrito:", error);
    return NextResponse.json({ ok: false, error: error.message || "Error de servidor" }, { status: 500 });
  }
}
