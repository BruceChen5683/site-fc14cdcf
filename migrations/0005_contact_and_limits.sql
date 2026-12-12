CREATE TABLE rate_limits(bucket_hash TEXT NOT NULL,window_start INTEGER NOT NULL,hits INTEGER NOT NULL DEFAULT 0,expires_at INTEGER NOT NULL,PRIMARY KEY(bucket_hash,window_start));
CREATE INDEX rate_limits_expiry ON rate_limits(expires_at);
CREATE TABLE shipsite_contact_messages(id TEXT PRIMARY KEY,name TEXT,email TEXT NOT NULL,subject TEXT,message TEXT NOT NULL,submission_key TEXT NOT NULL UNIQUE,status TEXT NOT NULL DEFAULT 'new',path TEXT,payload TEXT,created_at TEXT NOT NULL);
CREATE INDEX contact_inbox ON shipsite_contact_messages(status,created_at DESC);
