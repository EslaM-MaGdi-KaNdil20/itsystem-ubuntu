-- Migration 005: Add bilingual description for categories
-- Rename 'description' to 'description_ar' and add 'description_en' column

ALTER TABLE categories RENAME COLUMN description TO description_ar;
ALTER TABLE categories ADD COLUMN description_en TEXT;
