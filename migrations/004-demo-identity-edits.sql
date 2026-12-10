CREATE TABLE demo_identity_edits (
  resource TEXT NOT NULL CHECK (resource IN ('agents', 'ailments', 'therapies')),
  record_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  model_type TEXT,
  PRIMARY KEY (resource, record_id)
);
