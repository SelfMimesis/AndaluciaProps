#!/bin/bash
set -euo pipefail
trap 'echo "Revisión interrumpida en línea $LINENO antes de activar la nueva versión."' ERR
umask 077
cd "$HOME/apps/andaluciaprops/previa"
test "$(pwd -P)" = "$HOME/apps/andaluciaprops/previa"
base=$PWD
set +u
source "$HOME/nodevenv/apps/andaluciaprops/24/bin/activate"
set -u
cd "$base"
test -f .next/BUILD_ID
test -f ../revision-2212/catalogo.json
grep -q 'review-accounts' inicio.cjs
grep -q '/admin/avisos' inicio.cjs
grep -q '/ensayo' inicio.cjs
test -d node_modules
work=$(mktemp -d ../prueba-talleres.XXXXXXXX)
work=$(cd "$work" && pwd -P)
echo "Preparando $work"
cp -a src public data tipos inicio.cjs package*.json next.config.* postcss.config.* tsconfig.json "$work/"
for folder in Utrera-Serif presentacion; do
  if test -d "$folder"; then cp -a "$folder" "$work/"; fi
done
ln -s "$base/node_modules" "$work/node_modules"
cd "$work"
node "$base/actualizacion/talleres.mjs"
export NEXT_PUBLIC_SITE_URL=https://nueva.andaluciaprops.es NEXT_TELEMETRY_DISABLED=1 ENABLE_INDEXING=false
export UV_THREADPOOL_SIZE=1 RAYON_NUM_THREADS=1
NODE_OPTIONS=--v8-pool-size=1 AP_REVISION_LIVE=1 node --v8-pool-size=1 node_modules/next/dist/bin/next build --webpack
if test -d .next/cache; then mv .next/cache cache-compilacion; fi
node "$base/actualizacion/probar-revision.mjs" --talleres --season
node -e 'if (Object.hasOwn(require("./.next/prerender-manifest.json").routes, "/admin")) process.exit(1)'
cd "$base"
cmp inicio.cjs "$work/inicio.cjs"
mkdir "$work/anterior"
restore() {
  for item in .next public src; do
    if test -d "$work/anterior/$item"; then
      if test -d "$item"; then mv "$item" "$work/fallo-$item"; fi
      mv "$work/anterior/$item" "$item"
    fi
  done
  touch ../tmp/restart.txt
}
trap restore ERR
for item in src public .next; do
  mv "$item" "$work/anterior/$item"
  mv "$work/$item" "$item"
done
touch ../tmp/restart.txt
trap - ERR
echo "REVISION_ACTUALIZADA. Copia anterior en $work/anterior"
node actualizacion/verificar-online.mjs
