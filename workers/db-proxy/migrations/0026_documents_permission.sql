ALTER TABLE roles ADD COLUMN documents INTEGER NOT NULL DEFAULT 0;
ALTER TABLE custom_roles ADD COLUMN documents INTEGER NOT NULL DEFAULT 0 CHECK (documents IN (0, 1));

UPDATE roles SET documents = 1 WHERE name IN ('admin', 'super_admin');
UPDATE custom_roles SET documents = content;
