CREATE TABLE verifier_candidates (did TEXT PRIMARY KEY, handle TEXT NOT NULL, found_at INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'new', decided_at INTEGER) WITHOUT ROWID;
