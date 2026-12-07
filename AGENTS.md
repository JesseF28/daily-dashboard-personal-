# Daily Life personal development

This is the personal application repository, separate from the school submission at `vanderbilt-ai-studies/daily-life-dashboard`. Preserve the school repo when changing this one. Course notes under `docs/archive/course/` are historical evidence, not limits on this product.

Use `.agents/skills/daily-life/SKILL.md` for workflow and role-specific onboarding. Use the host's available structured question tool, allow multiple connector choices, and reuse known answers. For requested interface design or polish, also load `.agents/skills/unslop/SKILL.md` and follow its direction-review workflow within the user's existing authorization. Keep third-party attribution.

The real app is in `app/`, `lib/`, `db/`, `drizzle/`, `worker/`, and `scripts/`. The reusable profile tools are in `src/` with fictional examples in `fixtures/`. These pieces are not yet fully integrated. Verify actual behavior before claiming a feature or a working provider connection.

Run `pnpm check` for pure tests and fictional-setup checks; run `pnpm build` for application changes. Use disposable storage for integration tests. Never test against the original personal database or publish local imports, credentials, account IDs, feeds, browser state or deployment settings. The application is loopback-only in standalone mode, not a shared public service.
