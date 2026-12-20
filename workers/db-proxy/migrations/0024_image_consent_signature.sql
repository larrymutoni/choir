ALTER TABLE image_consents ADD COLUMN signature_name TEXT;
ALTER TABLE image_consents ADD COLUMN form_file_id TEXT;
ALTER TABLE image_consents ADD COLUMN withdrawal INTEGER NOT NULL DEFAULT 0;
ALTER TABLE image_consents ADD COLUMN handled_at TEXT;
ALTER TABLE image_consents ADD COLUMN handled_by_user_id TEXT;
