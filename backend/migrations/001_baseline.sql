-- Initial migration: Create schema_migrations tracking table
-- This migration is self-referencing and marks itself as applied
-- All existing tables are created by initDb.js; this is the baseline.

SELECT 1; -- no-op baseline
