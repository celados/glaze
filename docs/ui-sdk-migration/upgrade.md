---
type: Playbook
title: Upstream sync (UI SDK, Solid, Fluid Functionalism) through a release
status: active
description: >
  How Glaze takes its three upstreams, UI SDK, Solid and Fluid Functionalism. Section 0 checks what
  moved and writes an update guide issue; sections 1–8 carry the open guides through to a Glaze release and a parked
  downstream issue, when the owner decides to update.
when: When the owner decides to update (start from the open guide issues), or to write a guide by hand.
---

# Upstream sync

One run normally takes every upstream that moved, on one integration branch, to one release.
For a targeted sync, apply the dependency and upstream issue steps for the selected upstream
and run the same release gates. Keep upstream syncs separate from component changes.
Styled components import UI SDK parts directly, and FF is a design baseline ported by hand
([fluid-sync](../fluid-sync.md)).

Glaze uses official `@ui-sdk/core` and `@ui-sdk/solid` releases with exact pins in
`peerDependencies` and matching exact pins in `devDependencies`. Move both pins together through
this runbook and publish a Glaze release after qualification. Keep the peers exact so a new UI SDK
release reaches consumers only when they opt into a Glaze release that verifies it.

## 0. What moved, and the guide issue

Checking is cheap and updating is not, so they are separate. The check runs every week and does nothing when nothing worth taking moved; when something did, it writes a
**guide issue** in `celados/glaze`: title `Upstream sync: <yyyy-mm-dd> — <what moved>`, label
`upstream-sync`. Guides accumulate until the owner decides to update; the update (sections 1–8)
starts from every open guide, oldest first, and closes them when the release is out.

| Upstream            | Pinned in                                                                                                  | Newest                                                                           | Changelog                                                                                            |
| ------------------- | ---------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| UI SDK              | `package.json` exact peer and development pins                                                             | `npm view @ui-sdk/core dist-tags` (take the higher of `latest` and `beta`)       | `gh release view @ui-sdk/core@<v> -R vercel-labs/ui` and `@ui-sdk/solid@<v>`, every version in range |
| Solid               | `package.json` (`solid-js`, `@solidjs/web`, `diagnostics`, `overrides`), `verification/start/package.json` | `npm view <pkg> dist-tags` for each, `latest`                                    | `gh release view <pkg>@<v> -R solidjs/solid`                                                         |
| Fluid Functionalism | `verification/fluid/upstream.json`                                                                         | `gh api repos/mickadesign/fluid-functionalism/compare/<pin>...HEAD -q .ahead_by` | the compare's commit subjects                                                                        |

A guide covers what moved since the previous check (the task's cursor), not since the pin, so two
open guides never repeat each other; the update itself still takes everything up to the newest.

**Worth a guide** when at least one change reaches Glaze or its apps:

- a fix or behavior change in a UI SDK component, part or behavior Glaze ships (`src/primitives`
  lists them), a renamed or retyped part, prop, attribute or CSS variable, a new capability that
  unblocks an open issue, or a fix for an issue in the [backlog](backlog.md);
- a Solid fix in the compiler, SSR, hydration, stores or signals as Glaze uses them, or a new major;
- an FF change to a ported component, token, motion value or the craft rules (a new FF
  composition counts as a queue candidate);
- any security fix.

**Not worth one**: only the agent bridge, web components, React, Vue or Svelte bindings, docs,
tests, FF's site and playground, or dependency bumps with no behavior change. Nothing worth it:
no issue; the cursor still moves, and the update still takes those versions.

A guide holds what the update would otherwise have to work out again:

1. **Verdict**: one line, and how soon (a fix apps are hitting now, or batch with the next).
2. **Range**: each upstream from → to, and the previous guide it follows (`#n`).
3. **UI SDK**: the changes that reach Glaze, each with the Glaze file or component it touches and
   what to do (absorb in the seam, follow the new type, nothing); renamed or new parts, props,
   attributes and CSS variables from the docs diff (`git diff --no-index` on the two versions'
   `docs/`, unpacked with `npm pack` under `.scratch/`); behavior changes apps will notice; backlog
   issues closed upstream (to re-check in step 4) and Glaze workarounds that can go.
4. **Solid**: the same, for the packages Glaze pins.
5. **FF**: the triage of section 5, one line per change: absorb (target files, size S/M/L),
   skip (the reason) or defer (to a queue issue, opened then), grouped into the batches section 5
   would run.
6. **Risks**: token changes that move Flutter goldens, CSS that may cross a budget, recorded
   differences in `docs/fluid-port/` the change touches, design calls for the owner.
7. **Downstream**: what apps will need (removable workarounds, visible changes).

Writing a guide changes no code and runs no suite. When the update starts, read the open guides
first; re-derive only what moved after the newest one.

Work in one integration worktree, `.agents/worktrees/upstream-<yyyymmdd>` on branch
`chore/upstream-<yyyymmdd>` from `origin/main` (`bun run worktree:setup` first).

## 1. Select the UI SDK release

Check that both official UI SDK packages have the candidate version on the registry. Review
its changes and the open guide issues before taking it through the checks below.

## 2. Bump Glaze

- Install both UI SDK packages with `bun add -D --exact @ui-sdk/core@<version> @ui-sdk/solid@<version>`.
  Set both peers to the same exact version in `package.json`, then refresh the lockfile with Bun.
  Update the README and downstream migration pins. Keep the incompatible version in
  `scripts/verify-consumers.mjs` on a published version outside the new peer pins.
- Solid: pin `solid-js`, `@solidjs/web`, and `@solidjs/diagnostics` in devDependencies and
  `@solidjs/signals`, `@solidjs/compiler`, and `@solidjs/babel-plugin` in overrides. Resolve each
  package's published version independently: the compiler and Babel plugin can ship at a
  different patch. Mirror core, web, and the three overrides in
  `verification/start/package.json` and update the README and downstream migration guide.
  Raise the Solid peer floor when consumers need a fix from the new version.
- `bun install`, then one core: `bun pm ls --all | rg -c '@ui-sdk/core@'` is 1.
- Copy the old `node_modules/@ui-sdk/solid/docs` to `.scratch/old/` before installing, then
  `git diff --no-index --stat .scratch/old/solid-docs node_modules/@ui-sdk/solid/docs` and read
  the changed component pages: renamed parts, props, attributes and CSS variables, and new
  behaviors worth knowing in apps (they go in the release entry and the downstream issue).

## 3. Regenerate and gate

```sh
bun scripts/generate-dom-contract.mjs   # rewrites ui-sdk-dom.json from the new docs
bun run migration:regen                 # every generated file (props gates, DOM contract, …)
bunx vp run check                        # typecheck, lint, skill coverage, and the StyleX gate self-tests
```

- A **renamed part or export**: update the direct UI SDK import in the styled component, and
  update `map/<name>.json` if the change reaches Glaze's public surface.
- A **changed prop type**: the props gate names it (`retyped <key>`); follow upstream's type, never
  retype it back.
- A **renamed attribute or variable**: `lint-dom-contract` names each file selecting on the old
  one; `ui-sdk-dom.json` already has the new name. Update `dom-contract/<name>.json` rows that
  observed it.

Commit the bump on the integration branch before starting FF work: the FF batches branch from it.

## 4. Upstream issues

Check each issue's state as [backlog](backlog.md#at-an-upgrade) says; re-run a reproduction only
for a blocking defect or a closed issue. The table says what to remove when one is fixed.

| Draft                                                                        | Local stand-in or record                                                                                             | When fixed upstream                    |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| [registered-popup-properties](upstream/registered-popup-properties.issue.md) | Zag popups hand down `--zag-available-height` / `--zag-available-width`; `tests/storybook/popup-coexistence.spec.ts` | Goes with the last Zag popup anyway    |
| [tabs-indicator-first-move](upstream/tabs-indicator-first-move.issue.md)     | Glaze's indicator does not key on `data-activation-direction="none"` (pitfalls)                                      | Nothing to remove; note it in pitfalls |

Find any marker added since with `rg -n 'UPSTREAM-[A-Z-]+' src stories tests`. A stand-in is
re-checked by removing it and running its named test three times (`--repeat-each 3`); it goes only
if all pass. The conformance known problems (`uiSdk:` in `tests/conformance/*.contract.ts`) are
scoped to one version: when the full run reports "the contract expects the known problem … on
UI SDK <old>", read the found problem; if it is the same rule, move the scope to the new version.

A new UI SDK defect found by the suites, triaged as [backlog](backlog.md) says: blocking → filed
upstream, the smallest Glaze workaround naming the issue, a spec and a Blocking row; minor → one
backlog row and an upstream issue with a minimal reproduction (no internal names or paths), and,
for a dev diagnostic, an entry in `tests/diagnostics/allowlist.ts` with the issue link. At each
upgrade, a Blocking row whose issue the release fixes loses its workaround and its row.

## 5. Fluid Functionalism

Follow [fluid-sync](../fluid-sync.md) "Moving the pin". Snapshot both revisions under
`.scratch/fluid-sync/{old,new}` and diff `registry/`, `app/globals.css`, `motion-guidelines.md`.
Triage by area (popups and menus; fluid hover, lists and tables; controls and tokens; content
components; new compositions), one line per change: absorb, skip with the reason, or defer.

- Absorb FF's visual design, motion values and accessibility lessons; never React or Radix
  mechanism. A change touching a recorded difference in `docs/fluid-port/` is decided on its
  merits and the record updated.
- Skip what UI SDK already provides, site-only changes, and React render mechanics.
- Defer a large new composition (FF's DataTable was one) to an issue,
  as a pattern; never half-port it into a release.
- A design call goes to the owner only when it changes the product's look in a way FF itself did
  not (FF's own changes are the baseline and are taken).

Implement in batches by area, each in its own worktree branched from the integration branch, each
with its specs and stories; merge them into the integration branch, then
`bun run migration:regen`, `bun run skill:generate`, `bun run flutter:tokens`. Record the sync as a
new section in fluid-sync.md, move `verification/fluid/upstream.json`, and the revision in
[provenance](../provenance.md).

Token changes reach Flutter: `bunx vp run lint` fails until `dart run tool/generate_tokens.dart` is run
in `flutter/glaze`. Flutter goldens are host-specific (drawn on the reference Mac, macOS 26; a
macOS 27 host fails 339 of them with no change): run `flutter test --update-goldens` only on the
reference Mac. On any other host, regenerate the tokens, leave the goldens, and list the golden
files the token change moves in the report; Flutter CI skips goldens, so it stays green.

## 6. Run the suites

```sh
bun run storybook:build
GLAZE_STORYBOOK_STATIC=true bunx playwright test tests/conformance tests/storybook/pending-values --output .scratch/bump-conformance
bun run test --output .scratch/bump-e2e  # whole dev-server suite, one worker
bunx vp run test:ssr && bun run test:ssr:hydration --workers 1
GLAZE_SWEEP=full bun run test:diagnostics
bun run verify:consumers && bun run verify:start-consumer
bun run site:build
```

- Run `bun scripts/site-check.ts <preview-url>` against `bun run site:preview` on the built
  Worker and check its logs for `{"solid":"render/` failures, as Release CI does. Runtime-only
  upgrades can change streaming and hydration even when no site source changed.
- Give the local dev-server suite at least three hours. The Solid 2.0.6 sync took 2.2 hours
  with one worker, including 58.5 minutes for the native scrollbar sweep. Keep other
  Storybook-heavy jobs off that machine to avoid `[data-ready]` timeouts. Reproduce and diagnose
  isolated failures before retrying the suite.
- Give concurrent Playwright runs distinct output directories. A second run clears its output
  directory at startup, which breaks traces in the first run if both use `test-results/`.
- A failure is this change's only if it passes on `origin/main`'s code (revert the touched file, or
  run the spec from a clean worktree). Pre-existing ones are reported, not fixed in this run.
- The consumer checks hold the CSS size budgets, which nothing checks before Release. Over a
  budget: first shorten what grew (a long selector repeats in every variant's compiled rules);
  raise a cap only for real CSS, with the reason in a comment, and never the theme-only cap
  (it guards theme leakage).
- Keep `vite-plus` and its matching `vite` alias exact in the root and Start fixture. The
  packed consumers install without a lockfile; a floating CLI can pick up a release that
  requires a different Vite core even while the locked repo build passes. Check the pair
  together whenever either pin moves.

## 7. Release

- Choose the Glaze release version and check the registry dist-tags and `origin/main`'s
  `package.json` right before pushing. Bring `origin/main` into the integration branch and rerun
  typecheck and lint.
- Follow [publishing](../publishing.md#release-entry-points) to push the release commit to `main`
  and push its `v<version>` tag. Release runs full CI on the tagged commit and publishes under
  `latest` for a stable version or `beta` for a prerelease. If Release fails, fix on `main` and
  release under a new version and tag. Check the failed job's logs and step timings before retrying
  on the same run. Runner setup consumes the job timeout too, even when every completed test passed.
- Done when the release workflow is green and `bun info @celados/glaze dist-tags` shows the
  version under its intended dist-tag.
- Dispatch `site.yml` on `main` for an immediate site deploy. Confirm the Site run's live checks
  pass. The Release workflow publishes the package and the Site workflow deploys the site.
- Remove the run's worktrees and branches once `origin/main` contains them.
- Close every guide issue the release took, each with a comment naming the version.

## 8. Record and hand downstream

- [decisions.md](decisions.md): a dated entry under Settled with the versions, what was renamed and
  where it was absorbed, which drafts were fixed (stand-ins removed) and which still reproduce.
- `AGENTS.md` Status line: the UI SDK, Solid and FF versions.
- Downstream: tell the consuming apps the new Glaze version, the workarounds a fixed Glaze issue
  makes removable, behavior changes worth a regression look, and the visible design changes.
