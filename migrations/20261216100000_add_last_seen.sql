-- When the user last opened the app; the evening email skips anyone seen today.
alter table public.profiles add column last_seen_at timestamptz;
