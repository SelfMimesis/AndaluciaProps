-- Historical rows use the first extraction algorithm. Newly generated palettes
-- already exclude the studio background.
alter table public.photo_palettes add column extraction_version smallint not null default 1;
alter table public.photo_palettes alter column extraction_version set default 2;
