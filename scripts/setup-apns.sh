#!/bin/zsh
set -e
cd "$(dirname "$0")/.."
if [ $# -ne 4 ]; then
  echo "Uso: scripts/setup-apns.sh RUTA_CLAVE_P8 ID_DE_CLAVE ID_DE_EQUIPO IDENTIFICADOR_APP"
  exit 1
fi
[ -f "$1" ] || { echo "No existe el archivo $1"; exit 1; }
npx wrangler secret put APNS_KEY --env production < "$1" >/dev/null
printf '%s' "$2" | npx wrangler secret put APNS_KEY_ID --env production >/dev/null
printf '%s' "$3" | npx wrangler secret put APNS_TEAM_ID --env production >/dev/null
printf '%s' "$4" | npx wrangler secret put APNS_TOPIC --env production >/dev/null
echo "Secretos de APNs guardados en el Worker. La clave .p8 no se copia a ningún sitio: guárdala tú a salvo, Apple no deja descargarla otra vez."
