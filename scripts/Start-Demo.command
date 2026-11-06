#!/bin/bash
set -eu
cd -- "$(dirname -- "$0")"
if ! command -v node >/dev/null 2>&1; then
  printf '%s\n' 'Node.js is needed to run this private demo.' 'Install Node.js from nodejs.org, then open this file again.' 'No software or settings have been changed.'
  printf '%s' 'Press Return to close this window. '
  read -r response || true
  exit 1
fi
exec node "./play-demo.mjs"
