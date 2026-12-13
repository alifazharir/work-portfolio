-- Proposed future migration for review. The frontend does not run this file.
begin;

create schema if not exists portfolio_private;
revoke all on schema portfolio_private from public, anon, authenticated;
create table portfolio_private.administrators (
  user_id uuid primary key references auth.users(id) on delete cascade
);
revoke all on portfolio_private.administrators from public, anon, authenticated;
alter table portfolio_private.administrators enable row level security;

create function public.is_portfolio_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists(select 1 from portfolio_private.administrators where user_id = (select auth.uid())) $$;
revoke all on function public.is_portfolio_admin() from public;
grant execute on function public.is_portfolio_admin() to anon, authenticated;

create function portfolio_private.touch_row() returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := clock_timestamp();
  return new;
end $$;

create table public.sections (
  key text primary key check (key in ('work','experience','about','recognition','activities','skills','contact')),
  title text not null check (length(trim(title)) > 0),
  sort_order integer not null,
  published boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.sections enable row level security;
revoke all on public.sections from public, anon, authenticated;
grant select on public.sections to anon, authenticated;
grant update (title,sort_order,published) on public.sections to authenticated;
create policy read_sections on public.sections for select using (published or (select public.is_portfolio_admin()));
create policy edit_sections on public.sections for update to authenticated
using ((select public.is_portfolio_admin())) with check ((select public.is_portfolio_admin()));
create trigger touch_sections before update on public.sections for each row execute function portfolio_private.touch_row();

insert into public.sections (key,title,sort_order,published) values
  ('work','Selected work',10,true),('experience','Experience',20,true),
  ('about','About',30,true),('recognition','Credentials & achievements',40,true),
  ('activities','Organizations & service',50,true),('skills','Skills & tools',60,true),
  ('contact','Contact',70,true);

-- Each collection has its own table, table-level grants and row policies.
-- A shared shape keeps editing, attachments and the read-only feed consistent.
do $$
declare
  item record;
  union_parts text[] := '{}';
begin
  for item in select * from (values
    ('profile','about'),('education','about'),('experiences','experience'),
    ('projects','work'),('publications','work'),('certifications','recognition'),
    ('achievements','recognition'),('skills','skills'),('activities','activities'),('social_links','contact')
  ) as mapping(tbl,section) loop
    execute format('create table public.%I (
      id uuid primary key default gen_random_uuid(),
      section_key text not null default %L references public.sections(key) check (section_key = %L),
      title text not null check (length(trim(title)) between 1 and 400),
      short_title text not null default '''',
      subtitle text not null default '''',
      category text not null default '''',
      period text not null default '''',
      location text not null default '''',
      status text not null default '''',
      summary text not null default '''',
      details text[] not null default ''{}'',
      tags text[] not null default ''{}'',
      highlight text not null default '''',
      link_url text not null default '''',
      repo_url text not null default '''',
      demo_url text not null default '''',
      artwork text not null default ''grid'' check (artwork in (''grid'',''survival'',''finance'',''forecast'')),
      image_path text not null default '''',
      file_path text not null default '''',
      featured boolean not null default false,
      published boolean not null default false,
      sort_order integer not null default 100,
      updated_at timestamptz not null default now()
    )', item.tbl,item.section,item.section);
    execute format('alter table public.%I enable row level security',item.tbl);
    execute format('revoke all on public.%I from public, anon, authenticated',item.tbl);
    execute format('grant select on public.%I to anon, authenticated',item.tbl);
    execute format('grant insert, update, delete on public.%I to authenticated',item.tbl);
    execute format('create policy read_content on public.%I for select using (
      (published and exists (select 1 from public.sections s where s.key = section_key and s.published))
      or (select public.is_portfolio_admin()))',item.tbl);
    execute format('create policy manage_content on public.%I for all to authenticated
      using ((select public.is_portfolio_admin())) with check ((select public.is_portfolio_admin()))',item.tbl);
    execute format('create trigger touch before update on public.%I for each row execute function portfolio_private.touch_row()',item.tbl);
    execute format('create index on public.%I (sort_order,id) where published',item.tbl);
    union_parts := array_append(union_parts,format('select %L::text as collection, t.* from public.%I t',item.tbl,item.tbl));
  end loop;
  execute 'create view public.portfolio_entries with (security_invoker=true) as ' || array_to_string(union_parts,' union all ');
end $$;
create unique index profile_singleton on public.profile ((true));
revoke all on public.portfolio_entries from public, anon, authenticated;
grant select on public.portfolio_entries to anon, authenticated;

-- Public callers and signed-in admins receive the same published-only homepage.
create function public.portfolio_snapshot() returns jsonb language sql stable security invoker
set search_path = '' as $$
  select jsonb_build_object(
    'sections', coalesce((select jsonb_agg(s order by sort_order,key) from public.sections s where published),'[]'::jsonb),
    'entries', coalesce((select jsonb_agg(e order by e.sort_order,e.id)
      from public.portfolio_entries e join public.sections s on s.key=e.section_key
      where e.published and s.published),'[]'::jsonb)
  )
$$;
revoke all on function public.portfolio_snapshot() from public;
grant execute on function public.portfolio_snapshot() to anon, authenticated;

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('portfolio-media','portfolio-media',false,5242880,array['image/webp','image/jpeg','image/png','application/pdf']);
create policy portfolio_media_read on storage.objects for select to anon, authenticated
using (bucket_id='portfolio-media' and (
  (select public.is_portfolio_admin()) or exists (
    select 1 from public.portfolio_entries e join public.sections s on e.section_key=s.key
    where e.published and s.published and storage.objects.name in (e.image_path,e.file_path)
  )
));
create policy portfolio_media_upload on storage.objects for insert to authenticated
with check (bucket_id='portfolio-media' and (select public.is_portfolio_admin()));
create policy portfolio_media_remove on storage.objects for delete to authenticated
using (bucket_id='portfolio-media' and (select public.is_portfolio_admin()));
commit;

