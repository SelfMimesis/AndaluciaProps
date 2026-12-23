alter table public.popups add column deleted_at timestamptz,
  add constraint deleted_popups_are_archived check (deleted_at is null or status = 'archived');
