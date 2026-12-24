create or replace function public.save_tutor_thread(p_student uuid, p_id uuid, p_base uuid, p_revision uuid,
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
  return true;
end $$;
