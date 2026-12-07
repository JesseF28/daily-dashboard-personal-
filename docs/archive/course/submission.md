# Daily Life

## AI 1010 final project proposal

Daily Life helps people organize their responsibilities through the tools they already use. My private student prototype combines a calendar, school records, email previews, study preparation and an assistant. My course project is to make the setup reusable for other people.

**Consult completed.** My instructor responded positively to the idea of letting others use Daily Life. This repository focuses on a checkable Phase 1 slice: configuration separation, validated fictional profiles, different role-based starting configurations, and a test that proves the clean-setup check can detect a planted leftover identifier. Connector recommendations remain future work.

**The full personal dashboard, connected accounts and database remain private and are not included here.** The source in this repo is the runnable generalization slice; completing it does not mean the private prototype has been fully migrated.

### What I am testing

Can a new person receive a useful starting configuration without inheriting my identity, course IDs, calendar IDs or feed URLs? Can the same schema handle a student, an account executive, a designer who is also a student, and a person whose main tool is unsupported?

The baseline is the original single-user configuration. The comparison is four fictional profiles that load through one schema and one configuration loader. No real accounts are needed. The decisive negative control plants a fictional previous-owner identifier in a clean setup and requires the checker to fail with exit code 1.

### Current status

| Built | Built for my setup only | Proposed | Not planned in this course delivery |
| --- | --- | --- | --- |
| Zod schema, config loader, four fixtures, role-based module defaults, clean-setup checker, planted-leftover test, fictional preview | Original dashboard, school/email imports, grade scenarios, calendar queue | Connector recommendations, real multi-user provisioning, complete migration of the private prototype | Billing, commercial packaging, automatic email sending |

## Run and check

Requires Node.js 22.13+ and pnpm 11.25.0. From a fresh checkout:

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm check
```

The check runs the tests, generates four fresh configurations in `generated/`, then scans that entire directory. It does not connect to providers, send email or write calendars. To run the pieces separately:

```sh
node --test
node scripts/generate-setups.mjs
node scripts/check-clean-setup.mjs generated
```

Exit codes: `0` = clean, `1` = findings, `2` = the check could not complete. An empty target cannot pass. Findings show rule names and relative file paths, never the matched identifier.

## Checkable evidence

| Source | Purpose |
| --- | --- |
| [Profile schema](../../../src/profile-schema.mjs) | Real strict Zod schema; validates time zone, hours, settings and unique selections |
| [Config loader](../../../src/config-loader.mjs) | Loads profiles; chooses role defaults; retains explicit choices and unsupported sources |
| [Fictional profiles](../../../fixtures/profiles/) | Student, account executive, designer plus student, unsupported tool |
| [Setup generator](../../../scripts/generate-setups.mjs) | Reproducible profile-to-configuration demonstration |
| [Clean-setup checker](../../../scripts/check-clean-setup.mjs) | Scans nested files and filenames; detects owner fingerprints, feed URLs and credential markers |
| [Identifier policy](../../../config/clean-setup-policy.json) | Fingerprints for original-owner names/accounts, school domain, course IDs and calendar ID |
| [Tests](../../../tests/phase-one.test.mjs) | Positive cases and intentionally contaminated negative controls |

Fingerprint rules avoid copying the original identifiers into the reusable setup. They are a regression guard, not encryption or a complete security audit. The school-domain rule intentionally rejects that original domain; another deployment at the same school must review that policy. The scanner checks generated setup artifacts, not all repository prose or Git history. Read errors fail the CLI; symlinks and files over 2 MiB are reported as unscanned rather than silently skipped. Unknown identifiers and other credential formats may still escape it.

## Fictional demonstration

Run `pnpm setup:fixtures`, then open `generated/demo.html`. It displays configuration-derived modules for the four fictional profiles, with no real events or accounts. It is a preview of starting configurations, not a connected production dashboard. The same output is available as JSON for review.

| Fixture | Starting modules | Selected source behavior |
| --- | --- | --- |
| Student | Today, Calendar, Learning, Grades | Authorization needed; no connected account |
| Account executive | Today, Calendar, Follow-ups | Authorization needed; no connected account |
| Designer plus student | Today, Calendar, Projects, Learning, Grades | Combines both roles without duplicate modules |
| Unsupported tool | Today, Calendar | Keeps the choice and labels it unsupported |

## Results

See [tested results and limitations](results.md) for the command outcomes, the planted failure and the remaining work. Connector recommendations and full prototype migration are outside this delivered slice.

## Skills and design reference

- [Daily Life skill](../../../.agents/skills/daily-life/SKILL.md): role-specific onboarding using the host's structured question tool, with a concise chat fallback.
- [Unslop](../../../.agents/skills/unslop/SKILL.md): companion for requested UI design and polish, including its references and author attribution.
- [Product blueprint](product-blueprint.md): broader product design, separate from this course evidence.
- [Agent instructions](../../../AGENTS.md): repository workflow and scope.

Original Daily Life materials are **all rights reserved, private educational work**; see [LICENSE](../../../LICENSE). Unslop retains its CC BY 4.0 license; see [third-party notices](../../../THIRD_PARTY_NOTICES.md).
