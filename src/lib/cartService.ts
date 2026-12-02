import { anadirAlCarrito, itemDesdeCarrito, quitarDelCarrito } from '@/lib/analytics';
import { getGuestCheckout } from '@/lib/guestCheckout';

const CART_STORAGE_KEY = 'cart';
const CART_SESSION_KEY = 'cart_session_id';

// 1. Definimos la interfaz completa (con los campos que te daban error)
export interface CartItem {
  id: number;
  nombre: string;
  precio: number;
  cantidad: number;
  imagen?: string;
  
  // Propiedades opcionales de variantes/ofertas
  precioFinal?: number;
  tamanoSeleccionado?: string;
  colorSeleccionado?: string;
  stock?: number;
  
  // 👇 AÑADIMOS ESTO PARA SOLUCIONAR EL ERROR
  tiradorSeleccionado?: string;
  atributo?: string;
}

export interface CartSyncItem extends CartItem {}

const getSessionId = () => {
  if (typeof window === 'undefined') return null;

  let sessionId = localStorage.getItem(CART_SESSION_KEY);
  if (!sessionId) {
    sessionId = typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `cart_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(CART_SESSION_KEY, sessionId);
  }

  return sessionId;
};

const syncCart = (cart: CartItem[]) => {
  if (typeof window === 'undefined') return;

  const sessionId = getSessionId();
  if (!sessionId) return;

  const total = cart.reduce((sum, item) => {
    const price = item.precioFinal ?? item.precio;
    return sum + price * item.cantidad;
  }, 0);

  // Con sesión iniciada, el servidor saca el cliente del token (nunca de un id en
  // el body). Sin cuenta, si el invitado ya rellenó sus datos en el checkout, se
  // manda su contacto para que el carrito no quede anónimo en el panel.
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = localStorage.getItem('cliente_token')?.replace(/['"]+/g, '').trim();
  if (token) headers.Authorization = `Bearer ${token}`;

  const invitado = getGuestCheckout();
  const contacto = invitado
    ? { email: invitado.email, nombre: invitado.nombre, apellidos: invitado.apellidos, telefono: invitado.telefono }
    : null;

  void fetch('/api/carritos', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      sessionId,
      items: cart,
      total,
      contacto,
    }),
  }).catch(() => {
    // La copia en BD es solo para el panel: si falla, el carrito del cliente sigue intacto.
  });
};

// 2. Obtener carrito
export const getCart = (): CartItem[] => {
  if (typeof window === 'undefined') return [];
  const cart = localStorage.getItem(CART_STORAGE_KEY);
  return cart ? JSON.parse(cart) : [];
};

// 3. Guardar carrito (setCart)
export const setCart = (cart: CartItem[]) => {
  if (typeof window === 'undefined') return;

  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  } catch {
    // Quota superada: limpiar el carrito corrupto y volver a intentar con el nuevo estado
    localStorage.removeItem(CART_STORAGE_KEY);
    try { localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart)); } catch { /* nada */ }
  }
  window.dispatchEvent(new Event("storage"));
  syncCart(cart);
};

// 4. Añadir producto
export const addToCart = (product: CartItem) => {
  const cart = getCart();

  const sameSelection = (item: CartItem) =>
    item.id === product.id &&
    (item.tamanoSeleccionado ?? "") === (product.tamanoSeleccionado ?? "") &&
    (item.colorSeleccionado ?? "") === (product.colorSeleccionado ?? "") &&
    (item.tiradorSeleccionado ?? "") === (product.tiradorSeleccionado ?? "") &&
    (item.atributo ?? "") === (product.atributo ?? "");

  const existing = cart.find((item) => sameSelection(item));
  const productQuantity = product.cantidad || 1;

  if (existing) {
    existing.cantidad += productQuantity;
  } else {
    cart.push({
      ...product,
      id: Number(product.id),
      cantidad: productQuantity,
    });
  }

  // El add_to_cart de GA4 se mide aquí, y no en cada botón, porque toda la tienda
  // añade al carrito por esta función: la ficha de producto, la vista rápida y
  // cualquier botón que se añada en el futuro quedan medidos sin tocar nada.
  // Se mide lo que se acaba de añadir (productQuantity), no el total acumulado.
  anadirAlCarrito(itemDesdeCarrito({ ...product, cantidad: productQuantity }));

  setCart(cart);
  return cart;
};

// 5. Eliminar producto
export const removeFromCart = (productId: number, product?: Partial<CartItem>) => {
  const cart = getCart();
  const eliminados: CartItem[] = [];
  const newCart = cart.filter((item) => {
    const conservar =
      item.id !== productId
        ? true
        : !product
          ? false
          : !(
              (item.tamanoSeleccionado ?? "") === (product.tamanoSeleccionado ?? "") &&
              (item.colorSeleccionado ?? "") === (product.colorSeleccionado ?? "") &&
              (item.tiradorSeleccionado ?? "") === (product.tiradorSeleccionado ?? "") &&
              (item.atributo ?? "") === (product.atributo ?? "")
            );

    if (!conservar) eliminados.push(item);
    return conservar;
  });

  eliminados.forEach((item) => quitarDelCarrito(itemDesdeCarrito(item)));

  setCart(newCart);
  return newCart;
};

// 6. Vaciar carrito
export const clearCart = () => {
  if (typeof window === 'undefined') return;

  localStorage.removeItem(CART_STORAGE_KEY);
  localStorage.removeItem(CART_SESSION_KEY);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event("storage"));
  }
};

export const getCartSessionId = () => getSessionId();
export const syncCartSnapshot = (cart: CartItem[]) => syncCart(cart);
