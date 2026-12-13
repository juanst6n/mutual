CREATE TABLE match_acts (did TEXT NOT NULL, other TEXT NOT NULL, acts TEXT NOT NULL, updated_at INTEGER NOT NULL, PRIMARY KEY (did, other)) WITHOUT ROWID;
CREATE INDEX match_acts_other ON match_acts(other);
