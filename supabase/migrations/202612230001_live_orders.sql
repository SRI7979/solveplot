create table public.live_orders (
 id uuid primary key default gen_random_uuid(),
 student uuid not null references auth.users(id),
 customer text unique,
 offer text not null,
 price text not null,
 session text unique,
 state text not null default 'pending',
 until bigint,
 revision integer not null default 0,
 created_at timestamptz not null default now()
);
alter table public.live_orders enable row level security;
revoke all on public.live_orders from anon, authenticated, public;
grant select,insert,update on public.live_orders to service_role;
create unique index live_order_per_student on public.live_orders(student) where state <> 'closed';
alter table public.daily_tutor_questions add column advanced boolean not null default false;
create function public.reserve_plan_tutor(p_student uuid,p_max integer,p_advanced integer,p_use_advanced boolean)
returns text language plpgsql security invoker set search_path = '' as $$
declare used int; advanced_used int; recent int;
begin
 perform pg_advisory_xact_lock(hashtextextended(p_student::text,19));
 select count(*),count(*) filter(where advanced),count(*) filter(where created_at>now()-interval '1 minute')
 into used,advanced_used,recent from public.daily_tutor_questions
 where user_id=p_student and created_at>now()-interval '24 hours';
 if recent>=10 then return 'rate'; end if;
 if used>=p_max then return 'daily'; end if;
 if p_use_advanced and advanced_used>=p_advanced then return 'advanced'; end if;
 insert into public.daily_tutor_questions(user_id,advanced) values(p_student,p_use_advanced);
 return 'ok';
end $$;
revoke all on function public.reserve_plan_tutor(uuid,integer,integer,boolean) from public,anon,authenticated;
grant execute on function public.reserve_plan_tutor(uuid,integer,integer,boolean) to service_role;
notify pgrst, 'reload schema';
