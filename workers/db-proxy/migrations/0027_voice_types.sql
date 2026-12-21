ALTER TABLE members
ADD COLUMN voice_part TEXT
CHECK (
  voice_part IS NULL OR
  voice_part IN (
    'soprano',
    'alto',
    'tenor',
    'baryton',
    'basse'
  )
);

UPDATE members
SET voice_part = voice_type;

ALTER TABLE members
DROP COLUMN voice_type;

ALTER TABLE members
RENAME COLUMN voice_part TO voice_type;
