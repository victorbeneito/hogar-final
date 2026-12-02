-- Carritos: guardar las opciones elegidas en cada línea y el contacto del invitado.
--
-- Orden de despliegue: PRIMERO este SQL, DESPUÉS el código. El código nuevo escribe
-- en estas columnas; si llega antes que el SQL, el guardado del carrito falla
-- (no afecta a los pedidos, que no dependen de esta tabla).
--
-- Solo añade columnas que admiten NULL y ensancha `imagen`: no toca ni borra datos.

ALTER TABLE carritocompra
  ADD COLUMN email    VARCHAR(191) NULL AFTER total,
  ADD COLUMN nombre   VARCHAR(191) NULL AFTER email,
  ADD COLUMN telefono VARCHAR(191) NULL AFTER nombre;

ALTER TABLE carritoitem
  MODIFY COLUMN imagen TEXT NULL,
  ADD COLUMN tamano   VARCHAR(191) NULL AFTER imagen,
  ADD COLUMN color    VARCHAR(191) NULL AFTER tamano,
  ADD COLUMN tirador  VARCHAR(191) NULL AFTER color,
  ADD COLUMN atributo VARCHAR(191) NULL AFTER tirador;

-- Comprobación
SHOW COLUMNS FROM carritocompra;
SHOW COLUMNS FROM carritoitem;
