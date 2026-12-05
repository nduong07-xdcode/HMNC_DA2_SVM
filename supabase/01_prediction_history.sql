begin;

create table if not exists public.da2_prediction_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  predicted_class smallint not null check (predicted_class in (0, 1)),
  predicted_label text not null check (char_length(trim(predicted_label)) between 1 and 80),
  created_at timestamptz not null default now()
);

create index if not exists da2_prediction_history_user_created_idx
  on public.da2_prediction_history (user_id, created_at desc, id desc);

alter table public.da2_prediction_history enable row level security;

revoke all on public.da2_prediction_history from public, anon, authenticated;
grant select, delete on public.da2_prediction_history to authenticated;
grant insert (user_id, predicted_class, predicted_label)
  on public.da2_prediction_history to authenticated;

drop policy if exists "da2_history_select_own" on public.da2_prediction_history;
create policy "da2_history_select_own" on public.da2_prediction_history
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "da2_history_insert_own" on public.da2_prediction_history;
create policy "da2_history_insert_own" on public.da2_prediction_history
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "da2_history_delete_own" on public.da2_prediction_history;
create policy "da2_history_delete_own" on public.da2_prediction_history
  for delete to authenticated
  using ((select auth.uid()) = user_id);

commit;
