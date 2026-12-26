---
name: verify
description: Build the MCP server and drive it for real over stdio and HTTP, isolated from any OpenClaw gateway. Use before delivering a behaviour change (src/, dependencies, build). Not for docs-only or tests-only changes.
user-invocable: true
---

Never reach a real gateway or read a real config. Every server run needs all three: `env -i`, a temporary `HOME`, an empty working directory (`./.env` is loaded from there). `HOME` does not isolate the macOS keychain: never pass `--migrate-from-keychain`, the only code path that reads it.

**`npm run verify:live` is not part of this skill**: with no `OPENCLAW_GATEWAY_URL` it targets the default instance of the user's own `store.json`. Run it only when the user explicitly asks.

Run from the repo root, as one block (`npm ci` first if `node_modules` is missing):

```bash
(
npm run typecheck && npm run build || exit 1
grep -l child_process dist/*.js
R=$PWD; T=$(mktemp -d) || exit 1; P=; trap '[ -n "$P" ] && kill $P 2>/dev/null; echo "temp dir: $T"' EXIT
mkdir "$T/home" "$T/cwd"
OC=(env -i PATH="$PATH" HOME="$T/home")
"${OC[@]}" npm test || exit 1
cd "$T/cwd" || exit 1
INIT='{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"verify","version":"0"}}}'
call() { printf '{"jsonrpc":"2.0","id":%s,"method":"tools/call","params":{"name":"%s","arguments":%s}}\n' "$1" "$2" "$3"; }
echo "== stdio, no config"
{ echo "$INIT"; echo '{"jsonrpc":"2.0","method":"notifications/initialized"}'; echo 'not json'
  echo '{"jsonrpc":"2.0","id":2,"method":"tools/list"}'
  call 3 openclaw_setup_list '{}'; call 4 openclaw_cron_list '{}'
  call 5 openclaw_config_set '{}'; call 6 no_such_tool '{}'
} | "${OC[@]}" node "$R/dist/index.js" | jq -sc 'sort_by(.id)[] | if .id==2 then {id,tools:(.result.tools|length)} else . end'
echo "== stdio, mock gateway"
{ echo "$INIT"; call 2 openclaw_cron_list '{}'; } | "${OC[@]}" OPENCLAW_MOCK=1 node "$R/dist/index.js" | jq -c 'select(.id==2)'
echo "== HTTP"
"${OC[@]}" node "$R/dist/index.js" --http --http-host=192.0.2.1 --http-port=4315; echo "public bind without bearer: exit $?"
"${OC[@]}" OPENCLAW_HTTP_BEARER=verify-only node "$R/dist/index.js" --http --http-port=4315 2>"$T/log" & P=$!
for i in $(seq 50); do grep -q 'listening on' "$T/log" && break; sleep 0.1; done
grep 'listening on' "$T/log" && kill -0 $P || { cat "$T/log"; exit 1; }
post() { curl -s -m 10 http://127.0.0.1:4315/mcp -H 'content-type: application/json' -H 'accept: application/json, text/event-stream' "$@"; }
post -o /dev/null -w 'no bearer: %{http_code}\n' -d "$INIT"
S=$(post -D - -o /dev/null -H 'authorization: Bearer verify-only' -d "$INIT" | tr -d '\r' | awk 'tolower($1)=="mcp-session-id:"{print $2}')
post -H 'authorization: Bearer verify-only' -H "mcp-session-id: $S" -d "$(call 2 openclaw_cron_list '{}')"
)
```

Expected: `child_process` only in `keychain-migrate-*.js`; the tool count announced in `package.json`; `openclaw_setup_list` with no `instances` and `envOverridesPresent: false` (otherwise isolation is broken: stop); "not configured" for `openclaw_cron_list`; "invalid arguments" and "unknown tool" errors; malformed JSON ignored without a crash; one sample job in mock mode; exit 1, then 401, then "not configured" over HTTP. 192.0.2.1 is an address no machine owns: the "refusing to listen" line must appear, a bind error means the guard is broken. If port 4315 is taken, report it, never kill its owner. Then delete the printed temp dir, by its literal path.

Also call the tool you changed the same way: in mock mode, with missing arguments, wrong types, and an unknown `instance` (without mock). Handshake or retry changes: extend the tests using `tests/helpers/fake-gateway.ts`. Neither the mock nor the fake gateway rejects a wrong payload: a green run proves the wrapper, not that a real gateway accepts the call.

Say what was run and what it showed. If it does not start, give the error.
