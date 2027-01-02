#!/usr/bin/env bash

set -Eeuo pipefail

cd "$(dirname "$0")"

GREEN='\033[0;32m'
RED='\033[0;31m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
RESET='\033[0m'

run_check() {
echo ""
echo -e "${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${RESET}"
echo -e "${CYAN} $1${RESET}"
echo -e "${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${RESET}"

shift

if "$@"; then
echo -e "${GREEN}✓ PASSED${RESET}"
else
echo -e "${RED}✗ FAILED${RESET}"
echo -e "${RED}Deployment dibatalkan.${RESET}"
exit 1
fi
}

echo -e "${CYAN}VERCEL PRE-DEPLOYMENT CHECK${RESET}"

if [ ! -d node_modules ]; then
echo -e "${YELLOW}Installing dependencies...${RESET}"
npm install || exit 1
fi

if npm run | grep -qE '^[[:space:]]+typecheck([[:space:]]|$)'; then
run_check "TYPESCRIPT" npm run typecheck
else
run_check "TYPESCRIPT" npx tsc --noEmit
fi

if npm run | grep -qE '^[[:space:]]+lint([[:space:]]|$)'; then
run_check "ESLINT" npm run lint
elif [ -f eslint.config.js ] || [ -f eslint.config.mjs ] || [ -f eslint.config.cjs ] || [ -f .eslintrc.json ] || [ -f .eslintrc.js ]; then
run_check "ESLINT" npx eslint .
else
echo -e "${YELLOW}ESLint configuration not found. Skipping.${RESET}"
fi

run_check "PRODUCTION BUILD" npm run build

echo ""
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${RESET}"
echo -e "${GREEN} ALL CHECKS PASSED${RESET}"
echo -e "${GREEN} PROJECT IS READY FOR DEPLOYMENT${RESET}"
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${RESET}"