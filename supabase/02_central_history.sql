begin;

create table if not exists public.da2_central_prediction_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  predicted_class smallint not null check (predicted_class in (0, 1)),
  predicted_label text not null check (char_length(trim(predicted_label)) between 1 and 80),
  created_at timestamptz not null default now()
);

create index if not exists da2_central_prediction_history_user_created_idx
  on public.da2_central_prediction_history (user_id, created_at desc, id desc);

alter table public.da2_central_prediction_history enable row level security;

revoke all on public.da2_central_prediction_history from public, anon, authenticated;
grant select, delete on public.da2_central_prediction_history to authenticated;
grant insert (user_id, predicted_class, predicted_label)
  on public.da2_central_prediction_history to authenticated;

-- Chạy trong Supabase của web quản lí sau khi điền OAuth client ID của DA2.
do $$
declare
  client text := 'YOUR_DA2_CLIENT_ID';
begin
  if client = 'YOUR_DA2_CLIENT_ID' or trim(client) = '' then
    raise exception 'Điền DA2_CLIENT_ID trước khi chạy.';
  end if;
  drop policy if exists da2_account_access on public.da2_central_prediction_history;
  execute format(
    'create policy da2_account_access on public.da2_central_prediction_history
     for all to authenticated
     using (user_id = (select auth.uid()) and (select auth.jwt()->>''client_id'') = %L)
     with check (user_id = (select auth.uid()) and (select auth.jwt()->>''client_id'') = %L)',
     client, client);
end $$;

commit;
