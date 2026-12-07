# Daily Life

A personal dashboard for calendars, tasks, email drafts, school records and study preparation, with an assistant organized by topic.

This is the personal development repository. The separate [school submission](https://github.com/vanderbilt-ai-studies/daily-life-dashboard) remains intact. Product decisions here are driven by making Daily Life useful for its owner and eventually for friends, rather than by the scope of a class assignment.

## Start the app

Requires Node.js 24+ and pnpm 11.25.0.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm local
```

On Windows, you can also double-click **Daily Life.cmd** after installing dependencies. The first launch builds the dashboard, then opens it at `http://127.0.0.1:5173`. Keep the terminal open while using it. The app runs on your computer without a ChatGPT login. Its local gateway accepts loopback traffic only; do not expose it as a public server.

For the assistant, copy `.env.example` to `.env.local` and set your own `OPENAI_API_KEY` there. Calendar views and other local features do not require the assistant key. No key or imported account data is included in this repository.

## What is included

- Real application source: dashboard, calendar, source views, topic-based AI popup, history controls and reviewable email drafts.
- Grade forecasting and study-planning logic, database migrations, local launcher, local storage and tests.
- Offline study tools: `node scripts/daily-life.mjs study`; new practice banks use `--set remix-a` or `--set remix-b`.
- Reusable profile schema, configuration loader, fictional profiles and clean-setup checks.
- Daily Life and Unslop companion skills under `.agents/skills/`.

## Current boundaries

Fresh installs start empty. The original user's records, account identities, calendars, feeds, database, browser sessions, keys and deployment identity are excluded. The example grade policy has no courses: configure verified policies for your own courses before using forecasts.

The local app does not yet independently authorize or refresh calendar/email/learning providers. Connections supplied by the original hosted environment do not transfer through GitHub. Selecting a connector in a profile is not a connection. The source includes import and calendar-action infrastructure, but independent provider authorization and writeback still need implementation. Email remains draft-only, and iPhone message access is not available.

The reusable role configuration currently produces starting configurations and a preview; it is not yet wired into every dashboard setting. Separate customer accounts, billing and shared hosted deployment are longer-term work, not requirements imposed by a school deadline.

## Tests and fictional preview

```sh
pnpm check
pnpm build
```

`pnpm check` runs domain, assistant, grade, local-runtime, study and profile tests, then generates and scans fictional configurations. Open `generated/demo.html` to inspect the role-based preview. The full application build is a separate check. API integration tests require a disposable running local instance; they are not part of the default pure test command.

The clean-setup policy detects accidental reuse of the original owner's known identifiers and common private-feed forms. It is a packaging regression guard, not a restriction on the current owner intentionally using their own accounts or a complete security audit. Other people at the same institution are allowed; no entire school domain is blocked.

## Development direction

1. Wire the reusable profile into the actual dashboard and editable settings.
2. Add independent account connections, freshness and reconnect flows.
3. Make a fresh setup useful with one chosen source, then add optional connector recommendations.
4. Test separate personal installations with fictional data before inviting friends to connect real accounts.

Use [AGENTS.md](AGENTS.md) for agent guidance. The historical course proposal and results are preserved under `docs/archive/course/` as background, not current product limits.

Original Daily Life materials are all rights reserved; see [LICENSE](LICENSE). Public repository access does not itself grant redistribution or commercial-use rights. Friends or customers can receive separate permission from the owner. Third-party components retain their licenses; Unslop is by Damir Sokolovsky under CC BY 4.0, as recorded in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
