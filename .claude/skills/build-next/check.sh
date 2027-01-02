#!/bin/bash
# Runs every check before a commit: style, types, unit tests, the build, then
# browser tests against that build. Port 3000 must be free. Prints only what
# matters, and ends with "ALL PASSED" or "FAILED".
cd "$(dirname "$0")/../../.." || exit 1
source ~/.nvm/nvm.sh && nvm use >/dev/null
out=$(mktemp -d); ok=1
for _ in $(seq 20); do lsof -iTCP:3000 -sTCP:LISTEN >/dev/null || break; sleep .3; done
if lsof -iTCP:3000 -sTCP:LISTEN >/dev/null; then echo "FAILED: port 3000 is in use"; exit 1; fi

npm run lint >"$out/lint" 2>&1 & lint=$!
npm run typecheck >"$out/types" 2>&1 & types=$!
npm test >"$out/unit" 2>&1 & unit=$!
npm run build >"$out/build" 2>&1 & build=$!
for name in lint types unit build; do
  if wait "${!name}"; then echo "$name passed"; else ok=0; echo "$name FAILED"; tail -40 "$out/$name"; fi
done
grep "Tests " "$out/unit"
[ $ok = 1 ] || { echo FAILED; exit 1; }

npm run test:e2e >"$out/e2e" 2>&1 || ok=0
grep -E "✘|^ +[0-9]+ (passed|failed|skipped|flaky)|WebServer" "$out/e2e"
if [ $ok = 1 ]; then echo "ALL PASSED"; else grep -vE "✓" "$out/e2e" | head -90; echo FAILED; exit 1; fi
