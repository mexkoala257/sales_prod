ALTER TABLE "stores"
  ADD COLUMN IF NOT EXISTS "service_site_content" JSONB;
