CREATE TABLE tp_games (id TEXT PRIMARY KEY, a TEXT NOT NULL, b TEXT NOT NULL, status TEXT NOT NULL, state TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 0, turn_did TEXT, deadline INTEGER, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
CREATE INDEX tp_games_a ON tp_games(a, status);
CREATE INDEX tp_games_b ON tp_games(b, status);
CREATE INDEX tp_games_due ON tp_games(status, deadline);
