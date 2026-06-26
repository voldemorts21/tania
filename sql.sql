-- Habilitar la extensión para UUIDs
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Tabla de Propuestas (Cabecera)
CREATE TABLE propuestas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    proveedor_razon_social TEXT,
    ruc TEXT,
    concesion TEXT,
    procedencia TEXT,
    anticipo NUMERIC DEFAULT 0,
    desc_analisis NUMERIC DEFAULT 0,
    desc_comedor NUMERIC DEFAULT 0,
    desc_otros NUMERIC DEFAULT 0,
    facturado BOOLEAN DEFAULT true,
    detraccion BOOLEAN DEFAULT true,
    neto NUMERIC DEFAULT 0,
    fecha_elaboracion TIMESTAMP DEFAULT now(),
    created_at TIMESTAMP DEFAULT now()
);

-- Tabla de Lotes (Detalle)
CREATE TABLE lotes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    propuesta_id UUID REFERENCES propuestas(id) ON DELETE CASCADE,
    lote_id TEXT,
    fecha DATE,
    guia TEXT,
    tmh NUMERIC,
    humedad NUMERIC,
    ley_au NUMERIC,
    recup NUMERIC,
    precio NUMERIC,
    maquila NUMERIC,
    consumo NUMERIC,
    riesgo NUMERIC,
    servicios NUMERIC,
    flete NUMERIC,
    acopio NUMERIC,
    tms NUMERIC,
    factor NUMERIC,
    precio_tms NUMERIC,
    subtotal NUMERIC,
    importe NUMERIC,
    created_at TIMESTAMP DEFAULT now()
);

-- Opcional (Para desarrollo): Deshabilitar RLS temporalmente para facilitar pruebas
ALTER TABLE propuestas DISABLE ROW LEVEL SECURITY;
ALTER TABLE lotes DISABLE ROW LEVEL SECURITY;