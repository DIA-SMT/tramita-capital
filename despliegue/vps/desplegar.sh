#!/bin/bash
# Despliegue de Tramita Capital (pasos 4 y 8 de la guía de la VPS). Correr como root.
# Cada versión es un clon nuevo de main; "actual" apunta a la que corre.
set -euo pipefail
REPO=https://github.com/DIA-SMT/tramita-capital.git
cd /srv/tramita
SHA=$(git ls-remote "$REPO" HEAD | cut -c1-7)
VER=versiones/$(date +%Y%m%d-%H%M%S)-$SHA
echo ">> versión $VER"
sudo -u tramita git clone --depth 1 "$REPO" "$VER"
cd "$VER"
sudo -u tramita ln -s ../../compartido/.env .env
sudo -u tramita npm ci --no-audit --no-fund
sudo -u tramita npm run build
cd /srv/tramita
ln -sfn "$PWD/$VER" actual
if sudo -u tramita pm2 describe tramita >/dev/null 2>&1; then
  sudo -u tramita pm2 reload tramita
fi
# Dejar sólo las 3 últimas versiones
ls -t versiones | tail -n +4 | xargs -r -I{} rm -rf versiones/{}
echo ">> listo: $(readlink actual)"
