# Documentación técnica consultada

Fuentes primarias consultadas el 26 de noviembre de 2026. El lockfile identifica las versiones resueltas para el proyecto.

| Área | Uso previsto | Documentación |
| --- | --- | --- |
| Aplicación | App Router, renderizado en servidor y tipado estricto | [Next.js](https://nextjs.org/docs/app/getting-started/installation) · [React Server Components](https://react.dev/reference/rsc/server-components) · [TypeScript strict](https://www.typescriptlang.org/tsconfig/strict.html) |
| Datos e identidad | Sesiones SSR, políticas por fila y acceso a objetos de Storage | [Supabase SSR](https://supabase.com/docs/guides/auth/server-side/nextjs) · [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) · [Storage](https://supabase.com/docs/guides/storage/security/access-control) · [Desarrollo local](https://supabase.com/docs/guides/local-development/cli/getting-started) |
| PostgreSQL | Búsqueda indexada y rangos de fechas | [Búsqueda de texto](https://www.postgresql.org/docs/17/textsearch.html) · [Intervalos](https://www.postgresql.org/docs/17/rangetypes.html) |
| Diseño y componentes | CSS, tipografía alojada localmente, componentes administrativos e iconos | [Tailwind CSS](https://tailwindcss.com/docs/installation/framework-guides/nextjs) · [shadcn/ui](https://ui.shadcn.com/docs/installation/manual) · [Lucide React](https://lucide.dev/guide/react) · [Fontsource](https://fontsource.org/docs/getting-started/install) · [GSAP](https://gsap.com/docs/v3/) |
| Formularios y tablas | Validación, formularios y herramientas para tablas de gestión | [Zod](https://zod.dev/) · [React Hook Form](https://react-hook-form.com/get-started) · [TanStack Table v8](https://tanstack.com/table/v8/docs/introduction) |
| Migración | Exportación, fuentes de catálogo, lectura de CSV y HTML, y variantes de imágenes | [CSV de WooCommerce](https://woocommerce.com/document/product-csv-importer-exporter/) · [REST API](https://developer.woocommerce.com/docs/apis/rest-api/) · [Store API](https://developer.woocommerce.com/docs/apis/store-api/resources-endpoints/products/) · [CSV Parse](https://csv.js.org/parse/) · [Cheerio](https://cheerio.js.org/docs/intro/) · [Sharp](https://sharp.pixelplumbing.com/api-resize/) |
| Calidad | Unitarias, PostgreSQL embebido para pruebas compatibles y recorridos de navegador | [Vitest](https://vitest.dev/guide/) · [PGlite](https://pglite.dev/docs/) · [Playwright](https://playwright.dev/docs/intro) |
| Operación | Repositorio, instalación reproducible, correo transaccional y despliegue previsto | [Git](https://git-scm.com/docs/git) · [pnpm](https://pnpm.io/installation) · [Resend](https://resend.com/docs/send-with-nextjs) · [Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs) |
