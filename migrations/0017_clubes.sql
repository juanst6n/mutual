CREATE TABLE clubs (id TEXT PRIMARY KEY, name TEXT NOT NULL, hobby TEXT NOT NULL, mode TEXT NOT NULL, city TEXT, mascot TEXT NOT NULL, mod_did TEXT NOT NULL, convo_id TEXT, status TEXT NOT NULL DEFAULT 'active', created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
CREATE TABLE club_members (club_id TEXT NOT NULL, did TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'member', joined_at INTEGER NOT NULL, invited_by TEXT, PRIMARY KEY (club_id, did)) WITHOUT ROWID;
CREATE INDEX club_members_did ON club_members(did);
CREATE TABLE club_invites (code TEXT PRIMARY KEY, club_id TEXT NOT NULL, created_by TEXT NOT NULL, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL);
CREATE TABLE club_requests (club_id TEXT NOT NULL, did TEXT NOT NULL, invited_by TEXT, created_at INTEGER NOT NULL, PRIMARY KEY (club_id, did)) WITHOUT ROWID;
CREATE TABLE club_kicks (club_id TEXT NOT NULL, did TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (club_id, did)) WITHOUT ROWID;
CREATE TABLE club_props (id TEXT PRIMARY KEY, club_id TEXT NOT NULL, did TEXT NOT NULL, title TEXT NOT NULL, day TEXT, created_at INTEGER NOT NULL);
CREATE TABLE club_rsvps (prop_id TEXT NOT NULL, did TEXT NOT NULL, PRIMARY KEY (prop_id, did)) WITHOUT ROWID;
CREATE TABLE club_succession (club_id TEXT PRIMARY KEY, candidate TEXT, offered_at INTEGER, expires_at INTEGER, tried TEXT NOT NULL DEFAULT '[]') WITHOUT ROWID;
