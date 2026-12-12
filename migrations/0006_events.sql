CREATE TABLE shipsite_events(id TEXT PRIMARY KEY,name TEXT NOT NULL,path TEXT NOT NULL,props TEXT NOT NULL,occurred_at TEXT NOT NULL,sid TEXT NOT NULL DEFAULT '');
CREATE INDEX events_time ON shipsite_events(occurred_at);
