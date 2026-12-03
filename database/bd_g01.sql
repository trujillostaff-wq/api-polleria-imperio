-- ============================================================================
-- ACTIVIDAD INTEGRADORA - SERVICIOS DE TI
-- SISTEMA: POLLERIA EL IMPERIO
-- BASE DE DATOS: sistema_polleria_imperio_g01
-- GRUPO: 01 (CAMBIAR g01 SI EL GRUPO TIENE OTRO NUMERO)
-- MySQL 8.0+ / MariaDB compatible
-- ============================================================================

DROP DATABASE IF EXISTS sistema_polleria_imperio_g01;
CREATE DATABASE sistema_polleria_imperio_g01
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE sistema_polleria_imperio_g01;

-- ============================================================================
-- 1. TABLAS COMUNES: ROLES Y USUARIOS
-- ============================================================================
CREATE TABLE sti_g01_roles (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(30) NOT NULL UNIQUE,
    descripcion VARCHAR(150) NOT NULL,
    activo TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB;

CREATE TABLE sti_g01_usuarios (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    usuario VARCHAR(50) NOT NULL UNIQUE,
    nombre_completo VARCHAR(100) NOT NULL,
    password VARCHAR(255) NOT NULL COMMENT 'Hash generado con bcrypt; nunca guardar contrasenas en texto plano',
    rol_id INT UNSIGNED NOT NULL,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_usuario_rol FOREIGN KEY (rol_id)
        REFERENCES sti_g01_roles(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    INDEX idx_usuarios_rol (rol_id)
) ENGINE=InnoDB;

-- ============================================================================
-- 2. TABLAS AUXILIARES
-- ============================================================================
CREATE TABLE sti_g01_categorias (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    codigo VARCHAR(20) NOT NULL UNIQUE,
    nombre VARCHAR(60) NOT NULL,
    descripcion VARCHAR(150) NOT NULL,
    activo TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB;


-- ============================================================================
-- 3. RECURSOS PRINCIPALES: UNO POR INTEGRANTE
-- ============================================================================

-- Integrante 4: PROVEEDORES
CREATE TABLE sti_g01_proveedores (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    ruc CHAR(11) NOT NULL UNIQUE,
    razon_social VARCHAR(120) NOT NULL,
    contacto VARCHAR(80) NOT NULL,
    telefono VARCHAR(15) NOT NULL,
    correo VARCHAR(100) NULL,
    rubro VARCHAR(60) NOT NULL,
    direccion VARCHAR(150) NOT NULL,
    activo TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB;

-- Integrante 3: CLIENTES
CREATE TABLE sti_g01_clientes (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    documento VARCHAR(11) NOT NULL UNIQUE,
    nombres VARCHAR(100) NOT NULL,
    telefono VARCHAR(15) NOT NULL,
    correo VARCHAR(100) NULL,
    direccion VARCHAR(150) NOT NULL,
    referencia VARCHAR(120) NOT NULL,
    puntos_fidelidad INT UNSIGNED NOT NULL DEFAULT 0,
    activo TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB;

-- Integrante 2: PRODUCTOS
CREATE TABLE sti_g01_productos (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    codigo VARCHAR(20) NOT NULL UNIQUE,
    nombre VARCHAR(100) NOT NULL,
    descripcion VARCHAR(200) NOT NULL,
    precio DECIMAL(10,2) NOT NULL,
    stock INT UNSIGNED NOT NULL DEFAULT 0,
    categoria_id INT UNSIGNED NOT NULL,
    proveedor_id INT UNSIGNED NOT NULL,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    CONSTRAINT fk_producto_categoria FOREIGN KEY (categoria_id)
        REFERENCES sti_g01_categorias(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_producto_proveedor FOREIGN KEY (proveedor_id)
        REFERENCES sti_g01_proveedores(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    INDEX idx_productos_categoria (categoria_id),
    INDEX idx_productos_proveedor (proveedor_id)
) ENGINE=InnoDB;

-- Integrante 1: PEDIDOS
CREATE TABLE sti_g01_pedidos (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    codigo_pedido VARCHAR(20) NOT NULL UNIQUE,
    cliente_id INT UNSIGNED NOT NULL,
    tipo_atencion ENUM('SALON','LLEVAR','DELIVERY') NOT NULL DEFAULT 'SALON',
    mesa_o_direccion VARCHAR(120) NOT NULL,
    total DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    estado ENUM('PENDIENTE','EN_PREPARACION','ENTREGADO','CANCELADO') NOT NULL DEFAULT 'PENDIENTE',
    fecha_pedido DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    CONSTRAINT fk_pedido_cliente FOREIGN KEY (cliente_id)
        REFERENCES sti_g01_clientes(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    INDEX idx_pedidos_cliente (cliente_id),
    INDEX idx_pedidos_fecha (fecha_pedido),
    INDEX idx_pedidos_estado (estado)
) ENGINE=InnoDB;

-- Detalle de pedidos permite guardar los productos, cantidades y precios
-- vendidos en cada pedido. Es una tabla auxiliar, no un recurso principal.
CREATE TABLE sti_g01_detalle_pedidos (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    pedido_id INT UNSIGNED NOT NULL,
    producto_id INT UNSIGNED NOT NULL,
    cantidad INT UNSIGNED NOT NULL,
    precio_unitario DECIMAL(10,2) NOT NULL,
    subtotal DECIMAL(10,2) NOT NULL,
    CONSTRAINT fk_detalle_pedido FOREIGN KEY (pedido_id)
        REFERENCES sti_g01_pedidos(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_detalle_producto FOREIGN KEY (producto_id)
        REFERENCES sti_g01_productos(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    INDEX idx_detalle_pedido (pedido_id),
    INDEX idx_detalle_producto (producto_id)
) ENGINE=InnoDB;


-- ============================================================================
-- 4. DATOS INICIALES
-- ============================================================================
INSERT INTO sti_g01_roles (nombre, descripcion) VALUES
('ADMIN', 'Administrador con acceso completo a los modulos del sistema'),
('CAJERO', 'Personal de caja: consulta pedidos y registra/actualiza operaciones permitidas');

-- Credenciales de prueba:
-- admin_imperio / admin123
-- cajero_turno1 / cajero123
-- Los dos valores son hashes bcrypt reales. En Node.js validar con bcrypt.compare().
INSERT INTO sti_g01_usuarios (usuario, nombre_completo, password, rol_id) VALUES
('admin_imperio', 'Carlos Mendoza Quispe', '$2y$12$PTbg2gfCkmzjUPxpkrUogegr8WWsRcr4fHhe.CQTP5AWm17wPSjzq', 1),
('cajero_turno1', 'Lucia Fernanda Paredes', '$2y$12$i00AdX.H8IYscwKtJ0HHmu9M3HXKs3EF6sxdxWqycLH6eAli7CMJy', 2);

INSERT INTO sti_g01_categorias (codigo, nombre, descripcion) VALUES
('CAT-01', 'Pollos a la Brasa', 'Pollos enteros, medios y cuartos con guarniciones'),
('CAT-02', 'Parrillas y Cortes', 'Carnes a la parrilla, anticuchos y chorizos'),
('CAT-03', 'Guarniciones', 'Porciones adicionales, papas, arroz y ensaladas'),
('CAT-04', 'Bebidas y Refrescos', 'Chicha morada, limonadas y gaseosas'),
('CAT-05', 'Combos Familiares', 'Promociones para compartir en salon, llevar o delivery');

-- 10 proveedores simulados
INSERT INTO sti_g01_proveedores (ruc, razon_social, contacto, telefono, correo, rubro, direccion) VALUES
('20548796321', 'Avicola San Fernando S.A.', 'Jorge Luis Ramirez', '987654321', 'ventas@avicolaejemplo.pe', 'Aves y carnes', 'Av. Industrial 450, Ate'),
('20451236987', 'Distribuidora Papas del Valle S.R.L.', 'Maria Elena Huaman', '954123687', 'pedidos@papasvalle.pe', 'Tuberculos y verduras', 'Mercado Mayorista, Pabellon C-12'),
('20601478523', 'Carbon Ecologico El Algarrobo E.I.R.L.', 'Pedro Pablo Castillo', '963258741', 'contacto@algarrobo.pe', 'Insumos de brasa', 'Carretera Panamericana Sur Km 38'),
('20100128056', 'Embotelladora Corporacion Lindley S.A.', 'Ana Sofia Torres', '912345678', 'ventas@bebidas-ejemplo.pe', 'Bebidas y gaseosas', 'Av. Javier Prado Este 6210'),
('20512349876', 'Envases Biodegradables EcoPack S.A.C.', 'Roberto Carlos Gomez', '998877665', 'ventas@ecopack.pe', 'Envases para delivery', 'Calle Los Talleres 215, Villa El Salvador'),
('20536985214', 'Lacteos y Cremas La Campina S.A.C.', 'Patricia Morales Diaz', '945612378', 'pedidos@campina.pe', 'Salsas e insumos', 'Jr. Las Magnolias 180, Lurin'),
('20489652310', 'Frigorifico Carnes Selectas del Sur S.A.', 'Hector Manuel Chavez', '974185296', 'ventas@carnesdelsur.pe', 'Cortes parrilleros', 'Av. Argentina 1240, Callao'),
('20608974561', 'Verduras Frescas Huerto Verde S.A.C.', 'Rosa Maria Salazar', '936925814', 'pedidos@huertoverde.pe', 'Hortalizas y ensaladas', 'Av. La Cultura 890, Santa Anita'),
('20521478963', 'Especias y Condimentos El Aromatico E.I.R.L.', 'Luis Alberto Rojas', '985214763', 'contacto@aromatico.pe', 'Condimentos y aderezos', 'Jr. Paruro 542, Cercado'),
('20603214569', 'Gas y Energia Industrial Llama Azul S.A.', 'Fernando Jose Vega', '921456987', 'ventas@llamaazul.pe', 'Combustible para cocina', 'Av. Nicolas Ayllon 3120');

-- 10 clientes simulados
INSERT INTO sti_g01_clientes (documento, nombres, telefono, correo, direccion, referencia, puntos_fidelidad) VALUES
('45781236', 'Juan Carlos Perez Alvarado', '987111222', 'juan.perez@example.com', 'Av. Bolognesi 450', 'Frente al parque principal', 120),
('71254896', 'Andrea Camila Soto Vela', '954222333', 'andrea.soto@example.com', 'Calle Los Alamos 128', 'Casa de rejas blancas, segundo piso', 85),
('09854123', 'Miguel Angel Flores Condori', '963333444', 'miguel.flores@example.com', 'Urb. Las Gardenias Mz B Lt 14', 'A dos cuadras del grifo', 210),
('42158796', 'Valeria Alejandra Rios Mendez', '912444555', 'valeria.rios@example.com', 'Jr. Union 789', 'Edificio El Sol, Dpto. 302', 45),
('10457812365', 'Estudio Contable Vargas y Asociados', '998555666', 'contacto@vargas-asociados.example', 'Av. Ejercito 1020', 'Oficina 401, timbre azul', 340),
('48965214', 'Diego Armando Mamani Ticona', '945666777', 'diego.mamani@example.com', 'Calle San Martin 315', 'Al costado de la farmacia', 60),
('73698521', 'Fiorella Antonella Castro Luna', '974777888', 'fiorella.castro@example.com', 'Pasaje Los Pinos 104', 'Porton marron', 150),
('40125896', 'Ricardo Ernesto Benavides Paz', '936888999', 'ricardo.benavides@example.com', 'Av. Industrial 640', 'Taller mecanico El Rapido', 95),
('75412369', 'Gabriela Luciana Medina Ortiz', '985999000', 'gabriela.medina@example.com', 'Residencial Monte Bello Torre A-501', 'Porteria principal', 180),
('20604578912', 'Clinica Dental Sonrisa Feliz S.A.C.', '921000111', 'contacto@sonrisafeliz.example', 'Av. Patricio Melendez 512', 'Segundo nivel', 290);

-- 10 productos simulados
INSERT INTO sti_g01_productos (codigo, nombre, descripcion, precio, stock, categoria_id, proveedor_id) VALUES
('POL-001', '1 Pollo a la Brasa Clasico', 'Pollo entero con papas fritas, ensalada y cremas', 64.90, 45, 1, 1),
('POL-002', '1/2 Pollo a la Brasa', 'Medio pollo con papas, ensalada y cremas', 35.90, 60, 1, 1),
('POL-003', '1/4 Pollo a la Brasa - Pecho', 'Cuarto de pollo pecho con papas y ensalada', 21.50, 80, 1, 1),
('POL-004', '1/4 Pollo a la Brasa - Pierna', 'Cuarto de pollo pierna con papas y ensalada', 19.90, 85, 1, 1),
('PAR-005', 'Parrilla Imperio Personal', 'Churrasco, cuarto de pollo, anticucho, chorizo y guarniciones', 48.00, 25, 2, 7),
('PAR-006', 'Porcion de Anticuchos de Corazon', 'Tres palitos de corazon de res con papa y choclo', 24.00, 30, 2, 7),
('GUA-007', 'Porcion Familiar de Papas Fritas', 'Papas seleccionadas fritas al momento', 16.00, 100, 3, 2),
('BEB-008', 'Jarra de Chicha Morada 1.5 L', 'Chicha morada natural preparada en el local', 15.00, 40, 4, 8),
('BEB-009', 'Inca Kola 1.5 Litros', 'Gaseosa familiar de 1.5 litros', 11.00, 75, 4, 4),
('COM-010', 'Combo Familiar Imperio', 'Pollo entero, cuarto de pollo, chaufa, papas y gaseosa', 89.90, 20, 5, 1);

-- 10 pedidos. Los detalles de abajo cuadran exactamente con cada total.
INSERT INTO sti_g01_pedidos (codigo_pedido, cliente_id, tipo_atencion, mesa_o_direccion, total, estado, fecha_pedido) VALUES
('PED-2026-001', 1, 'SALON', 'Mesa 04', 79.90, 'ENTREGADO', '2026-11-26 12:15:00'),
('PED-2026-002', 2, 'DELIVERY', 'Calle Los Alamos 128', 46.90, 'ENTREGADO', '2026-11-26 12:30:00'),
('PED-2026-003', 3, 'LLEVAR', 'Mostrador - Para llevar', 64.90, 'ENTREGADO', '2026-11-26 12:45:00'),
('PED-2026-004', 5, 'DELIVERY', 'Av. Ejercito 1020 Of. 401', 179.80, 'EN_PREPARACION', '2026-11-26 13:05:00'),
('PED-2026-005', 4, 'SALON', 'Mesa 08', 55.80, 'EN_PREPARACION', '2026-11-26 13:12:00'),
('PED-2026-006', 6, 'SALON', 'Mesa 02', 35.90, 'PENDIENTE', '2026-11-26 13:20:00'),
('PED-2026-007', 7, 'DELIVERY', 'Pasaje Los Pinos 104', 89.90, 'PENDIENTE', '2026-11-26 13:25:00'),
('PED-2026-008', 8, 'LLEVAR', 'Mostrador - Para llevar', 24.00, 'ENTREGADO', '2026-11-26 13:30:00'),
('PED-2026-009', 9, 'DELIVERY', 'Residencial Monte Bello Torre A-501', 75.90, 'EN_PREPARACION', '2026-11-26 13:38:00'),
('PED-2026-010', 10, 'SALON', 'Mesa 11', 112.90, 'PENDIENTE', '2026-11-26 13:45:00');

-- Detalles: subtotal = cantidad * precio_unitario; suma por pedido = total.
INSERT INTO sti_g01_detalle_pedidos (pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES
(1, 1, 1, 64.90, 64.90), (1, 8, 1, 15.00, 15.00),
(2, 2, 1, 35.90, 35.90), (2, 9, 1, 11.00, 11.00),
(3, 1, 1, 64.90, 64.90),
(4, 10, 2, 89.90, 179.80),
(5, 2, 1, 35.90, 35.90), (5, 4, 1, 19.90, 19.90),
(6, 2, 1, 35.90, 35.90),
(7, 10, 1, 89.90, 89.90),
(8, 6, 1, 24.00, 24.00),
(9, 1, 1, 64.90, 64.90), (9, 9, 1, 11.00, 11.00),
(10, 1, 1, 64.90, 64.90), (10, 5, 1, 48.00, 48.00);

-- ============================================================================
-- 5. CONSULTAS DE VERIFICACION
-- ============================================================================
-- Deben devolver 10 filas cada una para los cuatro recursos principales.
SELECT 'proveedores' AS recurso, COUNT(*) AS cantidad FROM sti_g01_proveedores
UNION ALL SELECT 'clientes', COUNT(*) FROM sti_g01_clientes
UNION ALL SELECT 'productos', COUNT(*) FROM sti_g01_productos
UNION ALL SELECT 'pedidos', COUNT(*) FROM sti_g01_pedidos;

-- Debe devolver 0 filas: comprueba que la suma de detalles coincide con pedidos.
SELECT p.id, p.codigo_pedido, p.total, SUM(d.subtotal) AS total_detalle
FROM sti_g01_pedidos p
JOIN sti_g01_detalle_pedidos d ON d.pedido_id = p.id
GROUP BY p.id, p.codigo_pedido, p.total
HAVING p.total <> SUM(d.subtotal);

-- Verificacion de credenciales en el proyecto Node.js:
-- bcrypt.compare('admin123', usuario.password)
-- bcrypt.compare('cajero123', usuario.password)
-- Nota: comprobar compatibilidad del prefijo $2y$ con la libreria bcrypt elegida.
-- Si la libreria no acepta $2y$, generar nuevamente los hashes con esa libreria.
