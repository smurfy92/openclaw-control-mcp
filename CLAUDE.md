# openclaw-control-mcp

MCP server (TypeScript, ESM, Node >= 22) that exposes the OpenClaw gateway's management plane as typed tools. Public repository, published on npm and on the MCP Registry.

Read first: [docs/PRODUCT.md](docs/PRODUCT.md) (who, why, limits), [SECURITY.md](SECURITY.md) and the README's "Threat model", [docs/adr/](docs/adr/README.md) (design decisions), [CONTRIBUTING.md](CONTRIBUTING.md) (release procedure).

## Commands

```bash
npm ci
npm run typecheck
npm test
npm run build        # dist/, not committed
```

No linter. Before delivering a behaviour change, run the `verify` skill (`.claude/skills/verify/SKILL.md`).

## Layout

- `src/index.ts`: entry point, transports, client cache per instance, CLI flags
- `src/gateway/`: WebSocket client, device signature, store, `.env` loading, mock gateway
- `src/tools/`: one file per domain, each exporting `build…Tools`
- `tests/`: vitest; `helpers/fake-gateway.ts` is an in-process gateway
- `scripts/`: manual probes and credential helpers

## Pitfalls

- **Everything in `scripts/*.ts` opens the user's real store**, and the probes, `verify:live` included, call the real gateway. Never run them unless explicitly asked.
- The server loads `./.env` and the user's config `.env` at startup. `tests/http-bearer.test.ts` imports the entry point, so `npm test` loads them too. The `verify` skill shows how to isolate a run.
- With stdio, stdout carries the protocol: log to stderr only.
- A new gateway tool must accept `instance` (`withInstance`) and have its method listed in `src/tools/wrappedMethods.ts`. A new `build…Tools` must be registered in both `src/index.ts` and `tests/helpers/all-tools.ts`.
- `tests/tool-schemas.test.ts` freezes the public schemas: a failure there means the tool contract changed.
- The version lives in three places (`package.json`, `server.json` twice). Pushing a `v*.*.*` tag publishes.
- The wire protocol is reverse-engineered: do not guess a payload shape. The mock and the fake gateway accept anything; only a real gateway confirms it, and only when the user explicitly asks. See `docs/troubleshooting/wrapper-schema-mismatch.md`.
- Never log or return a token, key or password; frames are redacted (`src/gateway/client.ts`) before any debug log.
