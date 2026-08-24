ALTER TABLE "order_items"
  ADD COLUMN IF NOT EXISTS "team_member" JSONB;