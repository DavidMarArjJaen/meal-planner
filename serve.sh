#!/usr/bin/env bash
# Compila el frontend y levanta Daviloncho en un único puerto accesible desde la red Wi-Fi.
# Uso:
#   ./serve.sh            (compila frontend + arranca en 0.0.0.0:8000)
#   ./serve.sh --no-build (arranca sin recompilar el frontend)
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PORT="${PORT:-8000}"

cd "$ROOT_DIR"

if [[ "${1:-}" != "--no-build" ]] || [[ ! -f frontend/dist/index.html ]]; then
  echo "Compilando frontend..."
  npm --prefix frontend run build
fi

echo ""
echo "Daviloncho listo:"
echo "  Local:  http://127.0.0.1:${PORT}"

if grep -qi microsoft /proc/version 2>/dev/null; then
  WSL_IP="$(hostname -I | awk '{print $1}')"
  echo "  WSL2:   http://${WSL_IP}:${PORT}"
  echo "  Nota:   En WSL2, abre la IP Wi-Fi de Windows (ej. http://<IP_WINDOWS>:${PORT})"
  echo "          con networkingMode=mirrored o un portproxy al puerto ${PORT}."
else
  LAN_IP="$(hostname -I | awk '{print $1}')"
  [[ -n "$LAN_IP" ]] && echo "  Red:    http://${LAN_IP}:${PORT}"
fi

echo "  Docs:   http://127.0.0.1:${PORT}/docs"
echo ""

exec .venv/bin/uvicorn app.main:app --host 0.0.0.0 --port "$PORT"
