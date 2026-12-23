alter table public.popups drop constraint popups_popup_page_check;
alter table public.popups add constraint popups_popup_page_check
  check (popup_page in ('*','/','/catalogo','/novedades','/portfolio','/nosotros','/contacto'));
