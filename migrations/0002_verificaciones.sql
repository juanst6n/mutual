CREATE TABLE verifiers (handle TEXT PRIMARY KEY, did TEXT, label TEXT NOT NULL, pds TEXT, gen INTEGER NOT NULL DEFAULT 1, cursor TEXT, complete INTEGER NOT NULL DEFAULT 0, synced_at INTEGER NOT NULL DEFAULT 0, disabled INTEGER NOT NULL DEFAULT 0, error TEXT);
CREATE TABLE verifications (uri TEXT PRIMARY KEY, issuer TEXT NOT NULL, subject TEXT NOT NULL, gen INTEGER NOT NULL);
CREATE INDEX verifications_subject ON verifications(subject);
