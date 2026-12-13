# Contributing to Mutual

Thank you for helping. You can write issues and pull requests in English or Spanish.

## Before you start

- For anything larger than a small fix, open an issue first so we can agree on the approach.
- Mutual handles personal data. Changes that touch what is stored, who sees whom, retention or third-party requests need extra care: explain the privacy impact in the pull request.

## Set up

Follow "Run it locally" in the [README](README.md). Before you open a pull request, these must pass:

```sh
npm run typecheck
npm test
```

If you change the Worker, also run the smoke test against a clean local database (`./scripts/reset-local.sh`, then `node tests/smoke.mjs` with `npm run dev` running).

## Rules for changes

- **Every visible string lives in `packages/i18n`, in Spanish and in English.** No text inside components, and no screen that works in only one language.
- **If a change alters what data is processed, retention, recipients or consent**, update the legal texts in `packages/i18n/legal.ts` and bump `CONSENT_VERSION` in `apps/worker/src/index.ts`, so people are asked again.
- **No analytics, trackers, ads or fingerprinting.** New requests to third parties need a discussion first, because the Content Security Policy is deliberately strict.
- **The user interface must work from 320 px wide**, in portrait and landscape, without horizontal scroll, with touch targets of at least 44 px and visible keyboard focus. Check it before you submit, and mention the sizes you checked.
- **Add tests** for rules and for bug fixes. Pure rules go in `packages/core` and are covered by vitest.
- Keep pull requests small and focused, and describe what you checked and what you did not.

## AI-assisted contributions

They are welcome. You are responsible for what you submit: read it, run it and understand it. Say in the pull request that an assistant was used.

## Licensing

By contributing, you agree that your contribution is licensed under the [GNU AGPL v3 or later](LICENSE), the same as the project. Do not submit code or assets you do not have the right to share.

## Conduct

Everyone taking part must follow the [code of conduct](CODE_OF_CONDUCT.md).
