-- =============================================================================
-- Volver a enlazar líneas de pedido con su combinación (pedidoproducto.varianteIdRef)
-- =============================================================================
-- Hasta el 02/12/2026 el importador diario y la ficha de producto borraban y volvían
-- a crear las combinaciones, y la base dejaba a NULL el enlace de las líneas de pedido
-- (FK ON DELETE SET NULL). El texto de la variante (varianteInfo) sí se conservó.
--
-- Este script enlaza cada línea buscando, en su mismo producto, la combinación con el
-- mismo tamaño / color / tirador que dice su texto. Generado con la copia del 02/12.
--   - 59 líneas: una única combinación coincide -> se enlazan.
--   - 10 líneas no se tocan (siguen mostrando su texto):
--       7 ambiguas: el texto no basta (p. ej. «Tamaño : 150x250» sin color) o el producto
--         tiene dos combinaciones iguales (6730 y 9610, «95x250 Izquierda» y «95x180 Derecha»);
--       3 sin coincidencia: la combinación ya no existe o cambió de nombre
--         (9001 «Clear 108-Marfil», hoy «Clear 108-Burdeos»; 9002 «Dark 202-Beige 130x175»).
--
-- Seguro de repetir: cada UPDATE solo actúa si la línea sigue sin enlace y si hay
-- exactamente UNA combinación que coincide (busca por textos, no por ids, porque los ids
-- de los productos importados a diario en producción no son los de la copia).
-- Revisión fila a fila: revision-reenlace-lineas-pedido.csv
-- =============================================================================

-- línea 7247 · pedido 2220 · 9585 · Tamaño : 100x180- Tirador : Derecha
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 324 AND v.tamano = '100x180' AND v.tirador = 'Derecha')
WHERE pp.id = 7247 AND pp.productoIdRef = 324 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 324 AND v.tamano = '100x180' AND v.tirador = 'Derecha') = 1;

-- línea 7248 · pedido 2221 · 9580 · Tamaño : 140x180- Tirador : Derecha
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 319 AND v.tamano = '140x180' AND v.tirador = 'Derecha')
WHERE pp.id = 7248 AND pp.productoIdRef = 319 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 319 AND v.tamano = '140x180' AND v.tirador = 'Derecha') = 1;

-- línea 7249 · pedido 2221 · 6580 · Tamaño : 190x180- Tirador : Izquierda
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 143 AND v.tamano = '190x180' AND v.tirador = 'Izquierda')
WHERE pp.id = 7249 AND pp.productoIdRef = 143 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 143 AND v.tamano = '190x180' AND v.tirador = 'Izquierda') = 1;

-- línea 7250 · pedido 2221 · 6565 · Tamaño : 160x180- Tirador : Izquierda
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 44 AND v.tamano = '160x180' AND v.tirador = 'Izquierda')
WHERE pp.id = 7250 AND pp.productoIdRef = 44 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 44 AND v.tamano = '160x180' AND v.tirador = 'Izquierda') = 1;

-- línea 7251 · pedido 2222 · 9645 · Tamaño : 160x180- Tirador : Derecha
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 382 AND v.tamano = '160x180' AND v.tirador = 'Derecha')
WHERE pp.id = 7251 AND pp.productoIdRef = 382 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 382 AND v.tamano = '160x180' AND v.tirador = 'Derecha') = 1;

-- línea 7252 · pedido 2222 · 9641 · Tamaño : 160x180- Tirador : Derecha
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 378 AND v.tamano = '160x180' AND v.tirador = 'Derecha')
WHERE pp.id = 7252 AND pp.productoIdRef = 378 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 378 AND v.tamano = '160x180' AND v.tirador = 'Derecha') = 1;

-- línea 7253 · pedido 2223 · 9546 · Tamaño : 200x250- Tirador : Izquierda
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 285 AND v.tamano = '200x250' AND v.tirador = 'Izquierda')
WHERE pp.id = 7253 AND pp.productoIdRef = 285 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 285 AND v.tamano = '200x250' AND v.tirador = 'Izquierda') = 1;

-- línea 7256 · pedido 2225 · 6714 · Tamaño : 150x250- Tirador : Derecha
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 188 AND v.tamano = '150x250' AND v.tirador = 'Derecha')
WHERE pp.id = 7256 AND pp.productoIdRef = 188 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 188 AND v.tamano = '150x250' AND v.tirador = 'Derecha') = 1;

-- línea 7257 · pedido 2225 · 9556 · Tamaño : 110x250- Tirador : Derecha
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 295 AND v.tamano = '110x250' AND v.tirador = 'Derecha')
WHERE pp.id = 7257 AND pp.productoIdRef = 295 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 295 AND v.tamano = '110x250' AND v.tirador = 'Derecha') = 1;

-- línea 7258 · pedido 2225 · 6714 · Tamaño : 155x250- Tirador : Derecha
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 188 AND v.tamano = '155x250' AND v.tirador = 'Derecha')
WHERE pp.id = 7258 AND pp.productoIdRef = 188 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 188 AND v.tamano = '155x250' AND v.tirador = 'Derecha') = 1;

-- línea 7259 · pedido 2225 · 9822 · Tamaño : 115x250- Tirador : Derecha
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 817 AND v.tamano = '115x250' AND v.tirador = 'Derecha')
WHERE pp.id = 7259 AND pp.productoIdRef = 817 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 817 AND v.tamano = '115x250' AND v.tirador = 'Derecha') = 1;

-- línea 7260 · pedido 2225 · HSCP93015_225x130 · Tirador : Izquierda
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 868 AND v.tirador = 'Izquierda')
WHERE pp.id = 7260 AND pp.productoIdRef = 868 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 868 AND v.tirador = 'Izquierda') = 1;

-- línea 7262 · pedido 2226 · 6714 · Tamaño : 150x250- Tirador : Derecha
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 188 AND v.tamano = '150x250' AND v.tirador = 'Derecha')
WHERE pp.id = 7262 AND pp.productoIdRef = 188 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 188 AND v.tamano = '150x250' AND v.tirador = 'Derecha') = 1;

-- línea 7263 · pedido 2226 · 9556 · Tamaño : 110x250- Tirador : Derecha
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 295 AND v.tamano = '110x250' AND v.tirador = 'Derecha')
WHERE pp.id = 7263 AND pp.productoIdRef = 295 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 295 AND v.tamano = '110x250' AND v.tirador = 'Derecha') = 1;

-- línea 7264 · pedido 2226 · 6714 · Tamaño : 155x250- Tirador : Derecha
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 188 AND v.tamano = '155x250' AND v.tirador = 'Derecha')
WHERE pp.id = 7264 AND pp.productoIdRef = 188 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 188 AND v.tamano = '155x250' AND v.tirador = 'Derecha') = 1;

-- línea 7265 · pedido 2226 · 9822 · Tamaño : 115x250- Tirador : Derecha
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 817 AND v.tamano = '115x250' AND v.tirador = 'Derecha')
WHERE pp.id = 7265 AND pp.productoIdRef = 817 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 817 AND v.tamano = '115x250' AND v.tirador = 'Derecha') = 1;

-- línea 7266 · pedido 2226 · HSCP93015_225x130 · Tirador : Izquierda
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 868 AND v.tirador = 'Izquierda')
WHERE pp.id = 7266 AND pp.productoIdRef = 868 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 868 AND v.tirador = 'Izquierda') = 1;

-- línea 7267 · pedido 2227 · 9716 · Tamaño : 120x180- Tirador : Derecha
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 453 AND v.tamano = '120x180' AND v.tirador = 'Derecha')
WHERE pp.id = 7267 AND pp.productoIdRef = 453 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 453 AND v.tamano = '120x180' AND v.tirador = 'Derecha') = 1;

-- línea 7268 · pedido 2228 · 9801 · Tamaño : 80x180- Tirador : Derecha
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 796 AND v.tamano = '80x180' AND v.tirador = 'Derecha')
WHERE pp.id = 7268 AND pp.productoIdRef = 796 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 796 AND v.tamano = '80x180' AND v.tirador = 'Derecha') = 1;

-- línea 7269 · pedido 2228 · 9801 · Tamaño : 80x180- Tirador : Izquierda
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 796 AND v.tamano = '80x180' AND v.tirador = 'Izquierda')
WHERE pp.id = 7269 AND pp.productoIdRef = 796 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 796 AND v.tamano = '80x180' AND v.tirador = 'Izquierda') = 1;

-- línea 7270 · pedido 2229 · estor-liso-traslucido-197x250 · Tirador : Izquierda
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 869 AND v.tirador = 'Izquierda')
WHERE pp.id = 7270 AND pp.productoIdRef = 869 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 869 AND v.tirador = 'Izquierda') = 1;

-- línea 7271 · pedido 2229 · estor-liso-traslucido-197x250 · Tirador : Derecha
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 869 AND v.tirador = 'Derecha')
WHERE pp.id = 7271 AND pp.productoIdRef = 869 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 869 AND v.tirador = 'Derecha') = 1;

-- línea 7273 · pedido 2230 · 9541 · Tamaño : 145x180- Color : Bosque E98028- Tirador : Izquierda
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 280 AND v.tamano = '145x180' AND v.color = 'Bosque E98028' AND v.tirador = 'Izquierda')
WHERE pp.id = 7273 AND pp.productoIdRef = 280 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 280 AND v.tamano = '145x180' AND v.color = 'Bosque E98028' AND v.tirador = 'Izquierda') = 1;

-- línea 7274 · pedido 2231 · 9681 · Tamaño : 130x180- Tirador : Derecha
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 418 AND v.tamano = '130x180' AND v.tirador = 'Derecha')
WHERE pp.id = 7274 AND pp.productoIdRef = 418 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 418 AND v.tamano = '130x180' AND v.tirador = 'Derecha') = 1;

-- línea 7275 · pedido 2232 · 9578 · Tamaño : 120x180- Tirador : Izquierda
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 317 AND v.tamano = '120x180' AND v.tirador = 'Izquierda')
WHERE pp.id = 7275 AND pp.productoIdRef = 317 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 317 AND v.tamano = '120x180' AND v.tirador = 'Izquierda') = 1;

-- línea 7277 · pedido 2233 · 9829 · Tamaño : 110x180- Tirador : Derecha
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 824 AND v.tamano = '110x180' AND v.tirador = 'Derecha')
WHERE pp.id = 7277 AND pp.productoIdRef = 824 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 824 AND v.tamano = '110x180' AND v.tirador = 'Derecha') = 1;

-- línea 7278 · pedido 2234 · 9681 · Tamaño: 140x180 - Tirador: Derecha
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 418 AND v.tamano = '140x180' AND v.tirador = 'Derecha')
WHERE pp.id = 7278 AND pp.productoIdRef = 418 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 418 AND v.tamano = '140x180' AND v.tirador = 'Derecha') = 1;

-- línea 7279 · pedido 2235 · TC006014 · Tamaño : Cama 180- Color : Natural
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 688 AND v.tamano = 'Cama 180' AND v.color = 'Natural')
WHERE pp.id = 7279 AND pp.productoIdRef = 688 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 688 AND v.tamano = 'Cama 180' AND v.color = 'Natural') = 1;

-- línea 7280 · pedido 2236 · 9849 · Tamaño : 170x180- Tirador : Derecha
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 844 AND v.tamano = '170x180' AND v.tirador = 'Derecha')
WHERE pp.id = 7280 AND pp.productoIdRef = 844 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 844 AND v.tamano = '170x180' AND v.tirador = 'Derecha') = 1;

-- línea 7281 · pedido 2237 · 9553 · Tamaño : 140x180- Tirador : Derecha
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 292 AND v.tamano = '140x180' AND v.tirador = 'Derecha')
WHERE pp.id = 7281 AND pp.productoIdRef = 292 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 292 AND v.tamano = '140x180' AND v.tirador = 'Derecha') = 1;

-- línea 7283 · pedido 2239 · 9805 · Tamaño : 85x180- Tirador : Izquierda
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 800 AND v.tamano = '85x180' AND v.tirador = 'Izquierda')
WHERE pp.id = 7283 AND pp.productoIdRef = 800 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 800 AND v.tamano = '85x180' AND v.tirador = 'Izquierda') = 1;

-- línea 7284 · pedido 2240 · 9792 · Tamaño : 85x180- Tirador : Derecha
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 787 AND v.tamano = '85x180' AND v.tirador = 'Derecha')
WHERE pp.id = 7284 AND pp.productoIdRef = 787 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 787 AND v.tamano = '85x180' AND v.tirador = 'Derecha') = 1;

-- línea 7287 · pedido 2242 · 9585 · Tamaño : 90x180- Tirador : Derecha
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 324 AND v.tamano = '90x180' AND v.tirador = 'Derecha')
WHERE pp.id = 7287 AND pp.productoIdRef = 324 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 324 AND v.tamano = '90x180' AND v.tirador = 'Derecha') = 1;

-- línea 7288 · pedido 2243 · 9585 · Tamaño : 90x180- Tirador : Derecha
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 324 AND v.tamano = '90x180' AND v.tirador = 'Derecha')
WHERE pp.id = 7288 AND pp.productoIdRef = 324 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 324 AND v.tamano = '90x180' AND v.tirador = 'Derecha') = 1;

-- línea 7289 · pedido 2244 · 9801 · Tamaño : 140x180- Tirador : Izquierda
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 796 AND v.tamano = '140x180' AND v.tirador = 'Izquierda')
WHERE pp.id = 7289 AND pp.productoIdRef = 796 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 796 AND v.tamano = '140x180' AND v.tirador = 'Izquierda') = 1;

-- línea 7292 · pedido 2247 · 9791 · Tamaño : 105x180- Tirador : Izquierda
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 786 AND v.tamano = '105x180' AND v.tirador = 'Izquierda')
WHERE pp.id = 7292 AND pp.productoIdRef = 786 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 786 AND v.tamano = '105x180' AND v.tirador = 'Izquierda') = 1;

-- línea 7293 · pedido 2248 · 9760 · Tamaño: 155x250 - Tirador: Izquierda
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 497 AND v.tamano = '155x250' AND v.tirador = 'Izquierda')
WHERE pp.id = 7293 AND pp.productoIdRef = 497 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 497 AND v.tamano = '155x250' AND v.tirador = 'Izquierda') = 1;

-- línea 7294 · pedido 2249 · 9807 · Tamaño : 190x180- Tirador : Izquierda
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 802 AND v.tamano = '190x180' AND v.tirador = 'Izquierda')
WHERE pp.id = 7294 AND pp.productoIdRef = 802 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 802 AND v.tamano = '190x180' AND v.tirador = 'Izquierda') = 1;

-- línea 7298 · pedido 2251 · 9001 · Tamaño : 180x175- Color : Clear 103-Marfil
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 70 AND v.tamano = '180x175' AND v.color = 'Clear 103-Marfil')
WHERE pp.id = 7298 AND pp.productoIdRef = 70 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 70 AND v.tamano = '180x175' AND v.color = 'Clear 103-Marfil') = 1;

-- línea 7302 · pedido 2254 · 9000 · Tamaño : 60x180- Color : Night 322-Antracita
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 69 AND v.tamano = '60x180' AND v.color = 'Night 322-Antracita')
WHERE pp.id = 7302 AND pp.productoIdRef = 69 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 69 AND v.tamano = '60x180' AND v.color = 'Night 322-Antracita') = 1;

-- línea 7303 · pedido 2255 · 9001 · Tamaño : 160x175- Color : Clear 101-Crudo
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 70 AND v.tamano = '160x175' AND v.color = 'Clear 101-Crudo')
WHERE pp.id = 7303 AND pp.productoIdRef = 70 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 70 AND v.tamano = '160x175' AND v.color = 'Clear 101-Crudo') = 1;

-- línea 7304 · pedido 2256 · 9001 · Tamaño : 160x175- Color : Clear 101-Crudo
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 70 AND v.tamano = '160x175' AND v.color = 'Clear 101-Crudo')
WHERE pp.id = 7304 AND pp.productoIdRef = 70 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 70 AND v.tamano = '160x175' AND v.color = 'Clear 101-Crudo') = 1;

-- línea 7306 · pedido 2258 · 9001 · Tamaño : 150x250- Color : Clear 102-Beige
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 70 AND v.tamano = '150x250' AND v.color = 'Clear 102-Beige')
WHERE pp.id = 7306 AND pp.productoIdRef = 70 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 70 AND v.tamano = '150x250' AND v.color = 'Clear 102-Beige') = 1;

-- línea 7314 · pedido 2263 · 9000 · Tamaño : 60x180- Color : Night 302-Crudo
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 69 AND v.tamano = '60x180' AND v.color = 'Night 302-Crudo')
WHERE pp.id = 7314 AND pp.productoIdRef = 69 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 69 AND v.tamano = '60x180' AND v.color = 'Night 302-Crudo') = 1;

-- línea 7315 · pedido 2264 · 9000 · Tamaño : 60x180- Color : Night 302-Crudo
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 69 AND v.tamano = '60x180' AND v.color = 'Night 302-Crudo')
WHERE pp.id = 7315 AND pp.productoIdRef = 69 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 69 AND v.tamano = '60x180' AND v.color = 'Night 302-Crudo') = 1;

-- línea 7364 · pedido 2303 · 9008 · Tamaño : 107x180- Color : Door Clear 102-Beige
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 75 AND v.tamano = '107x180' AND v.color = 'Door Clear 102-Beige')
WHERE pp.id = 7364 AND pp.productoIdRef = 75 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 75 AND v.tamano = '107x180' AND v.color = 'Door Clear 102-Beige') = 1;

-- línea 7365 · pedido 2303 · 9008 · Tamaño : 140x180- Color : Door Clear 102-Beige
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 75 AND v.tamano = '140x180' AND v.color = 'Door Clear 102-Beige')
WHERE pp.id = 7365 AND pp.productoIdRef = 75 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 75 AND v.tamano = '140x180' AND v.color = 'Door Clear 102-Beige') = 1;

-- línea 7366 · pedido 2304 · 9008 · Tamaño : 107x180- Color : Door Clear 102-Beige
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 75 AND v.tamano = '107x180' AND v.color = 'Door Clear 102-Beige')
WHERE pp.id = 7366 AND pp.productoIdRef = 75 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 75 AND v.tamano = '107x180' AND v.color = 'Door Clear 102-Beige') = 1;

-- línea 7367 · pedido 2304 · 9008 · Tamaño : 140x180- Color : Door Clear 102-Beige
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 75 AND v.tamano = '140x180' AND v.color = 'Door Clear 102-Beige')
WHERE pp.id = 7367 AND pp.productoIdRef = 75 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 75 AND v.tamano = '140x180' AND v.color = 'Door Clear 102-Beige') = 1;

-- línea 7368 · pedido 2305 · 9008 · Tamaño : 107x180- Color : Door Clear 102-Beige
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 75 AND v.tamano = '107x180' AND v.color = 'Door Clear 102-Beige')
WHERE pp.id = 7368 AND pp.productoIdRef = 75 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 75 AND v.tamano = '107x180' AND v.color = 'Door Clear 102-Beige') = 1;

-- línea 7369 · pedido 2305 · 9008 · Tamaño : 140x180- Color : Door Clear 102-Beige
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 75 AND v.tamano = '140x180' AND v.color = 'Door Clear 102-Beige')
WHERE pp.id = 7369 AND pp.productoIdRef = 75 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 75 AND v.tamano = '140x180' AND v.color = 'Door Clear 102-Beige') = 1;

-- línea 7373 · pedido 2307 · 9000 · Tamaño : 160x180- Color : Night 301-Crema
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 69 AND v.tamano = '160x180' AND v.color = 'Night 301-Crema')
WHERE pp.id = 7373 AND pp.productoIdRef = 69 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 69 AND v.tamano = '160x180' AND v.color = 'Night 301-Crema') = 1;

-- línea 7374 · pedido 2308 · 9001 · Tamaño : 160x175- Color : Clear 114-Rosa
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 70 AND v.tamano = '160x175' AND v.color = 'Clear 114-Rosa')
WHERE pp.id = 7374 AND pp.productoIdRef = 70 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 70 AND v.tamano = '160x175' AND v.color = 'Clear 114-Rosa') = 1;

-- línea 7398 · pedido 2322 · 9005 · Tamaño : 80x200
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 72 AND v.tamano = '80x200')
WHERE pp.id = 7398 AND pp.productoIdRef = 72 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 72 AND v.tamano = '80x200') = 1;

-- línea 7399 · pedido 2322 · 9005 · Tamaño : 160x200
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 72 AND v.tamano = '160x200')
WHERE pp.id = 7399 AND pp.productoIdRef = 72 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 72 AND v.tamano = '160x200') = 1;

-- línea 7401 · pedido 2324 · 9535 · Tamaño : 80x250- Color : Taza C91018- Tirador : Derecha
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 274 AND v.tamano = '80x250' AND v.color = 'Taza C91018' AND v.tirador = 'Derecha')
WHERE pp.id = 7401 AND pp.productoIdRef = 274 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 274 AND v.tamano = '80x250' AND v.color = 'Taza C91018' AND v.tirador = 'Derecha') = 1;

-- línea 7402 · pedido 2324 · 9535 · Tamaño : 150x180- Color : Taza C91018- Tirador : Derecha
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 274 AND v.tamano = '150x180' AND v.color = 'Taza C91018' AND v.tirador = 'Derecha')
WHERE pp.id = 7402 AND pp.productoIdRef = 274 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 274 AND v.tamano = '150x180' AND v.color = 'Taza C91018' AND v.tirador = 'Derecha') = 1;

-- línea 7403 · pedido 2324 · 9001 · Tamaño : 140x175- Color : Clear 112-Celeste
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 70 AND v.tamano = '140x175' AND v.color = 'Clear 112-Celeste')
WHERE pp.id = 7403 AND pp.productoIdRef = 70 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 70 AND v.tamano = '140x175' AND v.color = 'Clear 112-Celeste') = 1;

-- línea 7404 · pedido 2324 · 9535 · Tamaño : 150x180- Color : Taza C91018- Tirador : Izquierda
UPDATE pedidoproducto pp SET pp.varianteIdRef = (SELECT v.id FROM variante v WHERE v.productoId = 274 AND v.tamano = '150x180' AND v.color = 'Taza C91018' AND v.tirador = 'Izquierda')
WHERE pp.id = 7404 AND pp.productoIdRef = 274 AND pp.varianteIdRef IS NULL
  AND (SELECT COUNT(*) FROM variante v WHERE v.productoId = 274 AND v.tamano = '150x180' AND v.color = 'Taza C91018' AND v.tirador = 'Izquierda') = 1;

-- Comprobación: líneas que siguen sin enlace pero tienen texto de variante.
-- Esperado: las 10 que no se pueden enlazar (más las de pedidos posteriores a la copia
-- del 02/12 a las 09:41 que perdieran el enlace en la importación de las 17:30, si las hay).
SELECT pp.id AS linea, pp.pedidoId, p.referencia AS producto, pp.varianteInfo
FROM pedidoproducto pp LEFT JOIN producto p ON p.id = pp.productoIdRef
WHERE pp.varianteIdRef IS NULL AND pp.varianteInfo IS NOT NULL AND pp.varianteInfo <> ''
ORDER BY pp.id;
