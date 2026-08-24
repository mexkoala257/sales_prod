ALTER TABLE "products"
  ADD COLUMN IF NOT EXISTS "customization_options" JSONB;