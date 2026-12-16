CREATE TABLE pokes (did TEXT NOT NULL, other TEXT NOT NULL, at INTEGER NOT NULL, seen_at INTEGER, PRIMARY KEY (did, other)) WITHOUT ROWID;
CREATE INDEX pokes_other ON pokes(other);
CREATE INDEX pokes_at ON pokes(at);
