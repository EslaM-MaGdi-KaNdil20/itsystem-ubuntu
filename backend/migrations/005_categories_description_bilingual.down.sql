-- Migration 005 DOWN: Revert bilingual description
ALTER TABLE categories DROP COLUMN IF EXISTS description_en;
ALTER TABLE categories RENAME COLUMN description_ar TO description;
