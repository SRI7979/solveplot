-- Account-scoped question bank attempts, annotations, and resume state. Apply before enabling cloud sync.
-- Completion/accuracy values are learner activity, not certified exam results.
begin;

create table public.question_bank_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{"version":1,"attempts":{},"annotations":{},"resume":null,"resumeUpdatedAt":null}'::jsonb
    check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 2097152),
  revision bigint not null default 1 check (revision between 1 and 2147483647),
  updated_at timestamptz not null default now()
);

create function public.touch_question_bank_progress() returns trigger
language plpgsql set search_path = pg_catalog, public as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
create trigger question_bank_progress_updated before update on public.question_bank_progress
  for each row execute function public.touch_question_bank_progress();

alter table public.question_bank_progress enable row level security;
revoke all on public.question_bank_progress from anon, authenticated;
grant select, insert, update on public.question_bank_progress to authenticated;
grant all on public.question_bank_progress to service_role;
create policy "Read own question bank progress" on public.question_bank_progress for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Create own question bank progress" on public.question_bank_progress for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Update own question bank progress" on public.question_bank_progress for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

commit;
