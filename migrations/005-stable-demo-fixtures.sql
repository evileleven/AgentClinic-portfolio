CREATE TABLE demo_fixtures (
  fixture_key TEXT PRIMARY KEY,
  agent_id INTEGER UNIQUE REFERENCES agents(id),
  ailment_id INTEGER UNIQUE REFERENCES ailments(id),
  therapy_id INTEGER UNIQUE REFERENCES therapies(id),
  therapist_id INTEGER UNIQUE REFERENCES therapists(id),
  expected_name TEXT NOT NULL,
  expected_model_type TEXT,
  CHECK ((agent_id IS NOT NULL) + (ailment_id IS NOT NULL) +
    (therapy_id IS NOT NULL) + (therapist_id IS NOT NULL) = 1)
);

-- Migrate the old fixed-ID fixtures once. Only a complete canonical Phase 2 seed
-- or the previous MVP seed marker establishes provenance for these IDs.
WITH legacy_fixtures(fixture_key, resource, id, name, model_type) AS (VALUES
  ('ada', 'agents', 1, 'Ada', 'Atlas'),
  ('grace', 'agents', 2, 'Grace', 'Compass'),
  ('turing', 'agents', 3, 'Turing', 'Relay'),
  ('prompt-fatigue', 'ailments', 1, 'Prompt fatigue', NULL),
  ('context-claustrophobia', 'ailments', 2, 'Context-window claustrophobia', NULL),
  ('guided-break', 'therapies', 1, 'Guided prompt break', NULL),
  ('context-reset', 'therapies', 2, 'Context reset', NULL),
  ('morgan', 'therapists', 1, 'Dr. Morgan', NULL),
  ('rivera', 'therapists', 2, 'Dr. Rivera', NULL)
), phase_two_seed AS (
  SELECT 1 WHERE
    (SELECT COUNT(*) FROM legacy_fixtures f JOIN agents a ON a.id = f.id AND a.name = f.name AND a.model_type = f.model_type WHERE f.resource = 'agents') = 3
    AND (SELECT COUNT(*) FROM legacy_fixtures f JOIN ailments a ON a.id = f.id AND a.name = f.name WHERE f.resource = 'ailments') = 2
    AND (SELECT COUNT(*) FROM agent_ailments WHERE (agent_id, ailment_id) IN ((1, 1), (1, 2), (3, 1))) = 3
)
INSERT INTO demo_fixtures (fixture_key, agent_id, ailment_id, therapy_id, therapist_id, expected_name, expected_model_type)
SELECT f.fixture_key,
  CASE WHEN f.resource = 'agents' THEN f.id END,
  CASE WHEN f.resource = 'ailments' THEN f.id END,
  CASE WHEN f.resource = 'therapies' THEN f.id END,
  CASE WHEN f.resource = 'therapists' THEN f.id END,
  COALESCE(edit.name, f.name), COALESCE(edit.model_type, f.model_type)
FROM legacy_fixtures f LEFT JOIN demo_identity_edits edit ON edit.resource = f.resource AND edit.record_id = f.id
WHERE (EXISTS (SELECT 1 FROM demo_seed_steps WHERE name = 'therapy-mappings')
    OR (f.resource IN ('agents', 'ailments') AND EXISTS (SELECT 1 FROM phase_two_seed)))
  AND CASE f.resource
    WHEN 'agents' THEN EXISTS (SELECT 1 FROM agents WHERE id = f.id)
    WHEN 'ailments' THEN EXISTS (SELECT 1 FROM ailments WHERE id = f.id)
    WHEN 'therapies' THEN EXISTS (SELECT 1 FROM therapies WHERE id = f.id)
    WHEN 'therapists' THEN EXISTS (SELECT 1 FROM therapists WHERE id = f.id)
  END;
