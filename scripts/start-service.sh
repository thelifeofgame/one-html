#!/usr/bin/env bash
set -euo pipefail
cd /home/ubuntu/one-html/onehtml

export ONEHTML_SERVER_MODE=1
export HOST="127.0.0.1"
export PORT="4391"
export SANDBOX_PORT="4392"
export SITE_ORIGIN="https://onehtmlapp.com"
export SANDBOX_ORIGIN="https://sandbox.onehtmlapp.com"
export TRUST_PROXY="1"

# Restart the process when imported source changes. systemd keeps the parent.
exec /opt/node24/bin/node --watch --experimental-sqlite --no-warnings scripts/dev.mjs
