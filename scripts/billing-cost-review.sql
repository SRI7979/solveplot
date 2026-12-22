-- Read-only. Last 30 complete UTC days, excluding the current day.
-- The account row is a second view of the same costs. Do not sum across views.
with bounds as (
  select date_trunc('day', now() at time zone 'UTC') as end_utc
), requests as (
  select user_id, solve_id,
    case when bool_or(call = 'tutor') then 'tutor'
         when bool_or(call = 'candidates') then 'new_solve'
         else 'other_solver' end as kind,
    sum(cost_usd) as cost,
    count(*) as calls,
    count(*) filter (where estimated) as estimates,
    count(*) filter (where status <> 'completed') as incomplete
  from public.model_usage cross join bounds
  where created_at >= ((end_utc - interval '30 days') at time zone 'UTC')
    and created_at < (end_utc at time zone 'UTC')
  group by user_id, solve_id
), samples as (
  select kind, cost, calls, estimates, incomplete from requests
  union all
  select 'active_account', sum(cost), sum(calls), sum(estimates), sum(incomplete)
  from requests where user_id is not null group by user_id
)
select kinds.kind,
  count(cost)::int as samples,
  coalesce(sum(calls), 0)::int as model_calls,
  coalesce(sum(estimates), 0)::int as estimated_calls,
  coalesce(sum(incomplete), 0)::int as incomplete_calls,
  coalesce(sum(cost), 0) as total_usd,
  round(avg(cost), 6) as mean_usd,
  percentile_disc(0.50) within group (order by cost) as p50_usd,
  percentile_disc(0.95) within group (order by cost) as p95_usd
from (values ('new_solve'), ('tutor'), ('other_solver'), ('active_account')) as kinds(kind)
left join samples using (kind)
group by kinds.kind order by kinds.kind;
