# Implementation and checks

This personal repository contains the real application under app/, lib/, db/, drizzle/, worker/ and scripts/. Start it with pnpm local (Node 24+). It uses loopback-only local storage and starts with empty account/course configuration. Independent provider authorization remains unfinished.

Reusable setup code lives in src/profile-schema.mjs and src/config-loader.mjs. Four fictional profiles are in fixtures/profiles/. Generate them and scan for leftover owner identifiers using pnpm check. The profile layer is not yet wired into every dashboard setting.

Run pnpm check for domain, grade, assistant, local-runtime, study and profile tests. Run pnpm build for the app build. API tests require a running disposable local instance and separate invocation. Never use the original private database as test storage.

The school submission is a separate repository. docs/archive/course/ is historical background, not a limit on personal product development. No live data, credentials or production deployment identity belongs in public commits.
