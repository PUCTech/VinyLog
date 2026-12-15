CREATE SCHEMA IF NOT EXISTS vinylog_private;
CREATE TABLE IF NOT EXISTS vinylog_private.refresh_sessions (
    digest varchar(64) PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    expires_at bigint NOT NULL
);
CREATE INDEX IF NOT EXISTS refresh_expiry ON vinylog_private.refresh_sessions(expires_at);
