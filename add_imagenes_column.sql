-- Add imagenes column to vehiculos table
-- Run this SQL in your PostgreSQL database

ALTER TABLE vehiculos 
ADD COLUMN IF NOT EXISTS imagenes jsonb;

-- Optional: Add a comment to the column
COMMENT ON COLUMN vehiculos.imagenes IS 'JSON array of vehicle image URLs';
