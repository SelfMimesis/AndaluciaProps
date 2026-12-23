#!/bin/bash
set -euo pipefail
umask 077
cd "$HOME/apps/andaluciaprops/previa"
test "$(pwd -P)" = "$HOME/apps/andaluciaprops/previa"
base=$PWD
set +u
source "$HOME/nodevenv/apps/andaluciaprops/24/bin/activate"
set -u
cd "$base"
trap 'echo "Revisión interrumpida en la línea $LINENO antes de activar cambios."' ERR
test -f .next/BUILD_ID
test -f ../revision-2212/catalogo.json
grep -q 'review-accounts' inicio.cjs
grep -q '/admin/avisos' inicio.cjs
test -d 'src/app/(about)/decorados'
test -d node_modules
test ! -e catalog-i18n
for lang in en fr de it nl pt ru ar zh; do test -s "idiomas/catalog-i18n/$lang.json"; done
work=$(mktemp -d ../prueba-idiomas.XXXXXXXX)
work=$(cd "$work" && pwd -P)
echo "Preparando $work"
cp -a src public data tipos inicio.cjs package*.json next.config.* postcss.config.* tsconfig.json "$work/"
for folder in Utrera-Serif presentacion; do
  if test -d "$folder"; then cp -a "$folder" "$work/"; fi
done
ln -s "$base/node_modules" "$work/node_modules"
cp -a idiomas/src/. "$work/src/"
cp -a idiomas/catalog-i18n "$work/"
cd "$work"
export NEXT_PUBLIC_SITE_URL=https://nueva.andaluciaprops.es NEXT_TELEMETRY_DISABLED=1 ENABLE_INDEXING=false
export UV_THREADPOOL_SIZE=1 RAYON_NUM_THREADS=1
NODE_OPTIONS=--v8-pool-size=1 AP_REVISION_LIVE=1 node --v8-pool-size=1 node_modules/next/dist/bin/next build --webpack
if test -d .next/cache; then mv .next/cache "$base/idiomas/cache-compilacion"; fi
node "$base/idiomas/probar-revision.mjs" --talleres --season --idiomas
node -e 'if (Object.hasOwn(require("./.next/prerender-manifest.json").routes, "/admin")) process.exit(1)'
cd "$base"
cmp inicio.cjs "$work/inicio.cjs"
test ! -e catalog-i18n
mkdir "$work/anterior"
restore() {
  trap - ERR HUP INT TERM
  cd "$base"
  for item in .next src; do
    if test -d "$work/anterior/$item"; then
      if test -d "$item"; then mv "$item" "$work/fallo-$item"; fi
      mv "$work/anterior/$item" "$item"
    fi
  done
  if test ! -d "$work/catalog-i18n" && test -d catalog-i18n; then
    mv catalog-i18n "$work/catalog-i18n"
  fi
  touch ../tmp/restart.txt
  echo "Se ha restaurado la revisión anterior."
  exit 1
}
trap restore ERR HUP INT TERM
mv "$work/catalog-i18n" catalog-i18n
for item in src .next; do
  mv "$item" "$work/anterior/$item"
  mv "$work/$item" "$item"
done
touch ../tmp/restart.txt
node idiomas/verificar-online.mjs
trap - ERR HUP INT TERM
echo "IDIOMAS_ACTIVOS. Copia anterior en $work/anterior"
