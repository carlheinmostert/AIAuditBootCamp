#!/usr/bin/env bash
# Local server for the AI Audit Boot Camp methodology portal.
#
# Required because Safari's file:// origin blocks fetch() calls to Supabase
# (CORS) and the Data Navigator uses the Supabase JS client to load live data.
#
# Usage:
#   ./serve.sh                  (defaults to port 8000)
#   PORT=8080 ./serve.sh        (override port)
#
# Then open http://localhost:8000 in Safari (or any browser).
# Stop the server with Ctrl-C.

set -euo pipefail

PORT="${PORT:-8000}"
cd "$(dirname "$0")"

echo "Serving methodology-portal at http://localhost:${PORT}"
echo "Stop with Ctrl-C."
exec python3 -m http.server "${PORT}"
