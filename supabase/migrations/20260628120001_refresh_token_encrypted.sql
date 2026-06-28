-- Encrypt refresh_token at rest: add encrypted column, allow plaintext column to be null
alter table public.calendar_connections
  add column if not exists refresh_token_encrypted text;

alter table public.calendar_connections
  alter column refresh_token drop not null;

-- Revoke access to the encrypted column from users — only service_role can read/write it.
-- The existing column grants already restrict token columns; refresh_token_encrypted is not selectable
-- by authenticated users since only specific columns were granted in 20260612191653.
