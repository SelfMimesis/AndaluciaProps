alter table public.popups add column photo_position text not null default 'left'
  check (photo_position in ('left','right','top','bottom'));
