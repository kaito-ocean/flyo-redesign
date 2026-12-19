#!/bin/bash
# Double-click to run the flyo site locally on a Mac. Needs Node.js 22+ (https://nodejs.org).
cd "$(dirname "$0")" || exit 1
if ! command -v npm >/dev/null 2>&1; then
  echo "Node.js is not installed. Get the LTS version from https://nodejs.org, then double-click this file again."
  read -r -p "Press Enter to close…"
  exit 1
fi
[ -d node_modules ] || npm install
npm start
