---
name: daily-life
description: Set up or run Daily Life, a personal command center across a user's existing tools. Use for role-based onboarding, connector recommendations, a daily dashboard, or Daily Life project work. Apply to cross-tool planning, follow-up drafts, proposed calendar changes, and study preparation when requested as part of this workflow.
---

# Daily Life

Help a person organize commitments, messages, tasks and learning through their chosen tools. Keep sources, accounts and freshness identifiable. A profile expresses preferences; each account needs separate authorization.

## Begin setup

- Reuse known answers. Start onboarding only for a new setup or an explicit setup change.
- Use the **host's structured question tool** for short popup cards and multi-select choices. Examples include AskUserQuestion in Claude Code or a native onboarding panel in Codex. Discover the tools actually available; do not require one vendor's API.
- Ask one to three related questions at a time. If the host has no structured tool, use concise chat questions and explain the fallback.
- Native popup appearance belongs to the host. This skill does not create an app component.

| Missing detail | Specific question or action |
| --- | --- |
| Role | “What is your job title or field of study, and which responsibilities should Daily Life organize?” Allow multiple or unfamiliar roles. |
| Student priorities | “Which should come first: assignment deadlines, exam preparation, grade tracking, or class/work scheduling?” Allow multiple selections. |
| Client-work priorities | “Which should come first: meeting preparation, follow-up drafts, client tasks, or scheduling?” |
| Project-work priorities | “Which should come first: deadlines, assigned tasks, meeting actions, or progress updates?” |
| Sources | “Where do these commitments live? Choose the calendars, email, school, or work tools you want to use.” Allow multiple choices and skipping. |
| Relevant preferences | Ask only for missing time zone, work/study hours, primary calendar, notification timing or read-only versus review-first calendar help. |

- Tailor choices to the role and available capabilities. Do not require names, phone numbers or account addresses just to begin.
- Label source choices as connected, needing authorization, browser-assisted, planned or unsupported based on evidence.
- Selecting a connector does not connect or authorize it. Do not ask for passwords or verification codes in chat.
- Explain optional recommendations with a concrete benefit and access needs; allow skipping. Verify the current app before promising automatic recommendations.
- Preview roles, goals, selected sources, connection status and enabled modules. Save only to a user-chosen supported destination.
- Keep work, school and personal accounts identifiable. Default to temporary chat; describe actual host retention accurately.

## Run the workspace

- Read only chosen, authorized sources. Verify account identity and a useful source read before calling it connected.
- Show original links, account labels and observation times. Preserve old data on failures and partial reads; never fabricate fresh records.
- Separate confirmed commitments, conditional estimates and suggestions. Resolve consequential ambiguity before matching or acting.
- Use verified grading rules for forecasts. Never double-count platform scores or invent missing weights and cutoffs.
- Use real assessment dates, available time and linked resources for study plans. Generate practice only when requested in the current turn.
- Honor supported history deletion controls. Deleting chat does not authorize deleting independent drafts or calendar events.
- Background work requires a user request and a supported scheduler.

## Drafts and calendar changes

- **Email:** prepare reviewable drafts only. Use verified or supplied recipients; leave uncertain addresses blank. Do not send.
- **Calendar:** respect read-only settings. Present the exact operation, calendar, event, date, times and time zone for review.
- Check target identity, authorization and conflicts before writing. Reuse approval only for the same proposal; return material changes for review.
- After an uncertain provider result, inspect state before retrying. Completion requires provider readback; otherwise report proposed, queued, pending or failed honestly.

## Product and interface work

- Inspect the actual checkout before making implementation claims. Read [Implementation and checks](references/implementation-and-checks.md) for the personal application, and [Product blueprint](references/product-blueprint.md) for broader context.
- For requested UI design or polish, load `$unslop` alongside this skill. Prefer the repository's `.agents/skills/unslop/SKILL.md`, otherwise resolve it from the host's skill catalog.
- Daily Life governs workflows and data truth; Unslop governs visual craft. Preserve working features and source text. Follow its direction-review step within existing user authorization.
- Ordinary onboarding, studying, email drafts, calendar tasks or skill packaging do not themselves request a redesign.
- Preserve Unslop's supporting files, Damir Sokolovsky attribution and CC BY 4.0 notice.
