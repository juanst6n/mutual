CREATE TABLE alerts (id INTEGER PRIMARY KEY AUTOINCREMENT, did TEXT NOT NULL, kind TEXT NOT NULL, ref TEXT, n INTEGER, created_at INTEGER NOT NULL, read_at INTEGER);
CREATE INDEX alerts_did ON alerts(did, created_at);
