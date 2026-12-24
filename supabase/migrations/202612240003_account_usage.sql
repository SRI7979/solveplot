-- Read all rolling windows from one database snapshot and one clock.
create or replace function public.account_usage(p_student uuid,p_solves integer,p_max integer,p_advanced integer)
returns jsonb language sql stable security invoker set search_path = '' as $$
 with solves as (
   select array_agg(created_at order by created_at desc) as times
   from public.daily_solves where user_id=p_student and created_at>now()-interval '24 hours'
 ), tutor as (
   select count(*) as replies,count(*) filter(where advanced) as advanced
   from public.daily_tutor_questions where user_id=p_student and created_at>now()-interval '24 hours'
 )
 select jsonb_build_object(
   'serverTime',floor(extract(epoch from now())*1000),
   'used',jsonb_build_object('solves',coalesce(cardinality(times),0),'replies',replies,'advanced',advanced),
   'slots',public.tutor_slots(p_student,p_max,p_advanced) ||
     jsonb_strip_nulls(jsonb_build_object('solves',ceil(extract(epoch from times[p_solves])*1000)+86400000))
 ) from solves cross join tutor
$$;
revoke all on function public.account_usage(uuid,integer,integer,integer) from public,anon,authenticated;
grant execute on function public.account_usage(uuid,integer,integer,integer) to service_role;
notify pgrst, 'reload schema';
