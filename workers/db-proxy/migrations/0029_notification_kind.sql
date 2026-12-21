ALTER TABLE notifications
ADD COLUMN kind TEXT NOT NULL DEFAULT 'message'
CHECK (
  kind IN (
    'calendar',
    'resources',
    'gallery',
    'documents',
    'message'
  )
);

UPDATE notifications
SET kind = CASE
  WHEN href LIKE '/membre/calendrier%' THEN 'calendar'
  WHEN href LIKE '/membre/ressources%' THEN 'resources'
  WHEN href LIKE '/membre/galerie%' THEN 'gallery'
  WHEN href LIKE '/membre/documents%' OR href LIKE '/membre/rgpd%' THEN 'documents'
  ELSE 'message'
END;
