-- All access goes through the authenticated server. A revision prevents stale
-- devices from overwriting newer turns or bringing deleted conversations back.
create table public.tutor_threads (
  student uuid not null references auth.users(id) on delete cascade,
  id uuid not null,
  revision uuid not null,
  updated_at timestamptz not null default now(),
  title text not null,
  english text,
  practice jsonb,
  turns jsonb not null check (jsonb_typeof(turns) = 'array'),
  primary key (student, id)
);
create index tutor_recent on public.tutor_threads(student,updated_at desc);
alter table public.tutor_threads enable row level security;
revoke all on public.tutor_threads from public, anon, authenticated;
grant select, insert, update, delete on public.tutor_threads to service_role;

create function public.save_tutor_thread(p_student uuid, p_id uuid, p_base uuid, p_revision uuid,
  p_english text, p_turns jsonb, p_import boolean, p_practice jsonb default null)
returns boolean language plpgsql security invoker set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(p_student::text, 32));
  if exists (select 1 from public.tutor_threads where student=p_student and id=p_id and revision=p_revision) then
    return true;
  end if;
  if p_base is null then
    insert into public.tutor_threads(student,id,revision,title,english,turns,practice,updated_at)
    values (p_student,p_id,p_revision,left(p_turns->0->>'question',180),p_english,p_turns,p_practice,
      clock_timestamp() - case when p_import then interval '1 year' else interval '0' end)
    on conflict do nothing;
  else
    update public.tutor_threads set turns=p_turns,revision=p_revision,updated_at=clock_timestamp()
    where student=p_student and id=p_id and revision=p_base;
  end if;
  if not found then return p_import; end if;
  delete from public.tutor_threads where student=p_student and id in
    (select id from public.tutor_threads where student=p_student order by updated_at desc,id offset 30);
  return true;
end $$;

-- Use the same rolling windows as reserve_plan_tutor. Index from newest
-- so a downgrade waits for enough reservations to expire, not just one.
create function public.tutor_slots(p_student uuid, p_max integer, p_advanced integer)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_strip_nulls(jsonb_build_object(
    'daily',times[p_max] + 86400000,
    'advanced',advanced_times[p_advanced] + 86400000,
    'rate',case when times[10] > extract(epoch from now())*1000-60000 then times[10]+60000 end
  )) from (
    select array_agg(ms order by ms desc) times,
      array_agg(ms order by ms desc) filter(where advanced) advanced_times
    from (select ceil(extract(epoch from created_at)*1000)::bigint ms,advanced
          from public.daily_tutor_questions
          where user_id=p_student and created_at>now()-interval '24 hours') events
  ) slots
$$;
revoke all on function public.save_tutor_thread(uuid,uuid,uuid,uuid,text,jsonb,boolean,jsonb),public.tutor_slots(uuid,integer,integer) from public,anon,authenticated;
grant execute on function public.save_tutor_thread(uuid,uuid,uuid,uuid,text,jsonb,boolean,jsonb),public.tutor_slots(uuid,integer,integer) to service_role;
notify pgrst, 'reload schema';
