ALTER TABLE clubs ADD COLUMN open INTEGER NOT NULL DEFAULT 0;
CREATE TABLE club_declined (club_id TEXT NOT NULL, did TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (club_id, did)) WITHOUT ROWID;
CREATE TABLE club_invitations (club_id TEXT NOT NULL, did TEXT NOT NULL, invited_by TEXT NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY (club_id, did)) WITHOUT ROWID;
UPDATE clubs SET open=1 WHERE mod_did='did:plc:q75sfnprgu2fqckhm74w5qhr' AND name IN ('Club de lectura en español','Club de música');
