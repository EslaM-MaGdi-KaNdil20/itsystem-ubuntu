-- Rollback soft deletes
ALTER TABLE employees DROP COLUMN IF EXISTS deleted_at;
ALTER TABLE devices DROP COLUMN IF EXISTS deleted_at;
ALTER TABLE departments DROP COLUMN IF EXISTS deleted_at;
ALTER TABLE servers DROP COLUMN IF EXISTS deleted_at;
ALTER TABLE subscriptions DROP COLUMN IF EXISTS deleted_at;
