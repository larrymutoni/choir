ALTER TABLE roles ADD COLUMN technical INTEGER NOT NULL DEFAULT 0;
ALTER TABLE custom_roles ADD COLUMN technical INTEGER NOT NULL DEFAULT 0 CHECK (technical IN (0, 1));

UPDATE roles SET technical = 1 WHERE name IN ('admin', 'super_admin');
