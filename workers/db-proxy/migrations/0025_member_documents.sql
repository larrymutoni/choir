CREATE TABLE IF NOT EXISTS document_categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS member_documents (
  id TEXT PRIMARY KEY,
  file_id TEXT NOT NULL UNIQUE REFERENCES resource_files(id) ON DELETE CASCADE,
  category_id TEXT NOT NULL REFERENCES document_categories(id),
  title TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('read', 'sign')),
  questions TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  published_at TEXT,
  created_by_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_member_documents_category ON member_documents(category_id);

CREATE TABLE IF NOT EXISTS document_responses (
  id TEXT PRIMARY KEY,
  document_id TEXT NOT NULL REFERENCES member_documents(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  answers TEXT,
  signature_name TEXT,
  source TEXT NOT NULL CHECK (source IN ('member', 'admin')),
  note TEXT,
  recorded_by_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  withdrawal INTEGER NOT NULL DEFAULT 0,
  handled_at TEXT,
  handled_by_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  archived_at TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_document_responses_document ON document_responses(document_id, user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_document_responses_user ON document_responses(user_id);

INSERT OR IGNORE INTO document_categories (id, name, sort_order, created_at) VALUES
  ('droit-image', 'Droit à l’image', 1, '2026-12-20T00:00:00.000Z'),
  ('registre', 'Registre des données', 2, '2026-12-20T00:00:00.000Z'),
  ('exigences', 'Exigences techniques', 3, '2026-12-20T00:00:00.000Z'),
  ('autres', 'Autres documents', 4, '2026-12-20T00:00:00.000Z');
