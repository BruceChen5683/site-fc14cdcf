CREATE TABLE workspaces(id TEXT PRIMARY KEY,owner_id TEXT NOT NULL REFERENCES users(id),created_at INTEGER NOT NULL);
CREATE INDEX workspace_owner ON workspaces(owner_id);
CREATE TABLE workspace_members(workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,role TEXT NOT NULL CHECK(role IN ('owner','member')),joined_at INTEGER NOT NULL,PRIMARY KEY(workspace_id,user_id));
CREATE UNIQUE INDEX single_workspace_owner ON workspace_members(workspace_id) WHERE role='owner';
CREATE INDEX member_workspaces ON workspace_members(user_id,workspace_id);
CREATE TABLE workspace_invites(id TEXT PRIMARY KEY,workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,token_hash TEXT NOT NULL UNIQUE,expires_at INTEGER NOT NULL,used_at INTEGER,revoked_at INTEGER);
CREATE INDEX workspace_invites_active ON workspace_invites(workspace_id,expires_at);
CREATE TABLE workspace_mutations(workspace_id TEXT NOT NULL,user_id TEXT NOT NULL,request_key TEXT NOT NULL,request_hash TEXT NOT NULL,action TEXT NOT NULL,result_id TEXT,expires_at INTEGER NOT NULL,PRIMARY KEY(workspace_id,user_id,request_key));
CREATE INDEX workspace_mutation_expiry ON workspace_mutations(expires_at);
