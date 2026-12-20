-- Ask FORGED usage log: one row per question, used only for the daily limit. Question text is never stored.
-- Additive: creates a new table, changes nothing existing. Apply only when enabling Ask FORGED.
create table if not exists public.ask_log (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  at timestamptz not null default now()
);
create index if not exists ask_log_user_at on public.ask_log (user_id, at desc);
alter table public.ask_log enable row level security; -- no policies: only the service role (edge function) reads or writes
