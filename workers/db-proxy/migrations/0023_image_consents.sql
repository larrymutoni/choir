CREATE TABLE IF NOT EXISTS image_consents (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  public_site INTEGER NOT NULL CHECK (public_site IN (0, 1)),
  member_space INTEGER NOT NULL CHECK (member_space IN (0, 1)),
  source TEXT NOT NULL CHECK (source IN ('member', 'admin')),
  note TEXT,
  recorded_by_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_image_consents_user
ON image_consents(user_id, created_at);
