# Phase 1 results

Recorded December 6, 2026. Tested with Node.js 24 and pnpm 11.25.0 on Windows. These results describe this course slice, not the separately deployed private dashboard.

## What passed

`pnpm check` passed:

- Nine tests passed, zero failed and zero skipped.
- All four fictional profile fixtures passed the real Zod schema.
- Student, account executive, and designer-plus-student profiles produced different expected module sets. The mixed profile had no duplicate modules.
- An unfamiliar role retained a useful default, and an unsupported selected tool was labeled unsupported and disconnected.
- Skipping all connectors worked; explicit module choices overrode role defaults.
- Invalid time zones/hours, duplicate selections, automatic sending, automatic calendar changes and unknown extra profile keys were rejected.
- The negative control passed cleanly first, then planted `FictionalPreviousOwner-42` in a nested setup file. The actual checker CLI exited **1**, and its output did not print the planted value. This is an expected detected failure, not a failed test.
- Case changes, JSON Unicode escapes and URL encoding of the planted value were detected.
- Private calendar feed forms and a fictional credential marker were rejected.
- Missing targets, empty directories and malformed policies could not pass.
- The generated artifact scan checked five files (four JSON configurations plus the HTML preview): **zero findings**.
- A second, independent directory containing only the course source, fixtures and pinned lockfile installed from the package cache with `--frozen-lockfile --ignore-scripts --offline`; the same full check passed there. This confirmed that the tests did not rely on the private prototype's dependencies or data.

The repository includes a GitHub Actions check. Its remote result is separate from the local results above and should be read from the Actions run.

## What failed during development

- The first dependency-install attempt used `npm`, which is not on this machine's tool path. I used the available pinned pnpm instead; the README now names the manager actually tested.
- The first pnpm install hit a Windows filesystem restriction. It succeeded with the required local installation permission. No provider accounts were used.
- A documentation-move helper initially had an incorrectly escaped regular expression. It was corrected before the README was replaced.

## What I learned

- The strongest evidence is an intentionally contaminated artifact plus a process exit code. A checker that only passes clean fixtures does not show that it can detect a problem.
- A role can change module defaults without granting any provider access. Sources selected in a profile should still start disconnected.
- Unsupported tools and unfamiliar roles need a truthful usable state rather than a pretend integration.
- The same-school case exposes a limitation in the original-owner domain guard: legitimate future users at that school need a reviewed policy. Hashes keep identifiers out of generated artifacts but do not make those identifiers secret.

## Limits and next steps

- Configuration separation is implemented in the standalone course loader. The full private prototype still needs migration to consume this configuration end to end.
- The schema permits unfamiliar role/connector strings; availability in the small source catalog is descriptive, not a working adapter.
- The clean checker is an owner-specific regression check, not a full privacy/security audit. It does not certify Git history, all secret formats, live accounts or production isolation. Unreadable targets fail; symlinks and large files are reported instead of silently passed.
- The fictional HTML preview is generated from the validated configurations. No browser screenshot or video has been recorded for this delivery, and no live-provider behavior is claimed.
- Automatic connector recommendations, real account authorization and broader onboarding remain future work.
