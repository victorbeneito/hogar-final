"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";

type CartItemDetail = {
  id: number;
  productoId: number;
  varianteId: number | null;
  nombre: string;
  precio: number;
  cantidad: number;
  imagen: string | null;
  tamano: string | null;
  color: string | null;
  tirador: string | null;
  atributo: string | null;
  opciones: string;
  producto: { referencia: string | null; slug: string | null; activo: boolean } | null;
  varianteIdResuelta: number | null;
  precioActual: number | null;
  aviso: string | null;
};

type CartDetail = {
  id: number;
  sessionId: string;
  clienteId: number | null;
  cliente: {
    id: number;
    nombre: string;
    email: string;
    telefono: string;
    empresa: string | null;
    nif: string | null;
    direccion: string | null;
    direccionComplementaria: string | null;
    codigoPostal: string | null;
    ciudad: string | null;
    provincia: string | null;
    pais: string | null;
  } | null;
  contacto: { email: string; nombre: string; telefono: string } | null;
  total: number;
  totalItems: number;
  estado: "activo" | "abandonado" | "convertido";
  createdAt: string | null;
  updatedAt: string | null;
  pedido: { id: number; numeroPedido: string; estado: string; estadoPago?: string | null; totalFinal: number } | null;
  items: CartItemDetail[];
};

const fecha = (value: string | null) => (value ? new Date(value).toLocaleString("es-ES") : "-");

export default function CarritoDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [carrito, setCarrito] = useState<CartDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const cargar = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/carritos/${params.id}`);
        const data = await res.json();
        if (!data.ok) throw new Error(data.error || "No se ha podido cargar el carrito");
        setCarrito(data.carrito);
      } catch (error: any) {
        toast.error(error.message || "Error cargando carrito");
      } finally {
        setLoading(false);
      }
    };

    void cargar();
  }, [params.id]);

  const estadoBadge = useMemo(() => {
    if (!carrito) return "";
    if (carrito.estado === "abandonado") return "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300";
    if (carrito.estado === "convertido") return "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300";
    return "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300";
  }, [carrito]);

  const eliminar = async () => {
    if (!carrito) return;
    if (!window.confirm("¿Eliminar este carrito?")) return;

    const res = await fetch(`/api/carritos/${carrito.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!data.ok) {
      toast.error(data.error || "No se ha podido eliminar");
      return;
    }

    toast.success("Carrito eliminado");
    router.push("/admin/carritos");
  };

  if (loading) {
    return <div className="mx-auto max-w-7xl px-4 py-8 text-gray-500 dark:text-gray-400">Cargando carrito...</div>;
  }

  if (!carrito) {
    return <div className="mx-auto max-w-7xl px-4 py-8 text-gray-500 dark:text-gray-400">Carrito no encontrado.</div>;
  }

  const avisos = carrito.items.filter((item) => item.aviso).length;
  const puedePasarAPedido = !carrito.pedido && carrito.items.length > 0;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 md:py-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between mb-6">
        <div>
          <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">
            <Link href="/admin/carritos" className="hover:underline">
              Carritos
            </Link>{" "}
            / #{carrito.id}
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">Carrito #{carrito.id}</h1>
          <div className="mt-2 flex flex-wrap gap-2">
            <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${estadoBadge}`}>{carrito.estado}</span>
            <span className="inline-flex rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600 dark:bg-gray-800 dark:text-gray-300">
              {carrito.totalItems} {carrito.totalItems === 1 ? "unidad" : "unidades"}
            </span>
            <span className="inline-flex rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600 dark:bg-gray-800 dark:text-gray-300">
              {carrito.total.toFixed(2)} €
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {carrito.pedido && (
            <Link
              href={`/admin/pedidos/${carrito.pedido.id}`}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white"
            >
              Ver pedido {carrito.pedido.numeroPedido}
            </Link>
          )}
          {puedePasarAPedido && (
            <Link
              href={`/admin/pedidos/nuevo?carrito=${carrito.id}`}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white"
            >
              Pasar a pedido
            </Link>
          )}
          <button
            onClick={eliminar}
            className="rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-600 dark:border-red-900/50 dark:bg-darkNavBg"
          >
            Eliminar
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Productos */}
        <section className="lg:col-span-2 rounded-3xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-darkNavBg p-4 md:p-6">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white mb-4">Productos en el carrito</h2>

          {carrito.items.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Este carrito no tiene productos guardados. Los carritos anteriores a diciembre de 2026 pueden haber
              guardado solo el importe.
            </p>
          ) : (
            <div className="space-y-3">
              {carrito.items.map((item) => {
                const enlace = item.producto ? `/productos/${item.producto.slug || item.productoId}` : null;
                const precioCambiado =
                  item.precioActual != null && Math.abs(item.precioActual - item.precio) > 0.009;
                return (
                  <div key={item.id} className="flex gap-4 rounded-2xl border border-gray-200 dark:border-gray-700 p-4">
                    <div className="w-16 h-16 rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-800 flex-shrink-0">
                      {item.imagen ? <img src={item.imagen} alt={item.nombre} className="h-full w-full object-cover" /> : null}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-gray-900 dark:text-white">
                        {enlace ? (
                          <a href={enlace} target="_blank" rel="noopener noreferrer" className="hover:underline">
                            {item.nombre}
                          </a>
                        ) : (
                          item.nombre
                        )}
                      </div>
                      {item.opciones && (
                        <div className="text-sm text-gray-700 dark:text-gray-300">{item.opciones}</div>
                      )}
                      <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        Ref. {item.producto?.referencia || item.productoId}
                        {item.atributo && item.atributo !== "Estándar" ? ` · ${item.atributo}` : ""}
                        {item.producto && !item.producto.activo ? " · producto desactivado" : ""}
                      </div>
                      {item.aviso && (
                        <div className="mt-1 text-xs font-medium text-amber-700 dark:text-amber-300">{item.aviso}</div>
                      )}
                    </div>
                    <div className="text-right flex-shrink-0">
                      <div className="font-semibold text-gray-900 dark:text-white">
                        {(item.precio * item.cantidad).toFixed(2)} €
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        {item.cantidad} × {item.precio.toFixed(2)} €
                      </div>
                      {precioCambiado && (
                        <div className="text-xs text-amber-700 dark:text-amber-300">
                          Hoy: {item.precioActual!.toFixed(2)} €
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {avisos > 0 && puedePasarAPedido && (
            <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">
              Las líneas con aviso pasarán al pedido sin combinación enlazada: revisa la variante y el stock a mano.
            </p>
          )}
        </section>

        {/* Lateral: quién y cuándo */}
        <div className="space-y-4">
          <section className="rounded-3xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-darkNavBg p-4 md:p-6">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Cliente</h2>
            {carrito.cliente ? (
              <div className="space-y-1 text-sm text-gray-600 dark:text-gray-300">
                <div className="font-medium text-gray-900 dark:text-white">{carrito.cliente.nombre}</div>
                <div>{carrito.cliente.email}</div>
                {carrito.cliente.telefono && <div>{carrito.cliente.telefono}</div>}
                {carrito.cliente.direccion && (
                  <div className="pt-2 text-gray-500 dark:text-gray-400">
                    {carrito.cliente.direccion}
                    {carrito.cliente.direccionComplementaria ? `, ${carrito.cliente.direccionComplementaria}` : ""}
                    <br />
                    {[carrito.cliente.codigoPostal, carrito.cliente.ciudad, carrito.cliente.provincia].filter(Boolean).join(" ")}
                  </div>
                )}
                <Link href={`/admin/clientes/${carrito.cliente.id}`} className="inline-block pt-2 text-primary hover:underline">
                  Ver ficha del cliente
                </Link>
              </div>
            ) : carrito.contacto ? (
              <div className="space-y-1 text-sm text-gray-600 dark:text-gray-300">
                <div className="font-medium text-gray-900 dark:text-white">{carrito.contacto.nombre || "Invitado"}</div>
                {carrito.contacto.email && <div>{carrito.contacto.email}</div>}
                {carrito.contacto.telefono && <div>{carrito.contacto.telefono}</div>}
                <div className="pt-2 text-xs text-gray-500 dark:text-gray-400">
                  Compra como invitado: dejó estos datos en el checkout y no terminó.
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Visitante anónimo: no inició sesión ni llegó a escribir sus datos en el checkout.
              </p>
            )}
          </section>

          <section className="rounded-3xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-darkNavBg p-4 md:p-6">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Actividad</h2>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-gray-500 dark:text-gray-400">Creado</dt>
                <dd className="text-gray-900 dark:text-white">{fecha(carrito.createdAt)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-gray-500 dark:text-gray-400">Última actividad</dt>
                <dd className="text-gray-900 dark:text-white">{fecha(carrito.updatedAt)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-gray-500 dark:text-gray-400">Pedido</dt>
                <dd className="text-gray-900 dark:text-white text-right">
                  {carrito.pedido ? (
                    <>
                      {carrito.pedido.numeroPedido}
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        {carrito.pedido.estado}
                        {carrito.pedido.estadoPago ? ` · pago ${carrito.pedido.estadoPago.toLowerCase()}` : ""}
                      </div>
                    </>
                  ) : (
                    "Sin pedido"
                  )}
                </dd>
              </div>
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
}
