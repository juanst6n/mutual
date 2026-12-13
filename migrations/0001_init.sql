CREATE TABLE profiles (
  did TEXT PRIMARY KEY,
  presencial INTEGER NOT NULL,
  virtual INTEGER NOT NULL,
  hobbies TEXT NOT NULL,
  consent_at INTEGER NOT NULL,
  consent_version TEXT NOT NULL,
  adult_at INTEGER NOT NULL,
  valid_until INTEGER NOT NULL,
  push_endpoint TEXT,
  push_estado TEXT NOT NULL DEFAULT 'off',
  push_open_ym TEXT,
  push_last_ym TEXT,
  suspended INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE INDEX profiles_valid ON profiles(valid_until);
CREATE TABLE swipes (owner_did TEXT NOT NULL, huella TEXT NOT NULL, PRIMARY KEY (owner_did, huella)) WITHOUT ROWID;
CREATE TABLE matches (did_a TEXT NOT NULL, did_b TEXT NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY (did_a, did_b)) WITHOUT ROWID;
CREATE INDEX matches_b ON matches(did_b);
CREATE TABLE blocks (owner_did TEXT NOT NULL, huella TEXT NOT NULL, PRIMARY KEY (owner_did, huella)) WITHOUT ROWID;
CREATE INDEX blocks_huella ON blocks(huella);
CREATE TABLE reports (id TEXT PRIMARY KEY, reported_did TEXT NOT NULL, reason TEXT NOT NULL, created_at INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'open');
CREATE INDEX reports_created ON reports(created_at);
CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE sessions (token_hash TEXT PRIMARY KEY, did TEXT NOT NULL, expires_at INTEGER NOT NULL);
CREATE INDEX sessions_did ON sessions(did);
CREATE TABLE oauth_states (key TEXT PRIMARY KEY, value_enc TEXT NOT NULL, expires_at INTEGER NOT NULL);
CREATE TABLE rate_limits (key TEXT PRIMARY KEY, count INTEGER NOT NULL, expires_at INTEGER NOT NULL);
