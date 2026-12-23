alter table public.news add column homepage_popup boolean not null default false;

create unique index news_one_published_popup on public.news (homepage_popup)
where homepage_popup and status = 'published';
