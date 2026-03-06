-- Migration 004: Add bilingual support for categories
-- Rename 'name' to 'name_ar' and add 'name_en' column

-- Rename existing name column to name_ar (Arabic)
ALTER TABLE categories RENAME COLUMN name TO name_ar;

-- Add English name column
ALTER TABLE categories ADD COLUMN name_en VARCHAR(255);
