#!/bin/bash

# Squirrel Tracks development environment check.
# Run this after setup to verify the tools the app needs are installed.

echo "🔍 Squirrel Tracks - Environment Verification"
echo "=============================================="
echo ""

status=0
check() { # name, command, fix
  if command -v "$2" &>/dev/null; then
    echo "  ✓ $1: $("$2" --version 2>&1 | head -1)"
  else
    echo "  ✗ $1 not found. $3"
    status=1
  fi
}

check "Node.js (tests, lint)" node "Install Node 20 or newer."
check "npm" npm "Comes with Node.js."
check "Ruby (static server for npm start)" ruby "Install Ruby, or serve web-frontend/ with any static server."
check "Bundler" bundle "gem install bundler"

echo ""
if [ -d web-frontend ] && [ -d node_modules ]; then
  echo "  ✓ web-frontend/ and node_modules/ present"
else
  echo "  ✗ run 'npm ci' from the repository root"
  status=1
fi

echo ""
echo "=============================================="
if [ "$status" -eq 0 ]; then echo "✅ Environment check complete!"; else echo "⚠ Some checks failed."; fi
echo ""
echo "Next steps:"
echo "  npm start    # http://localhost:5000"
echo "  npm test"
echo ""
echo "See README-DEV.md for details."
exit "$status"
