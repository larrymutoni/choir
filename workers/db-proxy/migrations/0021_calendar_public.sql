ALTER TABLE calendar_events
ADD COLUMN is_public INTEGER NOT NULL DEFAULT 0 CHECK (is_public IN (0, 1));

CREATE INDEX idx_calendar_events_public
ON calendar_events(is_public, start_at);
