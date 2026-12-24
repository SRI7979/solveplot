create table public.study_documents (
 user_id uuid not null references auth.users(id) on delete cascade,
 name text not null check(length(name) between 1 and 220),
 revision uuid not null default gen_random_uuid(),
 body text check(octet_length(body)<=2000000),
 primary key(user_id,name)
);
alter table public.study_documents enable row level security;
revoke all on public.study_documents from public, anon, authenticated;
grant select, insert, update on public.study_documents to service_role;
notify pgrst, 'reload schema';
