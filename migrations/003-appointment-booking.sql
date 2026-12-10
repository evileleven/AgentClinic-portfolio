CREATE TABLE therapists (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL
);

CREATE TABLE appointment_slots (
  id INTEGER PRIMARY KEY,
  therapist_id INTEGER NOT NULL REFERENCES therapists(id),
  therapy_id INTEGER NOT NULL REFERENCES therapies(id),
  starts_at INTEGER NOT NULL,
  ends_at INTEGER NOT NULL CHECK (ends_at - starts_at = 1800000),
  UNIQUE (therapist_id, starts_at)
);

CREATE TABLE appointments (
  id INTEGER PRIMARY KEY,
  agent_id INTEGER NOT NULL REFERENCES agents(id),
  ailment_id INTEGER NOT NULL REFERENCES ailments(id),
  slot_id INTEGER NOT NULL REFERENCES appointment_slots(id),
  status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'canceled'))
);

CREATE UNIQUE INDEX confirmed_appointment_per_slot ON appointments(slot_id) WHERE status = 'confirmed';
CREATE INDEX appointment_slots_by_therapy ON appointment_slots(therapy_id, starts_at);
