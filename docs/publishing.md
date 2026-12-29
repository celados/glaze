---
type: Playbook
title: Publishing Glaze and its Storybook
description: Tag-driven package releases, nightly site deploys, the release gates and partial-failure recovery.
---

# Release entry points

A package release is a pushed tag `v<version>`. Nothing runs on an ordinary push to `main`:
the checks that matter for publishing run on the tagged commit, once.

```sh
# On main, with the source to release pushed:
#   set "version" in package.json, then
git commit -am 'release: 1.0.0-beta.26 — <headline>'
git push origin main
git tag v1.0.0-beta.26
git push origin v1.0.0-beta.26
```

[Release](https://github.com/celados/glaze/actions/workflows/release.yml) then:

1. `plan`: the tag must be `v` + `package.json`'s version at that commit, and the commit must
   be on `main` (`node scripts/release.mjs plan`).
2. `ci`: the full [CI](storybook.md#ci) on that commit: lint, typecheck, dead code, server
   render, the Storybook and site builds, site-check, styled hydration, every Solid e2e,
   the diagnostics sweep and both packed consumer checks.
3. `release`: pack one tarball, verify the packed consumers and the Solid start consumer on
   workerd against it, publish those bytes, then check the registry and clean exact-version
   consumers ([gates](#gates-and-artifacts)).

The tag pins the commit, so pushes to `main` while the release runs change nothing. A red run
is fixed on `main` and released under a new version and tag; a flaky one is retried with
"Re-run failed jobs" on the same run. `gh workflow run ci.yml --ref <branch>` runs the same
full CI without releasing (a rehearsal).

The version is `x.y.z` or a prerelease `x.y.z-<ids>` (`scripts/release.mjs`): a prerelease
publishes under the `beta` dist-tag and leaves `latest` alone; only a release moves `latest`.
The workflow does not create GitHub Releases. Release runs on the `celados-linux` pool;
repository variable `RELEASE_RUNNER` can select a replacement runner for the `release` job
during an outage (unset it once the pool recovers).

The site is not part of a release. [Site](https://github.com/celados/glaze/actions/workflows/site.yml)
follows `main` nightly, skipping a night when nothing it renders changed since its last deploy
(`scripts/site-changed.mjs`); `gh workflow run site.yml --ref main` deploys now (the new
version's changelog entry appears either way).

# Release notes

The [changelog](https://ui.celados.com/docs/changelog) is built from git, not written:
every commit on `main` that raised the version is a release, and its notes are the commit subjects since
the previous one that touch what the package ships ([site](site.md#content-one-source-per-fact),
`scripts/changelog.mjs`). So the notes are written where the change is made:

- A `feat:` / `fix:` / `perf:` subject is a line of the release notes: say what changed for an
  app, in plain words (`fix(select): the popup opens under a scrolled page`, not
  `fix: address review findings`). Housekeeping types (`docs`, `chore`, `test`, `ci`,
  `refactor`) and repo scopes (`release`, `ci`, `site`, `stories`, `oracle`) never show.
- A commit that changes several things an app sees (a token's value, a part's radius, a
  default level) says each in a `Release-note:` trailer, written like a subject:
  `Release-note: fix(typography): lineHeight1 is 12px, was 14px`. Each trailer is one more
  line of the notes, grouped by its own type; the commit must touch what the package ships
  for its notes to count, like its subject.
- The release commit's subject carries the headline after the version:
  `release: 1.2.0 — Solid 2.1, Select opens under scrolled pages`. A bare
  `chore(release): 1.2.0` leaves the release without one.
- Nothing to update after a release: the next site build (nightly, or a dispatch) shows it. `bun run build && bun run deploy:site` deploys a local build deliberately.

# Gates and artifacts

The `release` job runs only after the full CI on the tagged commit passed (`needs: ci`).
It then runs the isolated Solid and Solid start (SSR on workerd,
[README](../README.md#solid-start-mode-on-cloudflare-workers)) consumer checks on the packed
tarball; each blocks publication.

One tarball is packed and supplied to `verify:consumers` through `GLAZE_TARBALL`;
the same bytes are published to `https://npm.celados.com`. Registry SHA-512 integrity
and the dist-tag are checked afterward, followed by clean exact-version consumers.

The site deploy builds Storybook and the site, copies Storybook under the site's
`/storybook/` (`bun run site:assemble`), deploys `site/dist/server/wrangler.json` (from
`site/wrangler.jsonc`), then checks the live site: `scripts/verify-storybook-site.mjs` on
`/storybook` and `scripts/site-check.ts` on every page ([site](site.md#checks)).

Release uploads no GitHub artifacts: the published tarball is in the registry (its
SHA-512 checked against the packed one), and package and consumer receipts are in the
Actions logs. The summary identifies the version, commit and result.

# Credentials and account

Repository Actions secrets:

- `NPM_TOKEN`: team registry token for CI.
- `CLOUDFLARE_API_TOKEN`: a token restricted to editing the two Workers `site.yml` deploys,
  `glaze-explorer` (the site Worker, which kept the Explorer's name) and `glaze-site-gateway` (its
  gateway, docs/site.md#edge-cache), and to the routes of `celados.com`. Every deploy re-asserts the
  `ui.celados.com` custom domain. The checked-in `site/wrangler.jsonc` and
  `site/gateway/wrangler.jsonc` select the same Workers and account; do not rename a Worker or change
  the account without changing the token's policy.

The shared npm setup action configures the job’s user-level npm settings from
`NPM_TOKEN`. Packed consumers inherit the configuration in temporary directories.
The site deployment uses the Worker token on its deployment steps.

# Retry and recovery

Releases are not serialized: a concurrency group would cancel a waiting release. Two tags
may publish at once; a dist-tag never moves backward, so an older version that finishes
after a newer one fails instead of repointing `beta` or `latest`. Site deploys serialize in
their own group (`glaze-site-deploy`).

An existing package version is skipped only when its SHA-512 matches the packed artifact.
Different bytes require a new version; neither `latest` nor `beta` moves backward. This also means
manual publication of an old locally published version may fail if packaging differs.
A re-run of a release whose package already published verifies the identical package and
skips it. Do not delete or overwrite a published version.

A live check failure leaves the deployed version in place for diagnosis. List versions
with `bunx wrangler deployments list --config site/wrangler.jsonc`, restore the
previous one with `bunx wrangler rollback <version-id> --config site/wrangler.jsonc`,
then rerun `bun scripts/site-check.ts https://ui.celados.com --storybook`. Package rollback means a new
corrective version; there is no automatic unpublish or automatic rollback.
