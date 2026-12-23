#!/bin/bash
set -e
umask 077
cd ~/apps/andaluciaprops/previa
test "$(pwd -P)" = "$HOME/apps/andaluciaprops/previa"
source ~/nodevenv/apps/andaluciaprops/24/bin/activate
test -f correoap/cpanel/private/contactos.json
test ! -e correoap/contactos.cjs
test ! -e ../inicio-antes-contactos.cjs
cat > correoap/contactos.cjs <<'EOFAP'
__LABEL__
EOFAP
node --check correoap/contactos.cjs
node -e 'if(typeof require("./correoap/contactos.cjs")!=="function")process.exit(1)'
cp -p inicio.cjs ../inicio-antes-contactos.cjs
node <<'NODE'
const fs=require('node:fs'),s=fs.readFileSync('inicio.cjs','utf8');
const anchor='    return revision(req, res, handle);';
if(s.split(anchor).length!==2||!s.includes('timingSafeEqual(auth, expected)')||s.includes('/admin/avisos'))throw Error("inicio inesperado");
fs.writeFileSync('inicio-con-contactos.cjs',s.replace(anchor,'    if (accounts && req.url.split("?")[0] === "/admin/avisos") return require("./correoap/contactos.cjs")(req, res);\n'+anchor),{flag:'wx',mode:0o600});
NODE
node --check inicio-con-contactos.cjs
cmp inicio.cjs ../inicio-antes-contactos.cjs
mv inicio-con-contactos.cjs inicio.cjs
touch ../tmp/restart.txt
echo CONTACTOS_OK
