---
type: Index
title: Glaze documentation
description: Conventions, conclusions already paid for, and history.
---

Start from [AGENTS.md](../AGENTS.md). Installation and public exports are in the
[repository README](../README.md).

## Start here

- [Next round](ui-sdk-migration/next-round.md): what is settled, the tasks (all done, the round
  closed 2026-11-15), what is still to verify.
- [Upstream sync](ui-sdk-migration/upgrade.md): UI SDK, Solid and FF through a release, starting
  from the open `upstream-sync` guide issues.
- [Architecture](architecture.md): the four public layers over UI SDK and StyleX, library and
  patterns.
- [Theming](theming.md): tokens, stock themes, app tokens, space, type, scaling, per-component
  color.
- [Downstream migration](ui-sdk-migration/downstream-migration.md): how an app moves to the
  new surface (a codemod, the type checker, then the listed manual items), and the
  [renames](ui-sdk-migration/downstream-renames.md) table the codemod reads.

## Conventions (rules in force)

- [Review router](review-router.md): what a change's author and reviewer must read
  (`bun run review:plan`).
- [Primitives](primitives.md): the unstyled layer over UI SDK.
- [Conventions](ui-sdk-migration/conventions.md): building a styled component on a primitive.
- [Batch skill](../.agents/skills/glaze-build-batch/SKILL.md): task 4's procedure, building and
  reviewing a batch of components of one kind.
- [DOM contract](ui-sdk-migration/dom-contract.md): the attributes styles and tests may select on.
- [Contributing](contributing.md): verification requirements; [policy](../CONTRIBUTING.md) for people outside.
- [Site](site.md): the documentation site at ui.celados.com (`site/`), its content model and checks;
  [writing site pages](site-pages.md).
- [Storybook](storybook.md): stories, tests, the browser.
- [Provenance](provenance.md), [publishing](publishing.md).
- [DataTable pattern](patterns/data-table.md): how the copy-in DataTable was built, its data
  layer's choices and history; the pattern's own README is the consumer's page.
- [Glaze skill](../skills/glaze/SKILL.md): what consuming apps read (components, UI SDK capability map, Flutter).

## Conclusions (do not rediscover)

- [Why UI SDK](studies/ui-sdk/): the measured comparison with Zag and the capability map.
- [Decisions](ui-sdk-migration/decisions.md): settled questions and accepted deviations.
- [Pitfalls](ui-sdk-migration/pitfalls.md): styling, props and test traps.
- [Spike S1, presence](ui-sdk-migration/spikes/S1-presence.md): popup enter and exit are CSS.
- [Spike S2, Solid async](ui-sdk-migration/spikes/S2-solid-async.md): Solid 2 async state with UI
  SDK blocks, the rules.
- [UI SDK defect backlog](ui-sdk-migration/backlog.md): which defects block (patched) and which
  are only written down.
- [Upstream drafts](ui-sdk-migration/upstream/): every UI SDK defect found, with its reproduction.
- [Component records](ui-sdk-migration/components/): what each rebuilt component taught. The
  kinds: Switch (simple control), Popover (popup), Tabs (composite with indicator), Select
  (list), Field (form control).

## History (evidence, not work orders)

- [Migration plan](ui-sdk-migration/plan.md): the principle stands, the procedure is retired.
- [Utilisation layer](ui-sdk-migration/utilisation-layer.md): task 3's plan, carried out; it
  names the paths that existed before it (`src/components/internal/`, the bindings manifest).
- Ark/Zag era: its docs were deleted with the remains; what
  the deleted components covered is kept as scenario names in
  [inheritance](ui-sdk-migration/inheritance.md).
- Design sources: [Fluid Functionalism port](fluid-port.md) and [sync](fluid-sync.md),
  [beUI sync](beui-sync.md), [native visual alignment](native-visual-alignment.md),
  [visual effects](visual-effects.md).
