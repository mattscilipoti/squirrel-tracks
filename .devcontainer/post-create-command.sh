#!/bin/bash
set -eo pipefail

echo "🚀 Setting up Squirrel Tracks dev environment..."
echo ""

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Resolve the project root from this script's location.
WORKSPACE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$WORKSPACE_DIR"

echo -e "${BLUE}🤖 Installing Claude Code...${NC}"
# Claude config lives on a persistent volume (see devcontainer.json mounts);
# a fresh volume is created root-owned, so hand it to the dev user.
sudo chown -R "$(id -u):$(id -g)" "$HOME/.claude"
# Optional tool: warn instead of aborting setup if the install fails.
if [[ -x "$HOME/.local/bin/claude" ]] || curl -fsSL https://claude.ai/install.sh | bash; then
	echo -e "${GREEN}✅ Claude Code ready${NC}"
	echo -e "   Run: ${YELLOW}claude${NC}"
else
	echo -e "${YELLOW}⚠️  Claude Code install failed; rerun: curl -fsSL https://claude.ai/install.sh | bash${NC}"
fi
echo ""

echo -e "${BLUE}📦 Installing workspace gems (root Gemfile)...${NC}"
# Install location comes from BUNDLE_PATH (set in devcontainer.json)
bundle install
echo ""

echo -e "${BLUE}📦 Installing workspace npm tools (ESLint, Prettier)...${NC}"
npm ci --no-fund --no-audit
echo ""

echo -e "${BLUE}🌐 Web frontend ready${NC}"
echo -e "   Run: ${YELLOW}web-frontend/start-server.sh${NC}"
echo ""

echo -e "${GREEN}════════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}✅ Squirrel Tracks Dev Environment Ready!${NC}"
echo -e "${GREEN}════════════════════════════════════════════════════════${NC}"
echo ""
echo "Quick commands:"
echo "  npm start    → Serve the web app (port 5000)"
echo "  npm test     → Run the tests"
echo "  npm run lint → Lint web-frontend/js"
echo ""
echo "Documentation:"
echo "  README-DEV.md   → Development and deployment"
echo "  ARCHITECTURE.md → How the app works"
echo ""
