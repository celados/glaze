---
name: glaze-build-batch
description: Build a batch of Glaze components of one kind on UI SDK (@ui-sdk/solid) across the four public layers (primitives, stylex, components, motion), locally, then review the batch once. Use when dispatched to build, rebuild or review a batch of Glaze components on the `next` line (task 4 of docs/ui-sdk-migration/next-round.md).
---

# Build a batch of components on UI SDK

You build several components of **one kind**, locally, on a branch from `origin/next`. No pull
request, CI wait or review round per component: the batch is verified once and reviewed once.
**Glaze adopts UI SDK's model.** Never open the deleted Ark/Zag code (git history) to match it:
the only inheritance is the scenario list in `docs/ui-sdk-migration/inheritance.md`.

## Inputs (from the dispatcher)

- The **kind** and its **twin**, the finished component whose files you copy in structure (never
  in anatomy: each component's parts are its own UI SDK page's):

  | Kind                        | Twin           | Twin's files beyond the common set                                  |
  | --------------------------- | -------------- | ------------------------------------------------------------------- |
  | simple control              | Switch         | `src/motion/fluid/switch.ts` (the drag)                             |
  | popup                       | Popover        | `src/styles/popup.stylex.ts` (shared enter/exit and pose)           |
  | composite with indicator    | Tabs           | the indicator composed inside `TabsList`                            |
  | list                        | Select         | `items` at the root                                                 |
  | form control                | Field          | `src/primitives/control-frame.tsx` + `src/stylex/control-frame.ts`  |
  | style-only (no UI SDK part) | `stylex/badge` | `part()` / `bindParts()` from `src/stylex/compose.ts`, no primitive |

- The **components**, each with its UI SDK page `node_modules/@ui-sdk/solid/docs/components/<page>.md`
  (renamed pages: radio-group → `radio`, rating-group → `rating`, segment-group →
  `segmented-control`, pin-input → `otp-input`, tags-input → `token-input`, tree-view → `tree`)
  and its scenario list (`## <name>` in inheritance.md: story names and spec titles).
- A composition (a flow, a screen, several components arranged) is a **pattern** (`patterns/`),
  not a library component: report it, build nothing.

Read the page's "Composition" example, parts, data attributes, CSS variables and "Styling"
section, and the guide for the kind in `node_modules/@ui-sdk/solid/docs/` (`popups.md`,
`lists-and-menus.md`, `forms.md`; `styling-and-animation.md` always). Never `dist/*.js`: the docs
and `.d.ts` are the API. A claim "UI SDK cannot X" quotes the page and heading.

## Files per component

**Primitive** `src/primitives/<name>.ts`: re-exports the UI SDK entry (parts,
`create<Name>Controller`, types) and adds nothing. Most exist; add the missing ones. The only
`src/` files that import `@ui-sdk/*`.

<!-- prettier-ignore -->
```ts
export { createSwitchController, Switch, SwitchThumb } from '@ui-sdk/solid/switch'
export type { SwitchController, SwitchState, … } from '@ui-sdk/solid/switch'
```

**Style functions** `src/stylex/<name>.ts` (`@celados/glaze/stylex/<name>`); raw styles stay in
`src/styles/<name>.stylex.ts`. Export `<name>StyleList(options)` (each part's ordered styles) and
`<name>Style(options)` (one function per part). The header comment draws the structure the
selectors assume (parts, `data-slot`s, `:has()` relations, which state attributes): that comment
is the contract. No JSX, no UI SDK, no motion.

<!-- prettier-ignore -->
```ts
export function switchStyle(options?: SwitchStyleOptions): Record<SwitchPart, SwitchPartStyle> {
	const list = switchStyleList(options)
	const bind = (part: SwitchPart): SwitchPartStyle => (...styles) =>
		toSolid(stylex.props(...list[part], ...styles)) // the app's styles last
	return { row: bind('row'), track: bind('track'), thumb: bind('thumb'), label: bind('label') }
}
```

Always `stylex.props` (style as an object), never `stylex.attrs`; never `class` after a spread.

**Component** `src/components/<name>.tsx`: imports only `../primitives/*`, `../stylex/*`,
`../motion/*`, exported styles/tokens and other components (`lint-component-imports.mjs`). Props
are the primitive part's, verbatim, plus Glaze's data and style props; JSDoc on each own key.

<!-- prettier-ignore -->
```tsx
type SwitchOwn = { label?: string; size?: …; color?: …; highContrast?: boolean; styles?: StyleArg }
export type SwitchProps = Omit<ComponentProps<typeof SdkSwitch>, keyof SwitchOwn | 'children'> & SwitchOwn
export function Switch(props: SwitchProps) {
	const rest = omit(props, ...own, 'class', 'style') // never destructure Solid props
	const sw = () => switchStyle({ size: props.size, color: props.color, bare: !props.label })
	return (
		<SdkSwitch {...rest} {...withStyleX(() => sw().track(props.styles), props)}>
			<SwitchThumb {...sw().thumb()} />
		</SdkSwitch>
	)
}
export { createSwitchController } from '../primitives/switch'
```

- `withStyleX` and `chain` come from `stylex/compose`. A controlled input (`checked`, `value`,
  `open`, `pressed`) goes straight through to the UI SDK root, which takes a pending value in a
  scope of its own (the repack's fix for #523); the component never reads it in its own body.
- Content: a region the app fills takes `children`; a designed row takes data props (`label`,
  `icon`, `description`, `shortcut`) and withholds `children`; never `href`, `as` or a slot.
- `docs/ui-sdk-migration/map/<name>.json` (copy `map/switch.json`): `uiSdk`, `controller`,
  `exports` with `own` and each `withheld` key's reason, the rename maps the codemod reads.
  It makes the component "rebuilt": lint then requires the files below or an
  `exempt: { <kind>: "<reason>" }`.
- `docs/ui-sdk-migration/dom-contract/<name>.json` (copy `dom-contract/switch.json`): the
  attributes styles and tests may select on. A new attribute is public API.

**Motion** `src/motion/fluid/<name>.ts`, only for what CSS cannot do (following a pointer, a
shape shared across siblings). Enter, exit and state changes are CSS on `data-starting-style`,
`data-ending-style` and state attributes; durations from motion tokens. JavaScript never owns
presence. Two shapes, JSDoc naming the `data-slot`s required and attributes written:
`create<Name>(options?)` → handlers to spread (`createSwitchDrag()`); `attach<Name>(el, options?)`
→ cleanup (`attachFluidGroup`). A new module gets an explicit `./motion/<name>` entry in
`package.json` (no wildcard there).

**Stories** `stories/fluid/<name>.stories.tsx` + `<name>-cases.tsx`: one story per state (UI SDK's
documented states and the inheritance scenarios that still apply), registered with
`reviewStory(() => <Case />, { case: '<name>-<state>' })`. A behavior component adds
`<name>-composed.tsx`, story **"Composed from the layers"**: the component built from
`@celados/glaze/primitives|stylex|motion/*` only, beside the pre-bound one
(`stories/fluid/switch-composed.tsx`).

**Tests**:

- `tests/storybook/<name>.spec.ts`: behavior through roles and names; the composed story has the
  same roles, names and states as the pre-bound one (`switch.spec.ts`, "composed from the
  layers"). Every inheritance scenario that applies becomes a test or a story; one that was Ark
  mechanism (part names, providers, presence) is listed as dropped in the record.
- `tests/conformance/<name>.contract.ts` ending in `runContract(<name>Contract)`: keyboard, focus
  and ARIA scenarios with a `source` (APG or UI SDK page), and `checkPattern` stories.
- `tests/ssr/hydration/components/<name>.tsx` + `.spec.ts`; for a controlled root,
  `stories/previews/pending-values/<name>.tsx` + `tests/storybook/pending-values/<name>.spec.ts`
  (copy Switch's), run on the production build (`GLAZE_STORYBOOK_STATIC=true`).
- No pixel, size or timing comparison with anything old. A timing test asserts the computed
  duration against the token and both bounds.

**Record** `docs/ui-sdk-migration/components/<name>.md`, short (shape of `components/scroll-area.md`):
the entry, the shape in one code block, scenarios → test or "dropped: mechanism", **Gaps**.

**Catalog**: a purpose line per new module in `scripts/discovery-groups.json`
(`"<name>"`, `"stylex/<name>"`, `"motion/<name>"`), then `bun run skill:generate`. A consumer
fixture in `scripts/verify-consumers.mjs` only when the batch adds a new export shape.

## Rules

- **Never spread `stylex.props()` on a Solid element**: it returns `className`, which Solid writes as
  a plain attribute. Spread `toSolid(stylex.props(...))` or a style function
  (`scripts/lint-raw-stylex-props.mjs`).
- **Defects are triaged, not chased** (`docs/ui-sdk-migration/backlog.md`). Blocking (the
  component cannot be used as documented): reproduce on raw `@ui-sdk/solid/*`, write
  `docs/ui-sdk-migration/upstream/<slug>.issue.md`, search for a duplicate
  (`gh issue list -R vercel-labs/ui --search …`), then `gh issue create -R vercel-labs/ui` without
  asking; name no project or person; add the link to the draft and a backlog row. Glaze takes
  the smallest workaround naming the issue, with a spec. Minor (server
  HTML, a first frame, a checker false positive, types): one backlog line, a `known` entry if a
  contract needs it, move on. Perfection is not the goal.
- **Async state follows the rules of spike S2**
  (`docs/ui-sdk-migration/spikes/S2-solid-async.md`). Rule 2 has changed: `oncePending` is gone,
  a UI SDK root takes a pending controlled input itself. Rule 4: busy is `aria-busy="true"` /
  `"false"` as strings (a boolean through a primitive renders `aria-busy=""`).
- A button-based part (trigger, item that leans on `<button>`) is offered only `<button>` or
  `<a href>` hosts through `render`.
- Never style a property or variable a part's Styling section lists as its own (positions,
  `--anchor-width`, `--transform-origin`, …).
- Solid props are never destructured: `omit`, `merge`, `props.x ?? default`.
- Types and behavior agree: a prop typed as the primitive's (`render`, children-as-function, data
  items' fields like `href`) behaves as the primitive's; never narrow behavior behind a verbatim
  type or a type assertion. Native `class`/`style`/`id`/handlers all land on the same host element.
- Edit nothing shared: gates and their self-tests (`scripts/*` except the catalog and consumer
  data), the conformance runner, test helpers, other components' tests. Write the need in Gaps.

**Signs you are drifting into parity — stop and cut back:** a record section "as before" or
"against the old build"; a spec several times longer than the component; the diff reaching into
components outside the batch; a fix round whose findings are differences, not defects.

## Commands (all exit 0, in the foreground)

```sh
bun run migration:regen           # after any map/ or dom-contract/ change
bunx vp run typecheck             # includes the SDK props gate
bunx vp run lint
bunx vp run test:stylex-vars
bun run skill:generate && bunx vp run skill:check
bun run build
bun run test                      # iterate with: bunx playwright test tests/storybook/<name>.spec.ts tests/conformance/<name>.contract.ts
bunx vp run test:ssr
bun run test:ssr:hydration
bun run verify:consumers
```

Leak checks run on the production build (`GLAZE_STORYBOOK_STATIC=true` after `bun run build`).
Temporary files go in `.scratch/`; never bare `git stash`.

## Review (once per batch)

The reviewer runs `bun run review:plan` and reads each route's `read` list before the diff. One
representative of the kind is reviewed in depth; the others only for where they deviate from it.
A finding is a proven defect or a broken rule (`file:line`, the rule's file and heading, or a
failing command): a wrong role, a lost name or announcement, a leaked listener, an unreadable
state, a missing story for a state, private glue in a component. "It differs from the Ark/Zag
build" is never a finding. The implementer fixes all findings in **one** round and reruns the
affected commands.

## Report

Per component: files, scenarios covered / dropped (why), exemptions, backlog lines and issues
filed. Then the command table with exit codes, and the batch's Gaps.
