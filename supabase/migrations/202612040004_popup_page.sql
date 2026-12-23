alter table public.news add column popup_page text not null default '/'
  check (popup_page in ('/', '/catalogo', '/novedades', '/portfolio', '/nosotros', '/contacto'));
create unique index news_one_published_popup_per_page on public.news (popup_page)
  where homepage_popup and status = 'published';
drop index public.news_one_published_popup;
