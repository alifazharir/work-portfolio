create schema if not exists portfolio_private;
revoke all on schema portfolio_private from public, anon, authenticated;
grant usage on schema portfolio_private to authenticated, anon;

create function portfolio_private.is_editor() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from auth.users u where u.id = auth.uid()
    and lower(u.email) = 'alifazharir@gmail.com'
    and u.email_confirmed_at is not null and u.deleted_at is null
    and (u.banned_until is null or u.banned_until < now()))
$$;
revoke all on function portfolio_private.is_editor() from public, anon;
grant execute on function portfolio_private.is_editor() to authenticated;

create function public.portfolio_is_editor() returns boolean
language sql stable security invoker set search_path = '' as $$
  select portfolio_private.is_editor()
$$;
revoke all on function public.portfolio_is_editor() from public, anon;
grant execute on function public.portfolio_is_editor() to authenticated;

create table public.portfolio_items (
  key text primary key,
  kind text not null check(kind in ('sections','profile','education','metrics','photos','experiences','projects','publications','certifications','achievements','activities','skills','social_links','cv')),
  body jsonb not null,
  revision uuid not null default gen_random_uuid(),
  constraint valid_item check (case when kind='cv' then key='cv:versions' and jsonb_typeof(body)='array'
    else coalesce(jsonb_typeof(body)='object' and jsonb_typeof(body->'published')='boolean'
    and key=kind||':'||(case when kind='sections' then body->>'key' else body->>'id' end)
    and length(trim(body->>'title')) between 1 and 400,false) end)
);
create unique index portfolio_one_profile on public.portfolio_items(kind) where kind='profile';
alter table public.portfolio_items enable row level security;
revoke all on public.portfolio_items from public, anon, authenticated;
grant select on public.portfolio_items to anon, authenticated;
grant insert,update,delete on public.portfolio_items to authenticated;

create function portfolio_private.visible_section(section_id text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select from public.portfolio_items where key='sections:'||section_id and body->'published'='true'::jsonb)
$$;
revoke all on function portfolio_private.visible_section(text) from public;
grant execute on function portfolio_private.visible_section(text) to anon, authenticated;

create policy portfolio_read on public.portfolio_items for select to anon, authenticated
using (kind='cv' or (body->'published'='true'::jsonb and
  (kind='sections' or portfolio_private.visible_section(body->>'section_key'))));
create policy portfolio_edit on public.portfolio_items for all to authenticated
using ((select portfolio_private.is_editor())) with check ((select portfolio_private.is_editor()));

create function public.portfolio_reorder(expected jsonb, changes jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if not portfolio_private.is_editor() then raise exception 'Forbidden'; end if;
  lock table public.portfolio_items in share row exclusive mode;
  if expected is distinct from (select coalesce(jsonb_object_agg(key,revision),'{}'::jsonb)
    from public.portfolio_items where kind in ('projects','publications'))
    then raise exception 'Urutan berubah. Muat ulang.'; end if;
  update public.portfolio_items i set body=i.body || jsonb_build_object('sort_order',c.sort_order,'featured',c.featured),
    revision=gen_random_uuid()
  from jsonb_to_recordset(changes) as c(key text,sort_order int,featured boolean)
  where i.key=c.key and i.kind in ('projects','publications');
end $$;
revoke all on function public.portfolio_reorder(jsonb,jsonb) from public,anon;
grant execute on function public.portfolio_reorder(jsonb,jsonb) to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('portfolio-media','portfolio-media',false,5242880,array['image/png','image/jpeg','image/webp','application/pdf']);
create policy portfolio_media_read on storage.objects for select to anon,authenticated
using (bucket_id='portfolio-media' and exists(
  select from public.portfolio_items i where i.body->>'image_path'=objects.name
  or i.body->>'file_path'=objects.name or i.body->'gallery' @> jsonb_build_array(jsonb_build_object('path',objects.name))));
create policy portfolio_media_edit on storage.objects for all to authenticated
using (bucket_id='portfolio-media' and (select portfolio_private.is_editor()))
with check (bucket_id='portfolio-media' and (select portfolio_private.is_editor()));
