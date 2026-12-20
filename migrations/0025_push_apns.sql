CREATE TABLE push_apns (
  did TEXT NOT NULL,
  token TEXT NOT NULL,
  env TEXT NOT NULL DEFAULT 'production',
  lang TEXT NOT NULL DEFAULT 'es',
  updated INTEGER NOT NULL,
  PRIMARY KEY (did, token)
);
CREATE INDEX push_apns_token ON push_apns(token);
