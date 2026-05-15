-- Add predeterminada column to imagenes_vehiculos table
-- Run this SQL in your PostgreSQL database

ALTER TABLE imagenes_vehiculos 
ADD COLUMN IF NOT EXISTS predeterminada BOOLEAN DEFAULT false;

COMMENT ON COLUMN imagenes_vehiculos.predeterminada IS 'Indicates if this is the default/primary image for the vehicle';
