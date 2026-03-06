-- Migration 004 DOWN: Revert bilingual categories
-- Merge name_en back and rename name_ar to name

ALTER TABLE categories DROP COLUMN IF EXISTS name_en;
ALTER TABLE categories RENAME COLUMN name_ar TO name;
