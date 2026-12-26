# Product

## Who it is for

Someone who runs one or more OpenClaw gateways and works from an MCP client (Claude Code, Cursor, …). They want to operate the gateway from the conversation instead of switching to the Control panel.

## What it does

It exposes the gateway's management plane (crons, sessions, agents, channels, skills, config, secrets, approvals, nodes, …) as typed MCP tools, over stdio by default or Streamable HTTP. The upstream `openclaw-mcp` package only chats through the gateway; this one operates the gateway itself.

The Control panel remains the place to approve the device pairing and to audit.

## Principles

1. **One typed tool per gateway method.** Names follow `openclaw_<domain>_<method>`; a few shortcuts sit on top (cron templates, session tail).
2. **Never block on a missing wrapper.** `openclaw_introspect` shows what the gateway publishes, `openclaw_call` reaches any method ([ADR-004](adr/004-introspect-and-call-as-the-escape-hatch.md)).
3. **Works without editing files.** Setup and pairing happen in the conversation; environment variables and `.env` remain available and win over the stored config.
4. **No OS keychain.** Secrets live in the environment or in a `0600` file the user can inspect ([ADR-006](adr/006-env-file-secrets-no-keychain.md)).
5. **Several gateways, one server.** Every gateway tool accepts an optional `instance` ([ADR-002](adr/002-toolclient-interface-as-the-integration-boundary.md)).
6. **Destructive tools say so** in their description, so that the client can ask for confirmation.
7. **Can be tried without a gateway** through mock mode (`OPENCLAW_MOCK=1`).
8. **Errors tell the user what to do next**, e.g. which tool to call when nothing is configured. (deduced from the code, to be confirmed)
9. **Tool names, fields and defaults are a public contract.** `tests/tool-schemas.test.ts` compares them with a reference, and changes go in the changelog. (deduced from the code, to be confirmed)

## What it does not do

- It is not the gateway, and does not fix or replace its permissions: scopes are enforced by the gateway.
- It does not ask for confirmation itself; that is the MCP client's job.
- It does not rate-limit calls; the gateway does.
- It does not terminate TLS or manage users in HTTP mode: one shared bearer token, a reverse proxy in front.
- It does not stream session messages back to the client; `openclaw_sessions_tail` polls instead.
- It does not promise stability of the wire protocol, which is reverse-engineered and may change with a gateway update.

See [SECURITY.md](../SECURITY.md) for the security policy and the README for the threat model.
