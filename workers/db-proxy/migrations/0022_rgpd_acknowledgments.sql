CREATE TABLE IF NOT EXISTS rgpd_acknowledgments (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  file_id TEXT NOT NULL REFERENCES resource_files(id) ON DELETE CASCADE,
  acknowledged_at TEXT NOT NULL,
  PRIMARY KEY (user_id, file_id)
);

CREATE INDEX IF NOT EXISTS idx_rgpd_acknowledgments_file
ON rgpd_acknowledgments(file_id);
