create or replace function portfolio_private.is_editor() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select from auth.identities i join auth.users u on u.id=i.user_id
    where i.user_id=auth.uid() and i.provider='github' and i.provider_id='313743868'
      and u.deleted_at is null and (u.banned_until is null or u.banned_until < now())
  )
$$;
