CREATE TABLE users(id TEXT PRIMARY KEY,google_sub TEXT NOT NULL UNIQUE,email TEXT NOT NULL,created_at INTEGER NOT NULL);
CREATE TABLE auth_states(state_hash TEXT PRIMARY KEY,browser_hash TEXT NOT NULL,nonce TEXT NOT NULL,return_to TEXT NOT NULL,tier TEXT,intent TEXT,expires_at INTEGER NOT NULL);
CREATE INDEX auth_states_expiry ON auth_states(expires_at);
CREATE TABLE sessions(token_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,kind TEXT NOT NULL CHECK(kind IN ('account','buyer')),expires_at INTEGER NOT NULL);
CREATE INDEX sessions_user ON sessions(user_id,kind);
CREATE INDEX sessions_expiry ON sessions(expires_at);
