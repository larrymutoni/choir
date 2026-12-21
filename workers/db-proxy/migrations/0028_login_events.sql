CREATE TABLE login_events (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX idx_login_events_created_at
ON login_events(created_at);

CREATE INDEX idx_login_events_user_id
ON login_events(user_id);
