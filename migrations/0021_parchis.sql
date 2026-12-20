CREATE TABLE pch_games (id TEXT PRIMARY KEY, owner TEXT NOT NULL, status TEXT NOT NULL, n INTEGER NOT NULL, seats TEXT NOT NULL, state TEXT NOT NULL, log TEXT NOT NULL DEFAULT '[]', seq INTEGER NOT NULL DEFAULT 0, version INTEGER NOT NULL DEFAULT 0, turn_did TEXT, deadline INTEGER, winner INTEGER, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
CREATE INDEX pch_games_due ON pch_games(status, deadline);
CREATE INDEX pch_games_turn ON pch_games(turn_did);
CREATE TABLE pch_players (game_id TEXT NOT NULL, seat INTEGER NOT NULL, did TEXT NOT NULL, status TEXT NOT NULL, PRIMARY KEY (game_id, seat)) WITHOUT ROWID;
CREATE INDEX pch_players_did ON pch_players(did, status);
