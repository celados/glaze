# Pilot D: Select on UI SDK

Pilot of the [migration plan](../plan.md), branch `next-pilot/select` off `next` (`7ce7aa4b`),
`@ui-sdk/core` and `@ui-sdk/solid` `0.1.0-beta.1`, Solid `2.0.0-rc.21`, Chrome for Testing
(`channel: 'chromium'`), 2026-11-13. The old component is `origin/next:src/components/select.tsx`
(Ark/Zag, 880 lines). Conventions followed: [conventions.md](../conventions.md); Settled entries in
[decisions.md](../decisions.md) were not reopened.

## Verdict

- **The Select is rebuilt the UI SDK way.** UI SDK's root, parts, controller, props and callbacks
  are used verbatim (`ComponentProps<typeof Sdk.X<T, Multiple>>`); Glaze adds the trigger column
  (icon, value, chevron, error text), the popup frame from `popup.stylex.ts`, a ScrollArea body and
  the row look in CSS. The rebuild drops 880 lines of machinery for about 400; none of the old
  machinery carries over (list below).
- **`Select<T, Multiple>` is generic end to end.** `multiple` switches the value type
  (`T | null` ↔ `T[]`), `T` is inferred from `items`, object values come through `itemToValue`;
  the generated props gate checks four instantiations and five call sites per side.
- **Items as data is the default.** It is the only shape whose server HTML shows the chosen label;
  measured below.
- **UI SDK findings, none blocking**, all reproduced twice on raw UI SDK (after the review,
  [below](#review-follow-up-pr-355)): one accepted deviation (the Select moves real focus to the
  options where the APG combobox uses `aria-activedescendant`), and four defects drafted under
  `upstream/` (not filed): `checkPattern('listbox')` asks the combobox's popup list for a Tab
  stop; `multiple` with object values infers `T` as `Item | Item[]`; on the server
  `SelectContent` writes a signal and an open list is not claimed at hydration; the listbox has no
  accessible name unless a `SelectLabel` names the trigger (patched locally). A `FieldLabel`
  click opening the list is accepted UI SDK behavior (Settled).

## What was built

| File                                                                                             | What                                                                                                                                                                                                                                                                                                                                                            |
| ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/primitives/select.ts`                                                                       | The seam: UI SDK's Select parts, controller and types                                                                                                                                                                                                                                                                                                           |
| `src/components/select.tsx`                                                                      | `Select`, `SelectTrigger`, `SelectContent`, `SelectItem`, `SelectGroup`, `SelectGroupLabel`, `SelectSeparator`, `createSelectController`                                                                                                                                                                                                                        |
| `src/styles/select.stylex.ts`                                                                    | Trigger, surface, rows, tick; DOM contract selectors only                                                                                                                                                                                                                                                                                                       |
| `stories/fluid/select.stories.tsx`, `select-cases.tsx`, `select-docs.tsx`, `select-composed.tsx` | Every state: single, multiple, controlled, controller, groups, disabled rows, long list, error, icon-only, presentation, placement, in Dialog, in Popover, RTL, form, in a FieldRoot, object values, native attributes, composed rows, and "Composed from the layers" (a Select in a Field from `primitives/*` + `stylex/*` only, through the package subpaths) |
| `tests/storybook/select.spec.ts`                                                                 | Rewritten (38 tests)                                                                                                                                                                                                                                                                                                                                            |
| `tests/conformance/select.contract.ts`                                                           | Two contracts: combobox (trigger) and listbox (list)                                                                                                                                                                                                                                                                                                            |
| `tests/ssr/hydration/*`                                                                          | Server HTML, claiming, native form submission before and after hydration                                                                                                                                                                                                                                                                                        |
| `tests/storybook/pending-values.spec.ts`                                                         | `select` (pending `value`) and `select-open` (pending `open`)                                                                                                                                                                                                                                                                                                   |
| `map/select.json`, `dom-contract/select.json`, `legacy-ledger.txt`                               | Select entry, Select rows, 7 lines removed (301 → 294 files, 115 → 114 importers)                                                                                                                                                                                                                                                                               |

## Requirements from the old Select

Read from `origin/next:src/components/select.tsx`, `src/styles/select.stylex.ts`,
`src/utils/pin-placement.ts`, `src/motion/fluid/menu.ts` (the `attachFluidMenu` layers), the
stories, `tests/storybook/select.spec.ts`, `select-focus.spec.ts`, `verification/fluid/semantics.ts`
and the call sites, for what each mechanism achieved.

| #   | Old mechanism                                                                  | User need                                                                                   | UI SDK answer                                                                                                                                                                                                                                                                                                                                     |
| --- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1  | `createListCollection` built from the mounted `SelectItem`s                    | The trigger shows the chosen label; typeahead and arrows know the rows                      | `items` on the root (`ListData`: items, groups, separators). Composed `SelectItem`s still work and register themselves. **Artifact, dropped**                                                                                                                                                                                                     |
| R2  | `createMachineRoot`, `machineKeys`, `composeProps`                             | Ark root props verbatim, native attributes forwarded, the app's handler first               | UI SDK's props verbatim on each part; UI SDK composes handlers app-first (`preventDefault()` stops it; tested). **Artifact, dropped**                                                                                                                                                                                                             |
| R3  | `present` / `hidden` / exit fallback                                           | The list leaves with its exit motion and is gone from the accessibility tree                | UI SDK presence: `data-starting-style` / `data-ending-style`, then `hidden`. The list stays mounted `hidden` after its first open (from the start with composed rows); tests wait on `hidden`, not on removal. **Artifact, dropped**                                                                                                              |
| R4  | `Positioner`, `positioning={{ placement, gutter, sameWidth }}`, `pinPlacement` | Below the trigger, 6px gap, start-aligned, at least the trigger's width, flips              | Flat content props: `side`, `align` (UI SDK's Select default is `start`), `sideOffset` (Glaze default 6), `alignItemWithTrigger`; width from `--anchor-width`. `pin-placement.ts` deleted (its only user). **Artifact, dropped**                                                                                                                  |
| R5  | 300ms acknowledgement hold before closing on a pick                            | The tick is seen before the list leaves                                                     | **Dropped.** UI SDK closes on a pick at once; there is no close-reason attribute on the content to delay only that exit in CSS. The tick draws during the exit tween. Finding, not a defect (see Gaps)                                                                                                                                            |
| R6  | `markPointerFocus` / `data-pointer-focus`                                      | No focus ring on the trigger after a pointer pick                                           | Met by UI SDK: focus returns without `:focus-visible` after a pointer pick and with it after a keyboard pick (tested both). **Artifact, dropped**                                                                                                                                                                                                 |
| R7  | Array `value` for a single select, `details.value[0]`                          | Read and set the chosen value                                                               | `value: T \| null` single, `T[]` multiple; `onValueChange(value, details)`                                                                                                                                                                                                                                                                        |
| R8  | `onSelect` vs `onValueChange` duality                                          | Know when a row was picked, even the chosen one                                             | `onValueChange` with `details.reason` (`item-press`, …); re-picking the chosen row closes with `onOpenChange(false, { reason: 'item-press' })`. `onSelect` mapped in `map/select.json`                                                                                                                                                            |
| R9  | `--zag-available-height/width` set on the positioner                           | The list's max height follows the space it has, beside UI SDK popups                        | `--available-height/width` on the content itself. Select removed from the Zag shim list in decisions.md; the date-picker time list (still Zag) keeps its own                                                                                                                                                                                      |
| R10 | `attachFluidMenu`: sliding highlight, selection and focus-ring layers          | The pointer and keyboard highlight, the chosen row and a keyboard ring are visible          | The sliding highlight is `attachFluidHover` on the scroll content (`rows: '[role="option"]'`, `follow: 'data-highlighted'`, the `highlight` part); the chosen row and the keyboard ring stay per-row CSS on `data-selected` and `data-modality="keyboard"` (Gaps 6, built 2026-11-15)                                                             |
| R11 | Tick drawn with a JS path animation                                            | The chosen row's tick draws in                                                              | CSS `stroke-dashoffset` transition on `[data-selected]`, the indicator `keepMounted` so the transition has a start state. Met                                                                                                                                                                                                                     |
| R12 | Pointer open on an empty select highlights the first row without a ring        | Arrows start from the top; no ring after a mouse open                                       | Met (UI SDK highlights the first row; the ring is keyboard-only)                                                                                                                                                                                                                                                                                  |
| R13 | `SelectTrigger placeholder`                                                    | Text when nothing is chosen                                                                 | `placeholder` on the root (UI SDK's place); Glaze defaults it to `Select…`                                                                                                                                                                                                                                                                        |
| R14 | `SelectItem` children as label, `index`                                        | Row text; ordering                                                                          | `label` data prop (children withheld, conventions §5); `index` dropped (UI SDK orders by mount or by `items`)                                                                                                                                                                                                                                     |
| R15 | `persistFocus` story and spec                                                  | (Zag focus workaround)                                                                      | **Artifact, dropped**                                                                                                                                                                                                                                                                                                                             |
| R16 | `portal` / `lazyMount` / `unmountOnExit`                                       | Render elsewhere; mount lazily                                                              | `container` on the content; presence is UI SDK's                                                                                                                                                                                                                                                                                                  |
| R17 | Field integration via the Ark Field context                                    | An external label names the trigger, helper text describes it, the field's state reaches it | Glaze's legacy `useFieldContext()` read in `Select`/`SelectTrigger`: `id`, `aria-describedby`, `disabled`, `readOnly`, `required`, `invalid`. No change to `field.tsx` (it already exports the hook). Tested in a `FieldRoot`. **A listed temporary dependency on the old layer** (`LEGACY-FIELD`; conventions §9): it goes when Field is rebuilt |
| R18 | Hidden `<select>` for forms                                                    | Native submission, `name`, `required`, reset, disabled fieldset, `form=`                    | UI SDK's form inputs (`select-form-input` single, `select-value-input` per value for multiple); all six tested in Storybook and from the server HTML before hydration (see "Before hydration" for what that covers)                                                                                                                               |
| R19 | `size`, `variant`, `icon`, `iconOnly`, `error`, `styles`                       | The FF trigger looks and states                                                             | Glaze own props on `SelectTrigger` (and `size` on root/content); `error` renders the danger border, `aria-invalid` and the description                                                                                                                                                                                                            |
| R20 | `SelectLabel` (group heading)                                                  | Group headings                                                                              | `SelectGroupLabel` (children kept: a heading the app fills, like `PopoverTitle`)                                                                                                                                                                                                                                                                  |
| R21 | `closeOnSelect`, `deselectable`, `invalid` root props                          | Keep open on a pick; clear by re-picking; invalid styling                                   | Dropped: multiple keeps the list open by design; clearing is `SelectClear` (headless only) or `onValueChange(null)`; invalid is `aria-invalid` / `error` on the trigger                                                                                                                                                                           |
| R22 | Root marker, `data-placement`, `data-state`, `data-part`                       | Style hooks                                                                                 | `data-slot`, `data-side`, `data-align`, `data-open`, `data-highlighted`, `data-selected`, `data-disabled`, `data-placeholder`, `data-presentation`                                                                                                                                                                                                |

New from UI SDK that the old one did not have: `presentation="sheet"` / `"auto"` (styled: full-width
bottom sheet, 44px rows), `alignItemWithTrigger` (styled; the list scrolls inside the ScrollArea),
`createSelectController` (open, choose, clear from outside; tested), `SelectValueIcon` (the trigger
copies the chosen row's icon, before the list ever opens), top layer.

### Layout-changing props (conventions §6)

| Prop                                          | Answer                                                                              | Test                                                    |
| --------------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------- |
| `presentation` (`popover` / `sheet` / `auto`) | Sheet: full width, bottom radii 0, 44px rows, no floating pose                      | spec: presentation sheet / popover / auto; motion sheet |
| `side`, `align`, `sideOffset`                 | Pose follows `data-side`; `align` is UI SDK's (`start`), `sideOffset` defaults to 6 | spec: surface, placement top, RTL                       |
| `alignItemWithTrigger`                        | Works with the ScrollArea body; the chosen row sits on the trigger                  | spec: alignItemWithTrigger                              |
| `container`                                   | Passed through (Popover's answer)                                                   | —                                                       |
| `keepMounted`                                 | Passed through; the list is kept mounted hidden after the first open anyway         | spec: waits on `hidden`                                 |

## Server HTML: items as data or composed rows

Measured in `tests/ssr/hydration` (hydratable compile, the same select with `defaultValue="banana"`):

| Shape                      | Server HTML of the trigger value | After hydration | Bytes (trigger + form input) |
| -------------------------- | -------------------------------- | --------------- | ---------------------------- |
| `items` on the root        | `Banana`                         | `Banana`        | 1556                         |
| Composed `SelectItem` rows | `banana` (the value key)         | `Banana`        | 1552                         |

The closed list is not in the server HTML in either shape, so the sizes are equal; only the label
differs. Solid cannot read composed rows before they render, so a composed select shows its raw
key until the client runs. **Verdict: `items` on the root is the default** in every story and call
site; composed rows are for rows that carry icons (`SelectItem icon`), alongside `items` so the
label is still known on the server. Both submit natively before hydration.

The first pass converted the call sites' values but left most rows composed without `items` (the
review's F4), so the studio and docs selects rendered keys on the server. Every call site, story
and pattern now passes `items`; the exceptions are deliberate: the `Composed` story and the
hydration app's composed case (both measure this table's second row) and the object-value story,
whose `itemToLabel` labels the server HTML. `tests/ssr/solid.test.tsx` asserts the chosen label in
the server HTML of the studio's `ChoiceRow`.

## Before hydration

From the server HTML alone (`/?hold`, `tests/ssr/hydration/hydration.spec.ts`), with no client
code run: an outside `<label for>` names the trigger; an empty `required` select fails
validation and blocks the submission (`checkValidity()` is false, no `submit` event); a select in
a disabled `<fieldset>` has a disabled trigger and drops out of the form data; reset keeps the
defaults; disabled, read-only, multiple, empty and `form=` selects submit as listed in R18. The
same assertions run again after hydration, where a choice changes the form and reset brings the
default back.

What cannot work before hydration, by nature: opening the list, choosing a value (by pointer,
keyboard or typeahead) and the label click that opens the list. The trigger is a `<button>` and
the list is not in the server HTML; there is no native fallback to choose with. A reset before
hydration therefore only shows that the server's form inputs carry their defaults as attributes
(a property-only value would reset to empty).

## Gaps

Each has the smallest proposed change and the local stand-in this pilot used.

1. **The runner takes one `pattern` per contract**, and a select is two widgets (a combobox
   trigger owning a listbox). Proposed: `pattern` accepts a list of `{ target, pattern }`.
   **Stand-in:** two contracts in `select.contract.ts` (`selectContract`, `selectListContract`).
2. **`popup-frames.ts` `waitGone` and `presence: 'unmounted'` assume the popup unmounts.** UI SDK's
   Select keeps its list mounted `hidden`. Proposed: a `presence: 'hidden'` option.
   **Stand-in:** a local `waitClosed()` in `select.spec.ts`.
3. **The generated props gate cannot check a generic export bare**: `Props<typeof Select>`
   resolves to `never` for a generic component. The first pass skipped the bare gate for a generic
   export, which left its default type parameters unchecked (a default changed to `T = number`
   or `Multiple = true` passed). **Resolved** in the review: the gate reads a generic export, and
   upstream's component, as a call with no inference source instantiates them, and compares the
   bare `*Props` alias with upstream's at those defaults; both mutations are fixtures in
   `scripts/sdk-props-gate.test.mjs` (conventions §2).
4. **`lint-dom-contract` matches attribute names globally**, so adding Select's rows made three
   unrelated files lint-clean and the ledger lint then required removing them
   (`tags-input.stylex.ts`, `headless/e2e/tests/combobox.spec.ts`, `drag-and-drop.spec.ts`).
   Proposed: none needed if this is intended; otherwise scope rows per component.
5. **The ledger does not see indirect legacy coupling**: `select.tsx` reads the Ark-era
   `useFieldContext` through `./field`, yet it leaves the ledger. Proposed: the ledger lint follows
   imports of ledger files one level. **Stand-in:** a `LEGACY-FIELD` comment at the import.
6. **The sliding list highlight is a deferred requirement** (the old `attachFluidMenu` layer). It
   is part of the visual baseline, not optional. Owner: a shared list-highlight module built in
   the Menu phase and used by Select, Menu, Combobox and Listbox
   ([decisions](../decisions.md#deferred-requirements)). CSS anchor positioning first; a small
   JavaScript motion only if CSS cannot do it, with the reason stated at the top of the module.
   What the module needs from the markup, all of which the Select already gives:
   - one highlighted row at a time (`data-highlighted`, UI SDK's), whose box the highlight
     follows;
   - a stable `data-slot` per row (`select-item`) and per list (`select-content`), to name the
     anchor and its scope;
   - the content's modality (`data-modality`), so the ring and the slide can differ for pointer
     and keyboard;
   - the ScrollArea viewport as the scroll container, so rows and highlight share one scroll
     coordinate space.

   And what the module itself owns: that unified coordinate space (the highlight scrolls with the
   rows, clipped by the viewport), the anchor scope (one list's rows only, so nested or sibling
   lists do not capture it), the paint layer (under the row text, over the surface), and reduced
   motion (the highlight jumps, no slide). It attaches through the scroll container's
   pseudo-element or a shared decoration layer inside it, with no change to the row API (rows
   keep their data props; no wrapper, no extra child). **Stand-in until then:** per-row CSS
   states.

7. **No close-reason hook for CSS** (R5). Proposed: ask upstream for `data-close-reason` on the
   content during its exit, or accept the drop. **Stand-in:** none; dropped.
8. **Conventions have no answer for**: a list kept mounted `hidden`; group-label ownership; a
   widget that is two ARIA patterns; bridging the legacy Field. Answers taken here are listed
   next.

## Questions conventions did not answer, and the answer taken

| Question                                                                                                                   | Answer taken                                                                                                          |
| -------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Trigger content: children or data?                                                                                         | Data (`icon`, `iconOnly`, `error`); children withheld. Glaze designs the trigger column                               |
| `SelectValue`, `SelectValueIcon` exposed?                                                                                  | No: rendered inside `SelectTrigger`                                                                                   |
| Group label ownership                                                                                                      | `children` kept: a heading the app fills, like `PopoverTitle`                                                         |
| `SelectSeparator`                                                                                                          | Children withheld (no content of its own)                                                                             |
| `SelectLabel`, `SelectClear`, `SelectArrow`, `SelectInput`, `SelectList`, `SelectEmpty`, `SelectStatus`, `SelectSelectAll` | Not styled (no FF design); available headless through `@ui-sdk/solid/select`                                          |
| `placeholder` default                                                                                                      | `Select…` on the root (the old trigger default)                                                                       |
| `align` default                                                                                                            | UI SDK's Select already defaults to `start` (unlike Popover's `center`); Glaze sets none (found by the mutation pass) |
| Where `error` lives                                                                                                        | `SelectTrigger`, with a Glaze wrapper for the text under it                                                           |
| Field integration                                                                                                          | Read the legacy Field context in the styled parts; no Field change. A listed temporary dependency (conventions §9)    |
| The pending controlled inputs                                                                                              | Both `open` and `value` through `oncePending`                                                                         |

## Known and open (added to decisions.md)

Grouped as in decisions.md after the review:

- Accepted upstream deviation: the Select moves real focus to the options (the APG combobox uses
  `aria-activedescendant`). The contract records the checker's combobox rule as a known problem
  whose reason names the decisions entry; no draft.
- Drafted upstream defects (not filed):
  [`checkPattern('listbox')` asks a combobox's popup list for its own Tab stop](../upstream/checkpattern-listbox-tab-stop.issue.md)
  (a known problem scoped to rule, version and stories);
  [`multiple` with object values infers `T` as `Item | Item[]`](../upstream/select-multiple-item-to-value-inference.issue.md)
  (the props gate leaves that call out);
  [on the server `SelectContent` logs `SERVER_WRITE`, and a list open by default is not claimed at hydration](../upstream/select-ssr-open-content.issue.md)
  (the hydration app has no open-by-default select);
  [the listbox has no accessible name unless a `SelectLabel` names the trigger](../upstream/select-listbox-unnamed.issue.md)
  (patched locally, `UPSTREAM-LISTBOX-NAME`).
- Settled, no draft: a `<label for>` or `FieldLabel` click opens the list (UI SDK's own
  `FieldLabel` does; its `SelectLabel` only focuses). `tests/foundations-form.spec.ts` expects
  the list open after the label click.
- The sliding list highlight (Gaps 6): built 2026-11-15, `attachFluidHover` with `rows` and `follow` (decisions, "Deferred requirements").
- Escape in the Select inside the still-Zag modal Dialog closes the Dialog too (Popover does the
  same). `test.fixme` in `select.spec.ts`; ends when Dialog is rebuilt.

## Observations

- A read-only select opens to show its options; a pick changes nothing (UI SDK's model). The old
  one did not open; `tests/foundations-form.spec.ts` is updated.
- Moving the pointer onto a disabled row leaves the previous row lit; the disabled row never
  lights and a press on it picks nothing (the old fluid list lit nothing).
- The old fluid first-row checks in `verification/fluid/semantics.ts` probed the list registry
  (`data-fluid-hover-active`, first-painted index); their user-level claims moved to the
  Select spec ("real mouse moves"), and `verification/fluid/first-paint.ts` went with them.
- With the trigger named by `aria-label`, Chrome computed no name for the listbox, and the first
  contract targeted it with name `''`, which Playwright ignores (it matched any listbox). The
  cause is UI SDK's: the list's `aria-labelledby` points at the trigger, and a combobox reached
  that way names nothing; the same holds for an outside `<label for>` and UI SDK's own Field. Fixed
  in the review (F2): `SelectContent` copies the trigger's naming (an `aria-label`, or a reference
  to the same label element), and the contract requires the name on each route.
- Server HTML carries `aria-labelledby` pointing at the absent label id until hydration removes
  it; the browser falls back to `aria-label`, so the name is right.
- `ListData` is a mutable array type: `as const` data needs a spread (`[...options]`), which the
  call sites do.

## Call sites updated

| File                                                                                                                     | Change                                                                                                                     |
| ------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| `patterns/blocks/availability-scheduler/index.tsx`                                                                       | `items`, scalar value, `onValueChange(value)`, `onOpenChange(open)`, `label`                                               |
| `examples/studio/src/{gantt,pages/activity,pages/projects,pages/settings,pages/toolbar,settings-parts}.tsx`              | Scalar value, `onValueChange(value)`, `label`, root `placeholder`, `index` dropped; `items` on every root (review F4)      |
| `stories/fluid/{command-menu-docs,dialog-settings,sidebar-docs-extra,nested-overlay-cases}.tsx`                          | `items` data, scalar value (`items` added in the review where rows were still composed; icon rows stay composed beside it) |
| `stories/previews/{fluid-fixture,foundations-form-preview,pending-values-probe}.tsx`, `stories/system/sizes.stories.tsx` | Same; fixture uses groups and a separator as data                                                                          |
| `stories/fluid/collection-passthrough-cases.tsx`, `forms-parts-cases.tsx`, `tests/storybook/forms-parts.spec.ts`         | Zag-only Select cases (multiple passthrough, persistFocus) removed; covered by the Select stories                          |
| `verification/fluid/semantics.ts`                                                                                        | Old Select semantics removed (the spec and contract own them)                                                              |

Components that composed the old Select and stay on the old layer, with the smallest change:

- `src/components/internal/date-picker-time.tsx`: imported the old select's popup styles; those keys
  now live in `date-picker.stylex.ts` as `timeListPopupStyles`. No behavior change.
- `src/lint/stylex-interaction.js`: `Select` removed from the Ark roots whose setters must not be
  passed directly (UI SDK's `onValueChange(value)` takes a setter); one lint test added.
- `scripts/generate-machine-props-check.mjs`: `select` joins `rebuiltOnSdk`, its Ark entries removed;
  `generate-native-props-check.mjs`: `Select` exempt ("UI SDK root: no DOM").

## Verification

| Command                                                                              | Exit | Result                                                       |
| ------------------------------------------------------------------------------------ | ---- | ------------------------------------------------------------ |
| `bun run typecheck`                                                                  | 0    |                                                              |
| `bun run lint`                                                                       | 0    |                                                              |
| `bun run skill:generate`, `bun run skill:check`                                      | 0, 0 | catalog unchanged                                            |
| `bun run test:stylex-vars`                                                           | 0    |                                                              |
| `bun run test:ssr`                                                                   | 0    | 200 passed                                                   |
| `bun run test:ssr:hydration`                                                         | 0    | 7 passed (2 new for Select)                                  |
| Select, foundations-form, conformance, pending-values, Popover and Dialog specs, dev | 0    | 140 passed, 5 skipped (leak checks, the Dialog Escape fixme) |
| `bun run storybook:build`, then the same with `GLAZE_STORYBOOK_STATIC=true`          | 0, 0 | 144 passed, 1 skipped (the fixme)                            |
| `GLAZE_SWEEP_ONLY='^fluid-select--' bun run test:diagnostics`                        | 0    | 25 stories, 0 findings                                       |
| `bun run test` (whole suite, once)                                                   | 1    | 877 passed, 10 failed, 8 skipped; see below                  |

Whole-suite failures:

- Fixed on this branch (Select-specific): the three old Fluid Select checks in
  `verification/fluid/semantics.ts` (moved to the spec) and `foundations-form.spec.ts` in light
  and dark (label click and read-only now follow UI SDK). Both pass after the change.
- Not Select: Switch conformance "Enter submits the form", Popover conformance "Escape closes it",
  Fluid Scroll area semantics, drag-and-drop row reorder (known flaky), Slider
  `minStepsBetweenThumbs`. All five pass in an isolated run on this branch; on `origin/next` an
  isolated run of the same five had one failure. The whole-suite run shared the machine with the
  mutation pass's Storybook, which the one-worker config warns steals frames.

### Mutation check

One mutation per behavior claim, each run against the test that owns the claim (dev Storybook of
this branch in a separate worktree; `oncePending` on a production build). A survivor means the
test did not own the claim; each was fixed and re-run.

| Claim                                       | Mutation                                         | Test                                | Result                                                                                                                                                                                                                                                                                                                          |
| ------------------------------------------- | ------------------------------------------------ | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Keyboard ring on the highlighted row        | drop the `data-modality="keyboard"` box-shadow   | spec: the keyboard draws the ring   | Killed                                                                                                                                                                                                                                                                                                                          |
| Tick drawn on the chosen row                | `strokeDashoffset` stays 1 when chosen           | spec: the keyboard draws the ring   | Killed                                                                                                                                                                                                                                                                                                                          |
| 6px gap                                     | `sideOffset` default 0                           | spec: one gutter below the trigger  | Killed                                                                                                                                                                                                                                                                                                                          |
| `align` start                               | drop Glaze's `align ?? 'start'`                  | spec: one gutter below the trigger  | **Survived**: UI SDK's Select already defaults to `start`. Glaze's default removed; the test now guards UI SDK's                                                                                                                                                                                                                |
| Danger border on error                      | bordered invalid border → `colors.border`        | spec: error                         | Killed (first try mutated the borderless rule, which that story does not use; re-targeted)                                                                                                                                                                                                                                      |
| Error text describes the trigger            | drop the error id from `aria-describedby`        | spec: error                         | Killed                                                                                                                                                                                                                                                                                                                          |
| 44px rows in a sheet                        | drop the sheet height                            | spec: presentation sheet            | Killed                                                                                                                                                                                                                                                                                                                          |
| Popup motion                                | drop `popupMotionStyles.moderate`                | spec: motion unfolds                | Killed                                                                                                                                                                                                                                                                                                                          |
| Field label names the trigger               | drop the Field's control id                      | spec: in a Glaze FieldRoot          | Killed                                                                                                                                                                                                                                                                                                                          |
| Field state reaches the select              | drop the Field's `required`                      | spec: in a Glaze FieldRoot          | Killed                                                                                                                                                                                                                                                                                                                          |
| `items` render as rows                      | `SelectContent` renders nothing without children | spec: a long list                   | Killed (first try ran the fixture, which composes rows; re-targeted)                                                                                                                                                                                                                                                            |
| 300px max height                            | max height only the available height             | spec: a long list                   | Killed                                                                                                                                                                                                                                                                                                                          |
| Forced colors: the highlight is `Highlight` | drop the forced `Highlight` background           | spec: forced colors                 | **Survived** (the test only compared two rows); the test now compares with the system color. Killed                                                                                                                                                                                                                             |
| Default placeholder `Select…`               | no default                                       | hydration: server HTML              | **Survived** in the spec (every story names one); assertion added to the hydration test. Killed                                                                                                                                                                                                                                 |
| Native attributes on the list               | `SelectContent` drops the rest props             | spec: native attributes             | Killed                                                                                                                                                                                                                                                                                                                          |
| A pending `open` / `value` renders          | remove `oncePending` (production build)          | pending-values: select, select-open | **Survived**: Glaze's `SelectContext` provider gives the root a scope of its own, the pitfall's "passes by accident". The first reading of "removing the provider too" was wrong: that variant failed on Solid 2's `ContextNotFoundError`, not a pending read. Re-measured in the review: see "Review follow-up", `oncePending` |

## Review follow-up (PR 355)

Applied to the reviewed head `b8291bf9`, with `origin/next` merged (already contained). Each fix
has a test that failed before it.

| Item                     | Change                                                                                                                                                                                                                                            | Failing first                                                                                                                                                     |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1 props gate defaults   | `generate-sdk-props-check.mjs` reads a generic export and upstream's component at their defaults (`atDefaults`, a call with no inference source) and compares the bare `*Props` alias there; Select's entry lists a call with no inference source | Two new self-test fixtures (`T = number` on the component, `Multiple = true` on the alias) passed the old gate; on `select.tsx` both mutations now fail typecheck |
| F2 listbox name          | `SelectContent` passes UI SDK's author-owned `aria-label` / `aria-labelledby` from the trigger's naming (`UPSTREAM-LISTBOX-NAME`); draft `upstream/select-listbox-unnamed.issue.md`; the runner rejects an empty role-target name                 | The three naming scenarios (aria-label, `<label for>`, Field label) failed on the unpatched component                                                             |
| F3 sliding highlight     | Recorded as a deferred requirement owned by the Menu phase (Gaps 6, decisions "Deferred requirements")                                                                                                                                            | (docs)                                                                                                                                                            |
| F4 `items` at call sites | Studio (settings, gantt, activity, projects, toolbar, settings parts) and docs stories pass `items`; server-render test of the studio's `ChoiceRow`                                                                                               | The test read `en-GB` (the key) on the old call site                                                                                                              |
| Drafts                   | Real focus moved to "accepted upstream deviation"; the checker draft keeps only the popup listbox Tab stop (`checkpattern-listbox-tab-stop.issue.md`); the label-click draft deleted (Settled)                                                    | (docs)                                                                                                                                                            |
| `oncePending`            | Investigated; the helper does what conventions §2 says. Tested on its own with a production control; doc comment and §2 state the precise rule                                                                                                    | The helper's own case fails with `oncePending` reduced to `render()` (production build)                                                                           |
| Reopen during exit       | Contract scenario: the same list comes back, focused and interactive                                                                                                                                                                              | New coverage (passed at once)                                                                                                                                     |
| Before hydration         | Hydration app form: outside label, empty `required`, disabled fieldset, reset; asserted before and after hydration ("Before hydration")                                                                                                           | New coverage (passed at once)                                                                                                                                     |

### `oncePending`

Measured on a minimal production build (raw UI SDK and a root that reads its input in its body,
no provider, no `Show`) and on the production Storybook:

| Root                                    | Helper | Provider | Result after the value arrives             |
| --------------------------------------- | ------ | -------- | ------------------------------------------ |
| Body-reading root                       | no     | no       | editor rebuilt, 2 then 3 sources, no field |
| Body-reading root                       | yes    | no       | 1 source, field shown, same element        |
| Raw UI SDK `Select` / `Popover`         | no     | no       | rebuilt (as above)                         |
| Raw UI SDK `Select` / `Popover`         | yes    | no       | 1 source, shown                            |
| Glaze `Select`, context given a default | yes    | no       | 1 source, shown                            |
| Glaze `Select`, context given a default | no     | no       | rebuilt                                    |
| Glaze `Select`                          | no     | yes      | 1 source, shown (the provider's scope)     |
| Glaze `Select`, provider removed only   | yes    | no       | `ContextNotFoundError` from the parts      |

What the helper guarantees is its own scope (the `Show`'s children): with `inputs` reading nothing,
the root still renders with one source, but its body runs twice (once while pending). Reading the
inputs first makes it run once. The review's "guard kept, provider removed" variant hit the last
row: Solid 2's `useContext` throws without a provider, so the variant never reached a pending
read. With the helper reduced to `render()` on the production Storybook, the `once-pending` case
and Popover's fail; Select (provider) and Switch (the labelled row's `Show`) pass, so their guard
is redundant today and stays for robustness (conventions §2).

### Verification after the review

| Command                                                                                      | Exit | Result                                                                                           |
| -------------------------------------------------------------------------------------------- | ---- | ------------------------------------------------------------------------------------------------ |
| `bun run typecheck`                                                                          | 0    |                                                                                                  |
| `bun run lint`                                                                               | 0    |                                                                                                  |
| `bun run skill:generate`, `bun run skill:check`                                              | 0, 0 | catalog unchanged                                                                                |
| `bun run test:stylex-vars`                                                                   | 0    | includes the gate's 25 self-tests                                                                |
| `bun run test:ssr`                                                                           | 0    | 201 passed                                                                                       |
| `bun run test:ssr:hydration`                                                                 | 0    | 6 passed                                                                                         |
| Select, conformance, pending-values, Popover, Switch, Dialog and foundations-form specs, dev | 0    | 179 passed, 8 skipped (production-only leak checks and pending control, the Dialog Escape fixme) |
| `bun run storybook:build`, then the same specs with `GLAZE_STORYBOOK_STATIC=true`            | 0, 0 | 186 passed, 1 skipped (the fixme)                                                                |
| `bun run test` (whole suite, once, started after the machine was quiet)                      | 0    | 891 passed, 9 skipped, no failures                                                               |

Not mutation-checked: the reopen-during-exit scenario and the before-hydration form rules (new
coverage of UI SDK behavior that passed at once).

## In a Field: the control frame (Field PR #359, second review)

Inside a Glaze `Field`, a `bordered` SelectTrigger takes its box from Field's internal control
frame (the public primitive `src/primitives/control-frame.tsx`, the contract in
[field.md](field.md#contract-for-controls-in-a-field)): the frame is the box (hairline, hover
fill, the neutral focus ring on `:focus-visible`, the field's invalid tint, the disabled look from
the field or the select), the trigger fills it (`selectStyles.framed`: no border, ring, fill or
opacity of its own) and carries `data-frame-control`, and the field's `success` tick sits before
the chevron. Outside a field, and for `variant="borderless"`, the trigger is unchanged. Select's
public props are unchanged (`map/select.json` untouched); `SelectTrigger error` stays for use
outside a field (inside one, errors are `FieldError`s). Tests: `tests/storybook/field.spec.ts`
"a Select in a field" (4 tests); `select.spec.ts` and the contract unchanged and green.

## Time

From the session's tool timestamps (CST, 2026-11-13).

| Part                                                                              | Wall clock  |
| --------------------------------------------------------------------------------- | ----------- |
| Reading (plan, conventions, decisions, pitfalls, pilots, UI SDK docs, old Select) | 19:30–19:37 |
| Building (seam, component, styles, stories)                                       | 19:37–19:45 |
| Call sites                                                                        | 19:44–19:50 |
| Tests (spec, contract, probes, fixes)                                             | 19:45–20:02 |
| Gates, map/select.json, DOM contract, ledger, lint                                | 20:02–20:06 |
| SSR and hydration (with two raw UI SDK repros)                                    | 20:06–20:13 |
| Verification runs (builds, specs dev and production, sweep, whole suite)          | 20:13–20:58 |
| Mutation pass and the fixes it led to (overlapping the whole suite)               | 20:25–20:50 |
| Docs, commits, PR                                                                 | 20:20–21:05 |

About 1h35m wall clock in total. The whole suite (28 minutes on one worker) is the longest single
step; the component itself took under 15 minutes, and the tests and their harness questions took
most of the rest.
