#!/bin/bash

# Squirrel Tracks Web Frontend - Ruby HTTP Server Launcher
# Uses WEBrick from the workspace Gemfile to serve static files

PORT=${PORT:-5000}
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "🚀 Starting Squirrel Tracks Web Frontend Server"
echo "📁 Serving: $SCRIPT_DIR"
echo "🌐 URL: http://localhost:$PORT"
echo "✋ Press Ctrl+C to stop"
echo ""

# -W0: the Bundler gem in this image redefines constants that Ruby 4's built-in one already
# defines, which prints a dozen "already initialized constant" warnings on every start.
cd "$SCRIPT_DIR" &&
  RUBYOPT=-W0 BUNDLE_GEMFILE="$SCRIPT_DIR/../Gemfile" bundle exec ruby -run -ehttpd . -p "$PORT"
