---
type: Plan
title: Downstream migration to the UI SDK line
description: How an app on @celados/glaze 0.33 moves to the UI SDK line: a codemod, the type checker, then a short list for a human.
---

# Downstream migration

Planned 2026-11-15, task 5 of [next round](next-round.md); revised 2026-11-16 from the first
app migrated. The migration is mechanical first (a
codemod, then the type checker) and a human reads only what neither can decide. An app moves
in one change, together with the shared code it bundles ([section 2](#2-monorepo-shared-code-moves-with-the-apps));
there is no compat layer, alias or shim to move through.

## 1. Dependencies

- Bump `@celados/glaze` to the release that pins UI SDK `0.1.0-beta.26`.
- Add official `@ui-sdk/core` and `@ui-sdk/solid` as direct app dependencies at exact
  `0.1.0-beta.26`, matching Glaze's peers ([README](../../README.md#downstream-package-contract)).
  Drop any `@ui-sdk/*` alias to `@celados/ui-sdk-*`: that repack is retired.
  Styled components need nothing more; free-form compositions import UI SDK parts directly from
  `@ui-sdk/solid/<name>` (and `@ui-sdk/core`), while `@celados/glaze/primitives/*` holds only
  Glaze's own primitives (`icon`, `control-frame`, `dialog-scope`, `lightbox`, `chart`, `markdown`,
  `markdown-html`).
- Exclude `@ui-sdk/core` and `@ui-sdk/solid` from Vite's dev pre-bundling
  (`optimizeDeps: { exclude: ['@ui-sdk/core', '@ui-sdk/solid'] }`): a deep import bundled apart
  from `@ui-sdk/solid` gets its own copy of core's kernel and every part fails on a foreign store.
- Raise Solid to at least Glaze's peer floor (`^2.0.6`; Glaze is built and tested on `2.0.6`) and
  pin `@solidjs/signals` (`2.0.6`), `@solidjs/compiler` (`2.0.5`) and `@solidjs/babel-plugin`
  (`2.0.5`) in `overrides` so core, web and signals resolve to one version
  ([README](../../README.md#downstream-package-contract)).
- Keep `@stylexjs/stylex` aliased (and overridden) to `npm:@celados/stylex@0.19.1-celados.1` and
  `@stylexjs/unplugin` to `npm:@celados/stylex-unplugin@0.19.1-celados.1`.
- Drop what only the Ark era needed: a `@celados/zag` or `@zag-js/*` override, an Ark
  dependency, the `headless` SSR or optimize-deps entries.

- If a client-rendered shell attaches views after render, give popup content a connected
  themed `container` and smoke-test `:popover-open`, Escape, and focus in the production
  build. See [Popups in client-rendered shells](../../README.md#downstream-package-contract).

With UI SDK `0.1.0-beta.26`, a Combobox using `useAsyncOptions` can pass
`onQueryChange={asyncOpts.setQuery}` directly. The change details let the loader restore the
full list on selection or close instead of searching for the selected label.

## 2. Monorepo: shared code moves with the apps

One bundle holds one Glaze. In a monorepo, shared packages (say `lib/solid`, `lib/styles`)
that import `@celados/glaze` are part of every app's bundle; bumping one app leaves them on
0.33, and the app ships both copies (one app: 135 modules of 0.33 and 97 of `@celados/zag`
beside the beta). Worse than the size: both copies hash `tokens.stylex` to the same variable
names, so StyleX keeps one `motion` group, 0.33's, and the beta's popups, dialogs and the
indeterminate progress read motion variables that are never defined: they lose their enter,
exit and sweep with no error anywhere.

- Migrate the shared code the app reaches in the same change, with the same codemod run
  (`node scripts/codemod-next.mjs lib/solid lib/styles apps/<app>`). Bumping a shared package's
  Glaze moves every app that imports it: list them and run their typechecks too.
- Verify one copy: build the app and count Glaze in the client output, for example
  `rg -c 'node_modules/@celados/glaze@0\.33' <build>/**/*.map` or the bundler's module list;
  the expected count of 0.33 and `@celados/zag` modules is 0. A green typecheck does not show
  it ([the blind spot](#the-type-checker-blind-spot)).
- Until every app moves, pin the migrated app through a named catalog (`catalog:<app>`) so the
  root and the other apps stay on 0.33.

## 3. The codemod

```sh
# from a Glaze checkout at the release
node scripts/codemod-next.mjs <app>/src <shared>/…  # dry run: what it would rewrite, and the notes
node scripts/codemod-next.mjs --write <app>/src …   # rewrite in place, then format with the app's formatter
```

[`scripts/codemod-next.mjs`](../../scripts/codemod-next.mjs) reads its import rules from the
tables in [downstream renames](downstream-renames.md), so a new row there is a new rule; the JSX
rules ([`codemod-next-jsx.mjs`](../../scripts/codemod-next-jsx.mjs)) rewrite elements bound to a
Glaze import. It parses each file with oxc-parser and edits text by position. A rewrite it
cannot make safely is reported, `file:line: what to do (doc link)`; nothing is skipped in
silence. Notes are for a human (or the agent doing the migration): work through every one.

Applied (a row whose replacement is one module or one identifier, or an element shape with one
mechanical answer):

| Rows                            | What changes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Module paths: style functions   | `button`, `input`, `kbd`, `skeleton`, `text`, `dnd`, `aspect-ratio`, `fluid-hover`, `*-styles` → `stylex/<name>`; `motion/springs` → `springs`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Module paths: symbols that move | `IconComponent(Props)` → `primitives/icon`; `flashMoved`, `FlashOptions` → `motion/dnd`; `surfaceLevel`, `SurfaceLevel`, `surfaceScopeTheme` → `stylex/surface`; one import is split per module                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Renamed symbols                 | `avatar` → `avatarStyle`, `attachFluidHoverList` → `attachFluidHover`, `MenuRadioItemGroup` → `MenuRadioGroup`, `DrawerGrabber` → `DrawerHandle`, `TabItem` / `TabPanel` → `TabsTab` / `TabsPanel`, `AccordionContent` → `AccordionPanel`, `FieldRoot` / `FieldInput` / `FieldHelperText` / `FieldErrorText` → `Field` / `FieldControl` / `FieldDescription` / `FieldError`, their props types; the import and every reference (JSX and types included) are renamed                                                                                                                                                                                                   |
| Component modules (from 0.33)   | `radio-group` → `radio`, `rating-group` → `rating`, `segment-group` → `segmented-control`, `tree-view` → `tree`, `tags-input` → `token-input`, `pin-input` → `otp-input`, `command-menu` → `command`, `file-upload` → `file-input`, `toggle-group` → `toggle`, `steps` → `timeline`, `breadcrumb` → `stylex/breadcrumb`; the root components and props types renamed to UI SDK's                                                                                                                                                                                                                                                                                      |
| Ark namespace components        | `Collapsible.*`, `Avatar.*`, `Progress.*`, `ToggleGroup.*`, `Toggle.*`, `SegmentGroup.*`, `NavigationMenu.*` → the flat parts ([table](downstream-renames.md#ark-namespace-components)); a part whose text became `label` takes it (`SegmentedControlItem`, `CollapsibleTrigger`, `Toggle`); `Avatar.Root` > `Image` + `Fallback` → `<Avatar src name initials />`                                                                                                                                                                                                                                                                                                    |
| Popup roots                     | `positioning={{ placement, gutter, offset, overflowPadding, getAnchorElement }}` on `Popover`, `Menu`, `Select`, `Tooltip`, `HoverCard`, `Combobox`, `DatePicker` → `side` / `align` / `sideOffset` / `alignOffset` / `collisionPadding` / `anchor` on its content part (a literal or a two-literal conditional placement); `initialFocusEl` / `finalFocusEl` → the content's `initialFocus` / `finalFocus`; `onExitComplete` → `onOpenChangeComplete={(open) => { if (!open) … }}`; `closeOnInteractOutside` + `closeOnEscape` of one value → `dismissible`, `closeOnInteractOutside` alone → `closeOnOutsidePress`; `lazyMount`, `unmountOnExit`, `present` dropped |
| Dialog                          | `<DialogBackdrop />` before the content (not for `modal={false}`); `DialogContent` `size` → `width`; `showCloseButton`, `closeLabel`, `closeIcon` dropped (the ✕ is reported); a `DialogContent role="alertdialog"` turns its whole `Dialog` into `AlertDialog` parts (`@celados/glaze/alert-dialog`)                                                                                                                                                                                                                                                                                                                                                                 |
| Drawer                          | the root's children wrapped in `<DrawerBackdrop />` + `<DrawerContent>`, which takes the root's `aria-label` / `aria-labelledby` / `class` / `styles` and focus targets; `swipeDirection` → `side` (`down` → `bottom`, `up` → `top`; none → `side="start"`, 0.33's default)                                                                                                                                                                                                                                                                                                                                                                                           |
| Menu                            | rows lose `index`; `hint` → `description` (reported: a second line now); `tone="destructive"` → `destructive`; `<MenuLabel>` → `<MenuGroup><MenuGroupLabel>` (reported: move the rows it labels into the group)                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Field                           | a 0.33 `<Field label value onChange description error … />` → `Field` > `FieldLabel` (`labelHidden` → `visuallyHidden`), `FieldControl` (`onChange(value)` → `onInput(event)`, `readOnly` → `readonly`, the input's attributes), `FieldDescription` (behind `x &&` unless the description is always text), `FieldError match` (and `invalid` on the root; `x \|\| undefined` tests as `!!x`)                                                                                                                                                                                                                                                                          |
| Select                          | `SelectTrigger` `placeholder` → the `Select` root; `value={[x]}` / `defaultValue={[x]}` → `x` (not with `multiple`); `<SelectItem>Text</SelectItem>` → `label`; the same text-to-`label` for `AccordionTrigger`                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Toast                           | `<Toaster>` → `<ToastRegion>` (a `Toaster` type stays); `createToaster({ position })` → `side` / `align` on the file's `ToastRegion`; `action: { onClick }` / `cancel: { onClick }` in toast calls → `onAction` / `onCancel`                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Handlers                        | `onOpenChange={(details) => … details.open}` and `onCheckedChange={(details) => … details.checked}` on Glaze elements → `(open) => … open` (UI SDK passes the value first); a handler that reads more of the details object is left to the type checker                                                                                                                                                                                                                                                                                                                                                                                                               |
| StyleX                          | a JSX spread of a raw `stylex.props(…)` → `toSolid(stylex.props(…))` (`@celados/glaze/stylex/compose`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Motion                          | `NavMenuOptions` → `FluidNavMenuOptions`, `TableOptions` → `FluidTableOptions`, `ThinkingWordsState` → `ThinkingWordsOptions`; option keys `highlightClass`, `activeClass`, `ringClass`, `selectedClass`, `hintClass` → `highlight`, `active`, `ring`, `selected`, `hint` (the value is now the whole part result: reported)                                                                                                                                                                                                                                                                                                                                          |

Reported at the import, the element or the call, with what to do:

- Removed modules: `angle-slider` (dropped), `clipboard`, `editable`, `sidebar`, `tour`,
  `ask-user-questions` (patterns), `input-message` (no replacement), `headless/*` (UI
  SDK's parts under `primitives/*`, not Ark's), `internal/*`, `primitives/pending`
  (`oncePending`); a dynamic `import()` of one too. (`toc` was restored on Glaze's own
  `primitives/toc`, `stylex/toc`, `motion/toc` and `toc` layers, and is now FF's rail:
  [Toc becomes FF's rail](#toc-becomes-ffs-rail).)
- Removed symbols: `DialogHeader` / `DialogFooter` ([dialogs](#dialogs)), `ColorSwatch`
  ([color swatches](#color-swatches)), `TabsNav`, `MenuSearch`, `FieldTextarea` and the other
  0.33 field parts ([field](#field)), `TreeViewFolder` / `TreeViewFile`, `Steps`, `Breadcrumb`,
  `CommandMenuDialog`, `bannerMotion`, `BannerMotionController`, `FluidHover`, `FluidNavMenu`,
  `FluidHoverListOptions`, `ToastPosition`, `ToastButton`.
- Element shapes with no single answer: the ✕ a 0.33 `DialogContent` drew; `DialogContent`
  `placement`; a `MenuItem` `checked` or a content's `checkedIndex` ([menus](#menus)); a part
  whose children are more than text (`label` takes a string); `Avatar` without a usable `alt`
  (`name` is required); `NumberInput` ([number input](#number-input)); `Select` `onSelect`
  ([below](#select-onselect)); `positioning` with computed keys or no content part in the
  element; `closeOnEscape` alone; a `Field` with a spread, `labelAction` or `trailing`; an Ark
  namespace member with no part (`SegmentGroup.Label`, `Progress.CircleTrack`).
- Calls whose shape changed: `createFluidHover`, `aspectRatioMotion()`, `fluidHover(options)`,
  `surfaceStyles(level, shadow)`, `attachBannerMotion`, `attachThinkingWords`,
  `attachFluidDot` (now `data-checked` presence), the `attach*` functions above (they return
  a cleanup, not a controller).
- Every imported name the new module does not export, checked against the release's source
  before the type checker runs; a value import of a name that is only a type now (0.33's
  `Toaster` component beside the beta's `Toaster` type: it type-checks as an import and fails
  at its use); a `*RootProvider` or `use<Name>` import says that a UI SDK root takes a
  `controller` (`create<Name>Controller()`).
- A `motion/<name>` that is no longer public, and a module that is not public at all
  ([the blind spot](#the-type-checker-blind-spot)).

Not handled: names re-exported from the app's own modules (the type checker reports them),
`style` read as a string, and handlers of other shapes (`onValueChange(details)`: the value's
shape differs per component, so the type checker reports each).

The test (`scripts/codemod-next.test.mjs`, in `test:stylex-vars`) rewrites three fixtures
(`scripts/fixtures/codemod-next/`, `jsx` for the element rules) to their expected source and
notes, runs again with no change, and holds that every import-path row of the table is applied
or reported.

## 4. The type checker

After the codemod, `tsc` (or the app's typecheck) lists the rest, every item at its use:

- Component props are UI SDK's for that component, verbatim (its page
  `node_modules/@ui-sdk/solid/docs/components/<name>.md`): `onValueChange(value, details)` where
  Ark passed one details object; UI SDK's part and prop names; `controller` for `*RootProvider`.
- `style` from a style function is an object (`stylex.props`), not CSS text; a component's
  `styles` takes `StyleArg`.
- Motion options whose value changed type (`highlight`: the whole `table().highlight()`, not a
  class string) and functions that return a cleanup instead of a controller.
- Removed props (`Banner`'s `motion`, the Ark props a component no longer takes).

Fix each to UI SDK's documented shape; never add an adapter back. The details types are
exported beside the components (`SelectValueChangeDetails`, `SelectOpenChangeDetails`,
`DialogOpenChangeDetails`, …), so a handler declared apart from its element types its second
argument without deriving it.

### The type checker blind spot

A subpath the release no longer has (`@celados/glaze/headless/accordion`) can still resolve:
when another copy of Glaze 0.33 sits in `node_modules` (hoisted for the apps not yet moved),
TypeScript walks up to it and the typecheck stays green; only the bundler fails, or worse, it
bundles 0.33 ([section 2](#2-monorepo-shared-code-moves-with-the-apps)). The codemod checks
every `@celados/glaze/*` specifier (static, dynamic, `export … from`) against the release's
`exports` and reports what is not there; after the typecheck, `tsc --traceResolution | rg
'@celados/glaze@0\.33'` shows any import that still lands on 0.33.

## 5. What needs a human

**Components that became patterns or were dropped** ([inheritance](inheritance.md)): `clipboard`, `editable`, `sidebar`, `tour`,
`ask-user-questions` are patterns (copy `patterns/…` or compose the layers as the
[renames](downstream-renames.md) say); `angle-slider` is dropped; `toc` is `@celados/glaze/toc`, FF's rail (`<Toc items={…} />`,
plus `createToc` and `createHeadings` from `@celados/glaze/primitives/toc` for custom chrome:
[Toc becomes FF's rail](#toc-becomes-ffs-rail)).
`Steps` becomes `Timeline` with a `status` per item; its next/previous triggers and progress
bar become the app's.

### Dialogs

`DialogContent` draws the panel and FF's top-end close ✕ (`closeButton` defaults to `true`,
`closeLabel` defaults to `'Close'`), with no header, footer or backdrop (the codemod adds
`DialogBackdrop`). Pass `closeButton={false}` when a dialog supplies its own way out (a command
palette or an alert flow); do not add a second icon-only `DialogClose` inside the body (a dev
build warns — see [section 7](#dialog-built-in-close-button)). Keep the old layout with the app's
own header and footer, once per app:

```tsx
import type { JSX } from '@solidjs/web'

import { toSolid } from '@celados/glaze/stylex/compose'
import * as stylex from '@stylexjs/stylex'

export const DialogHeader = (props: { children?: JSX.Element }) => (
	<div {...toSolid(stylex.props(s.header))}>{props.children}</div>
)
export const DialogFooter = (props: { children?: JSX.Element }) => (
	<div {...toSolid(stylex.props(s.footer))}>{props.children}</div>
)

const s = stylex.create({
	header: {
		display: 'flex',
		flexDirection: 'column',
		gap: 6,
		marginBottom: 16,
	},
	footer: {
		display: 'flex',
		justifyContent: 'flex-end',
		gap: 8,
		marginTop: 24,
	},
})
```

A confirmation (`role="alertdialog"`) is an `AlertDialog` (rewritten by the codemod): no ✕,
no outside press; its buttons are `AlertDialogClose`. A side sheet (`placement="right"`) is a
`Drawer` with `side`.

### Popups

Ark's `positioning` object is gone: placement is props of the content part (`side`, `align`,
`sideOffset`, `alignOffset`, `collisionPadding`, `anchor`). Dismissal is `dismissible`
(Escape, an outside press and the back gesture together; a refused one calls
`onDismissAttempt`) and `closeOnOutsidePress`; there is no Escape-only switch. Focus targets
are the content's `initialFocus` / `finalFocus` (a selector, an element or a function).

#### Anchors are read at render

`anchor={el()}` is read when the content renders. An anchor that only exists later (a row that
mounts after the popup's owner, or an element held in a plain variable, not a signal) stays
`null` and the popup sits at the top of the page. Pass something whose position is read on
every check, a rectangle:
`anchor={{ getBoundingClientRect: () => row.getBoundingClientRect() }}`. The codemod writes
Ark's `getAnchorElement` that way; check the popup lands beside its element.

#### No inline popover

UI SDK's `Popover` always renders in the top layer; Ark's could render inline and morph in
place. A widget that relied on that is plain elements: a trigger with
`aria-expanded` / `aria-controls`, a `role="dialog"` panel that is `inert` while closed, and
its own Escape and outside-press listeners. Have it reviewed.

### Menus

A row's state is not its own any more: a set of rows with one chosen is a `MenuRadioGroup`
(`value`, `onValueChange`) of `MenuRadioItem`s; an on/off row is a `MenuCheckboxItem`. A
plain `MenuItem` has no `checked`, and `index` / `checkedIndex` are gone (UI SDK orders rows by
the DOM). `hint` (a right-aligned value) became `description`, a second line: check the row's
height. `MenuRadioItem` and `MenuCheckboxItem` take `shortcut` as a hint, like `MenuItem`; the
app binds the keys.

### Field

0.33's `Field` was one element with data props; it is compound now, UI SDK's anatomy:
`Field` > `FieldLabel`, the control (`FieldControl` for an input, or a `Select`, `Checkbox`,
`OTPInput` …), `FieldDescription`, `FieldError`. The codemod rewrites the self-closing 0.33
shape; `labelAction` (a `FieldLabel` `action`, an object now), `trailing` (the control's
`action` or a `FieldGroup`) and a spread are reported. A textarea is a `FieldControl` with
`render={(props) => <textarea {...props} />}`.

### Number input

`NumberInput` is compound: put it in a `Field` with a `FieldLabel`, and give it a
`NumberInputGroup` > `NumberInputDecrement`, `NumberInputControl`, `NumberInputIncrement`. A
unit (`suffix="px"`) is `format={{ style: 'unit', unit: 'pixel' }}`; `stepper`, `scrub` (a
`NumberInputScrubArea`) and `translations` are gone.

### Select onSelect

0.33's `Select` fired `onSelect` on every pick, the shown value included ("English" chosen
again on an untranslated page must still be remembered). UI SDK's `onValueChange` runs only on
a change. Read the re-pick from the close it causes:

```ts
import type { SelectOpenChangeDetails } from '@celados/glaze/select'

let changed = false
const handlers = {
	onValueChange: (next: string | null) => {
		changed = true
		pick(next)
	},
	onOpenChange: (open: boolean, details: SelectOpenChangeDetails) => {
		if (open) return void (changed = false)
		if (details.reason !== 'item-press') return
		queueMicrotask(() => {
			if (!changed) pick(current())
			changed = false
		})
	},
}
```

### Color swatches

`ColorSwatch` is gone; a row of preset colors is the primitive's swatches inside a
`ColorPicker` root, styled with the style function:

```tsx
import { ColorPicker, ColorPickerSwatches, ColorPickerSwatchItem } from '@ui-sdk/solid/color-picker'
import { colorPickerStyle } from '@celados/glaze/stylex/color-picker'

const look = colorPickerStyle()
<ColorPicker aria-label="Background" space="srgb" format="hex" value={value()} onValueChange={setValue}>
	<ColorPickerSwatches aria-label="Background" {...look.swatches()}>
		<For each={presets}>{(color) => <ColorPickerSwatchItem value={color} aria-label={color} {...look.swatchItem()} />}</For>
	</ColorPickerSwatches>
</ColorPicker>
```

### Namespace components

Ark namespaces became flat parts ([table](downstream-renames.md#ark-namespace-components)). A
part whose text is a data prop (`label`) takes a string: rich content (an icon and two lines in
a segment, a highlighted question in an accordion trigger) is either the data props the part
has (`icon`, `description`) or UI SDK's primitive (`@ui-sdk/solid/<name>`) composed with
the style function. For tile-styled toggles, pass `variant="secondary"` on `<Toggle>` or
`<ToggleGroup>` (`e8808502`, with branded pressed state).

### Layout traps

Found by the before/after comparison, not by the type checker:

- **Menu height**: a floating `MenuContent` stops at `min(320px, var(--available-height))` and
  scrolls; with descriptions on second lines a long account menu hides its last rows. Lift the
  cap where the page has room: `styles` on `MenuContent` with
  `maxHeight: 'var(--available-height)'`.
- **Select trigger width**: the trigger keeps a field's minimum width, `borderless` too. In a
  toolbar beside a growing search it pushes a phone layout wider than the screen. Give the
  trigger `minWidth: 'max-content'` (its value is a `flex: 1 1 0%` child, so `minWidth: 0`
  squeezes it to an ellipsis) and the search `flex: 1 1 0` with `minWidth: 0`.
- **Navigation panels**: `NavigationMenuContent`'s `styles` style the body inside the panel's
  ScrollArea (an app grid and its width go there), and the panel sizes to that body: 560px at
  most by default, wider when the body's `width` / `maxWidth` say so, never past the window
  less 32px.

### Server HTML and tests

- **NavigationMenu panels**: Ark kept closed panels in the server HTML (crawlable links); UI
  SDK unmounts them. A marketing nav whose links must be crawlable takes `keepMounted` on each
  `NavigationMenuContent`.
- **ProgressValue** announces its text politely; a ticking value ("2:31 left") is read every
  second. Give it `aria-live="off"`.
- **OTP input** is one `<input autocomplete="one-time-code">` with drawn slots, not one input
  per cell: tests fill the single input; `onValueCommit` submits a full code; drop DOM helpers
  that focused cells.
- **`onCleanup` inside `onSettled`** throws `CLEANUP_IN_FORBIDDEN_SCOPE` (Solid 2): return the
  cleanup from the `onSettled` callback.
- **jsdom**: UI SDK's popups need the stubs its testing reference lists
  (`node_modules/@ui-sdk/core/skills/ui-sdk/references/testing.md`); without them every dialog
  test finds no roles. Add them to the app's (or the shared) vitest setup:

```ts
// Convex and script tests run without a DOM.
if (typeof HTMLElement !== 'undefined') {
	HTMLElement.prototype.showPopover = function () {}
	HTMLElement.prototype.hidePopover = function () {}
	Element.prototype.getAnimations = () => []
	Element.prototype.scrollIntoView = function () {}
	Element.prototype.checkVisibility = () => true
	Element.prototype.getClientRects = () => [] as unknown as DOMRectList
	document.elementFromPoint = () => null
	document.elementsFromPoint = () => []
	globalThis.ResizeObserver ??= class {
		observe() {}
		unobserve() {}
		disconnect() {}
	}
	document.head.append(
		Object.assign(document.createElement('style'), {
			textContent: '[popover] { display: block !important }',
		}),
	)
}
```

Assign them (not `??=`): jsdom has some of them without the parts that matter.

**Behavior changes accepted from UI SDK** (each recorded in its
[component record](components/)); an app's own tests that assert the old behavior change:

- Tree: a press on a folder selects it as well as toggling it (`expandOnPress`); in
  `mode="multiple"` folders are selectable; disabled rows stay focusable.
- Rating: the arrows stop at the ends unless `loop`; no Home/End.
- Menu: disabled items stay focusable (the old menu skipped them).
- Pagination: a step at its end stays in the tab order (`aria-disabled`).
- Select: real focus moves to the options; a `FieldLabel` click opens the list; a read-only
  select opens to show its options and a pick changes nothing.
- Listbox: a horizontal list selects on focus in UI SDK's default activation.
- Field: the description and the error show together.
- Popups: the enter starts two frames after the press.
- Banner: a closed banner stays in the DOM, `inert`.

**A look over the app**: the visual design is the same tokens and style functions, but parts
and structure follow UI SDK, so an app's own StyleX that selected on Ark's attributes
(`data-state`, `data-part`) selects on UI SDK's (`data-open`, `data-checked`, `data-slot`) now:
the [DOM contract](dom-contract.md) lists them.

### Values that moved to Fluid Functionalism's

The UI SDK line also takes FF's values where the 0.33 build had its own. Nothing to change
unless the app measured or matched these; a before-and-after comparison shows them as
expected differences.

- **Type.** `typography.lineHeight1/2/6/8` are 12/14/22/34px (were 14/16/24/36): FF's line
  for each size, equal to the `size` role lines. An app ladder built on them tightens.
- **Dialog and AlertDialog.** The panel's radius is `shape.container` (12px rounded, was
  16px), and its shadow follows its surface level (substrate + 4, so 5 on the page and 8 in a
  dialog opened from a dialog).
- **Drawer.** Two levels above the substrate (was four); `drawerStyle()` defaults to level 3
  (was 5) with the level-3 shadow (was 4).
- **Keycaps.** One cap per key; a symbol key (⌘ ⇧ ↵) is drawn in the sans face (`kbdGlyph()`,
  `isGlyphKey()`), and `KeyCaps` (`@celados/glaze/kbd`) draws a shortcut string. Menu and
  Command rows use it.
- **Button.** An icon-only Button inherits its context's font size and line height; the button
  root is always a centered flex row whose gap applies on both axes (a wrapped row keeps it
  between lines).
- **Command.** The search field is 14/24 (compact 13/20), and the whole field row focuses it.

## 6. Verify

The app's typecheck, build, e2e and SSR pass, and the bundle holds one Glaze
([section 2](#2-monorepo-shared-code-moves-with-the-apps)). A downstream change that only
follows the codemod and the type checker needs no pull request review round of its own (verify
locally, push).

### Compare before and after

Then run Glaze's comparison engine ([`tooling/compare`](../../tooling/compare/README.md)) over
the app: the baseline (0.33) and the migrated build, each on its own dev server, the same
pages at desktop and phone width, popups opened, hover and tabs walked. It flags broken menus,
lost motion, clipped or misplaced popups and overflow; small visual differences are expected.
One app's runs found the menu height, the phone overflow and a popup at the top of the page
([layout traps](#layout-traps)) after typecheck, tests and e2e were green.

```js
// compare.<app>.mjs
export default {
	before: 'http://127.0.0.1:3027', // a worktree at the merge base, 0.33
	after: 'http://127.0.0.1:3034', // the migration branch
	viewports: [
		{ name: 'desktop', width: 1280, height: 800 },
		{ name: 'phone', width: 390, height: 844, mobile: true },
	],
	// Once per side; its cookies and storage seed every page of that side.
	async login({ page, base }) {
		await page.goto(`${base}/api/auth/local/sign-in?callbackURL=/studio`)
		await page.waitForURL(`${base}/studio`)
		await page.waitForLoadState('networkidle')
	},
	// Level what differs per local backend: a first-visit dialog, the language.
	async ready({ page }) {
		const dialog = page.getByRole('dialog').first()
		if (await dialog.isVisible().catch(() => false))
			await page.keyboard.press('Escape')
	},
	pages: [
		'/',
		'/pricing',
		'/studio',
		'/studio/account',
		'/studio/billing',
		'/studio/new',
	],
	// States only a script reaches, compared like a page at their end.
	flows: [
		{
			name: 'account menu open',
			async steps(page) {
				await page.getByRole('button', { name: 'Account menu' }).last().click()
			},
		},
	],
}
```

```sh
# from a Glaze checkout
bun run compare -- --config compare.<app>.mjs --run <app>
```

Run signed-out and signed-in pages as two configs when the routes differ. Each side has its
own local backend, so accounts can differ (credits, language, dialogs seen): level them in
`ready`, and start a flow that spends state from a fresh account on each side.

## 7. Breaking changes since `1.0.0-beta.24`

Apps on `1.0.0-beta.x` moving to `1.0.0` should apply the [dependency pins](#1-dependencies)
and review the changes below from beta.24 through beta.29. Apps on beta.29 only need the
version and peer pins. The codemod below does most of it.

```sh
# from a Glaze checkout at the release
node scripts/codemod-beta24.mjs <app>/src <shared>/…          # dry run: what it would rewrite, and the notes
node scripts/codemod-beta24.mjs --write <app>/src <shared>/…  # rewrite, then the app's formatter and type checker
```

[`scripts/codemod-beta24.mjs`](../../scripts/codemod-beta24.mjs) applies the table's mechanical
rows (`ButtonOptions`, `row`, `buttonIcon`, `buttonIconStyleList`, `buttonStyleList`,
`layer.indicatorShadow`, the `*Colors` palettes, a bare `brandDefault` in an array) and turns a
`buttonSpinner()` slot into the button's `aria-busy`: a `<Show when={x}>` around the slot becomes
`aria-busy={x ? 'true' : undefined}` on the nearest `button()` element (unless it has one), and
a Show that swaps the slot for a glyph (`<Show when={x} fallback={glyph}>{slot}</Show>`, or the
slot as the `fallback`) becomes the glyph alone, always rendered: `aria-busy` fades it in place,
so removing it while busy would only narrow the button. It
reports an icon-only `DialogClose`, a `Dialog` with `dismissible={false}` and a `DialogContent` around a `Command` (both want `closeButton={false}`; a `Command` rendered by a child component is not seen), `CommandTabs` with children, `commandStyle().barEnd` /
`.filtersInline` and a `buttonSpinner()` outside a button. Do not run `codemod-next.mjs` on
beta.24 source: its 0.33 rules (Menu `hint` → `description`) are wrong for it. What it leaves to
the type checker: `row` in an options object that is not the call's literal argument (a
conditional, a `look` prop), and `buttonSpinner` in a helper component.

**Packages that ship source** (a published package whose `exports` are `.tsx`, compiled by the
consumer) are typechecked and bundled
against the app's Glaze, and a range like `^1.0.0-beta.24` admits beta.28. Run the codemod over
them and publish a release whose Glaze range starts at `1.0.0` before the app moves. The
app's typecheck names them (`node_modules/.bun/@celados+<pkg>@…/src/…: has no exported member
'buttonIcon'`).

**Solid diagnostics gates.** On Solid 2.0.5, UI SDK `0.1.0-beta.24` warned
`RUN_WITH_ANCESTOR_OWNER` from the root of Tooltip, Toggle, ToggleGroup and other parts, reported
at the Glaze component that renders the part (`@celados/glaze/src/components/tooltip.tsx`). This
was fixed upstream in UI SDK `0.1.0-beta.25` ([vercel-labs/ui#2011](https://github.com/vercel-labs/ui/issues/2011)),
so consumers on `0.1.0-beta.25+` no longer need to allowlist `RUN_WITH_ANCESTOR_OWNER`.

### Mechanical map (codemod + `tsc`)

| Old (`1.0.0-beta.24`)                                                                 | New (`1.0.0`)                                                                                                                    | Caught by `tsc` |
| ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| `ButtonOptions` (`@celados/glaze/stylex/button`)                                      | `ButtonStyleOptions`                                                                                                             | yes             |
| `button({ row: true, … })`                                                            | drop `row` (`root` is always an `inline-flex` row)                                                                               | yes             |
| `buttonIcon(…styles)`                                                                 | `buttonStyle().icon(…styles)`                                                                                                    | yes             |
| `buttonIconStyleList()`                                                               | `buttonStyleList().icon`                                                                                                         | yes             |
| `buttonStyleList(opts, extra)` (returned `StyleXStyles[]`)                            | `[…buttonStyleList(opts).root, …extra]` (`buttonStyleList` returns `{ root, label, icon, shortcutCap }`)                         | yes             |
| `buttonSpinner(…)` / `buttonSpinnerStyleList()`                                       | removed; drop the `<span {...buttonSpinner()}><Spinner /></span>` child (`aria-busy="true"` draws the CSS spinner automatically) | yes             |
| `buttonVars.iconMargin`                                                               | removed; flex `gap` (`size.buttonGap`) spaces children                                                                           | yes             |
| `layer.indicatorShadow` (`@celados/glaze/tokens.stylex`)                              | `shadows.indicator` (`@celados/glaze/tokens.stylex`)                                                                             | yes             |
| `<CommandTabs …>{filters}</CommandTabs>`                                              | `<CommandTabs … /><CommandFilters>{filters}</CommandFilters>` (`CommandTabs` takes no `children`)                                | yes             |
| `commandStyle().barEnd()` / `.filtersInline()` (and `*StyleList`)                     | removed (`CommandFilters` is its own row)                                                                                        | yes             |
| `lightColors` / `darkColors` / `systemColors` (`@celados/glaze/tokens/themes.stylex`) | `lightPalette` / `darkPalette` / `systemPalette` (`themes.light/dark/system` unchanged)                                          | yes             |
| `brandDefault` as a single theme object                                               | spread `...brandDefault` (now a `[brandPaletteTheme, ...pageRoles]` tuple)                                                       | yes             |
| Page-wide `createTheme(colors \| brand, …)`; `brandRoles` without a stock mode bundle | `createTheme(palette \| brandPalette, …)` with `pageColors` / `pageBrand` (`...pageRoles`) on the same element (codemod reports) | no              |
| Hand-rolled icon-only `<DialogClose>` inside `<DialogContent>`                        | remove it (`DialogContent` draws FF's ✕ by default), or pass `closeButton={false}`                                               | dev warning     |

### Button component and `stylex/button`

#411 (`4f6b62f0`) and the CSS-only pending spinner (`382de9e3`, `e13d004b`, `3cfcbd9d`).

`@celados/glaze/button` now exports the pre-bound `<Button>` component (built on
`@ui-sdk/solid/button`). Per Glaze's styled-layer rule, **`<Button>` takes no `children`**:
content comes through data props (`label`, `leadingIcon`, `trailingIcon`, `shortcut`, `loading`),
and the host element swaps through `render`. For triggers owned by another primitive
(`MenuTrigger`, `PopoverTrigger`, `DialogTrigger`), bare router links, custom `busyContent`, or
free-form content, keep `button()` / `buttonStyle()` from `@celados/glaze/stylex/button` (with
`@ui-sdk/solid/button` when you need UI SDK button behavior).

`@celados/glaze/stylex/button` is now a four-part slot recipe matching every other `stylex/*`
module:

- `buttonStyle(options)` returns `{ root, label, icon, shortcutCap }`, where each part returns
  spreadable `{ class, style }` (`buttonStyleList(options)` returns the matching
  `Record<'root' | 'label' | 'icon' | 'shortcutCap', StyleXStyles[]>`).
- `button(options, ...styles)` stays as sugar for `buttonStyle(options).root(...styles)`.
- Removed: `row` option (`root` is always a centered `inline-flex` row with `size.buttonGap`),
  `buttonIcon()`, `buttonIconStyleList()`, `buttonSpinner()`, `buttonSpinnerStyleList()`, and
  `buttonVars.iconMargin`.
- Renamed: `ButtonOptions` → `ButtonStyleOptions`.
- Shortcut keycaps inside `<Button shortcut="mod+k" />` or `buttonStyle(opts).shortcutCap()` read
  `buttonVars.fg` on filled/tinted variants (`primary`, `inverse`, `destructive`); drop manual
  `kbdInverted()` branching.
- Loading / pending state (`382de9e3`, `e13d004b`, `3cfcbd9d`): any element with `button()` and
  `aria-busy="true"` (which `<Button loading />` and async `onClick` Promises set automatically)
  fades all of its content in place and draws FF's CSS-only spinner via `::after` (safe under
  strict `img-src` CSP and forced colors). Drop manual `<span {...buttonSpinner()}><Spinner /></span>`
  children and keep the icon rendered while busy (no `<Show>` that removes it); pass
  `busyContent: true` only when the button replaces its own content while busy, which turns the
  spinner off.

Before → after (from `4f6b62f0`):

**Buttons with icons → `<Button>`** (`site/src/content/button/examples/icons.tsx`):

```tsx
// Before
import { IconArrowRight, IconPlus } from '@celados/glaze/icons'
import { button, buttonIcon } from '@celados/glaze/stylex/button'

<button type="button" {...button({ leadingIcon: true })}>
	<IconPlus {...buttonIcon()} />
	Create
</button>
<button type="button" {...button({ variant: 'secondary', trailingIcon: true })}>
	Next
	<IconArrowRight {...buttonIcon()} />
</button>

// After
import { Button } from '@celados/glaze/button'
import { IconArrowRight, IconPlus } from '@celados/glaze/icons'

<Button leadingIcon={IconPlus} label="Create" />
<Button variant="secondary" trailingIcon={IconArrowRight} label="Next" />
```

**Button links → `render` prop** (`site/src/content/button/examples/links.tsx`):

```tsx
// Before
<a href="#get-started" {...button({ trailingIcon: true })}>
	Get started
	<IconArrowRight {...buttonIcon()} />
</a>
<a aria-disabled="true" {...button({ variant: 'secondary' })}>
	Unavailable
</a>

// After
<Button
	trailingIcon={IconArrowRight}
	label="Get started"
	render={(p) => <a {...p} href="#get-started" />}
/>
<Button
	variant="secondary"
	label="Unavailable"
	disabled
	render={(p) => <a {...p} />}
/>
```

**Shortcut keycaps & `row: true` → `<Button shortcut>`** (`site/src/content/button/examples/shortcut.tsx`):

```tsx
// Before
import { button } from '@celados/glaze/stylex/button'
import { kbd, kbdGroup, kbdInverted } from '@celados/glaze/stylex/kbd'

;<button type="button" {...button({ row: true, trailingIcon: true })}>
	<span>Add</span>
	<kbd {...kbdGroup()}>
		<kbd {...kbdInverted()}>⌘</kbd>
		<kbd {...kbdInverted()}>↵</kbd>
	</kbd>
</button>

// After
import { Button } from '@celados/glaze/button'

;<Button label="Add" shortcut="mod+enter" />
```

**Loading / pending buttons** (`site/src/content/button/examples/loading.tsx`):

```tsx
// Before
import { Button } from '@ui-sdk/solid/button'
import { IconLoader } from '@celados/glaze/icons'
import { button, buttonIcon } from '@celados/glaze/stylex/button'

<Button {...button()} onClick={() => wait(2000)}>Click me</Button>
<button type="button" disabled aria-busy="true" {...button({ variant: 'secondary', leadingIcon: true })}>
	<IconLoader {...buttonIcon()} />
	Saving
</button>

// After
import { Button } from '@celados/glaze/button'
import { IconLoader } from '@celados/glaze/icons'

<Button label="Click me" onClick={() => wait(2000)} />
<Button variant="secondary" leadingIcon={IconLoader} label="Saving" loading />
```

**Style-layer composition (`button()`, `buttonStyle()`, `buttonStyleList()`, `ButtonStyleOptions`)**
(`site/src/components/installation.tsx`, `src/stylex/dialog.ts`, `patterns/effects/magnetic-button/index.tsx`):

```tsx
// Before
import {
	button,
	buttonIcon,
	buttonIconStyleList,
	buttonStyleList,
	type ButtonOptions,
} from '@celados/glaze/stylex/button'

;<button
	type="button"
	{...button({ variant: 'ghost', leadingIcon: true, row: true }, s.line)}
>
	<IconCopy {...buttonIcon(s.icon)} />
	<span {...stylex.attrs(s.lineText)}>{value}</span>
</button>

const close = buttonStyleList(
	{ variant: 'ghost', size: 'compact', iconOnly: true },
	[s.close],
)
const closeGlyph = buttonIconStyleList()

// After
import {
	button,
	buttonStyle,
	buttonStyleList,
	type ButtonStyleOptions,
} from '@celados/glaze/stylex/button'

;<button
	type="button"
	{...button({ variant: 'ghost', leadingIcon: true }, s.line)}
>
	<IconCopy aria-hidden="true" {...buttonStyle().icon(s.icon)} />
	<span {...stylex.attrs(s.lineText)}>{value}</span>
</button>

const close = [
	...buttonStyleList({ variant: 'ghost', size: 'compact', iconOnly: true })
		.root,
	s.close,
] as StyleXStyles[]
const closeGlyph = buttonStyleList().icon
```

When composing every slot manually (for example on a router link or another primitive's trigger),
bind `const b = buttonStyle(options)` once and spread `{...b.root()}`, `{...b.icon()}`,
`{...b.label()}` and `{...b.shortcutCap()}`.

### SegmentedControl and `shadows.indicator`

Commit `62b30ead`. The active pill of `SegmentedControl` dropped FF's 1px ring and stepped surface-climbing shadow
for a shadcn-Tabs-like look: a soft `shadow-sm` with no ring in light mode, and an inset 1px
`rgb(255 255 255 / 0.15)` hairline in dark mode, constant across surfaces.

- `layer.indicatorShadow` is **removed** from `@celados/glaze/tokens.stylex` and replaced by
  `shadows.indicator` (defined in `lightShadows`, `darkShadows` and `systemShadows`).
  `layer.indicator` (the pill fill) stays on `layer` and keeps its surface scopes.
- Any app style or custom segmented pill reading `layer.indicatorShadow` updates to
  `shadows.indicator` (from `site/src/sink/language/scheme.tsx`):

```tsx
// Before
import { layer } from '@celados/glaze/tokens.stylex'

boxShadow: { default: null, [checked]: layer.indicatorShadow }

// After
import { shadows } from '@celados/glaze/tokens.stylex'

boxShadow: { default: null, [checked]: shadows.indicator }
```

- Custom shadow themes (`stylex.createTheme(shadows, { … })`) must supply `indicator`; custom
  `layer` themes must drop `indicatorShadow` (`tsc` flags both).

### CommandTabs and CommandFilters

Commit `a8238755`. `CommandTabs` no longer accepts `children` (`Omit<..., 'children'>`); filter controls belong in a
sibling `<CommandFilters>` row beneath `<CommandTabs>`. `@celados/glaze/stylex/command` drops
`barEnd` and `filtersInline` from `commandStyle()` and `commandStyleList()`.

```tsx
// Before
<CommandTabs tabs={tabs} value={tab()} onValueChange={setTab}>
	<CommandFilters>{controls}</CommandFilters>
</CommandTabs>

// After
<CommandTabs tabs={tabs} value={tab()} onValueChange={setTab} />
<CommandFilters>{controls}</CommandFilters>
```

### Dialog built-in close button

Commits `612e5658`, `ec2c9e94`, `a5f1df31`. `DialogContent` now draws FF's top-end close ✕ by default (`closeButton` defaults to `true`,
`closeLabel` defaults to `'Close'`). Apps that composed their own corner `DialogDismiss` /
icon-only `<DialogClose>` on `≤ 1.0.0-beta.24` will render two ✕ buttons and hit a development
`[glaze]` warning: remove the app's corner close button (pass `closeLabel` to customize its
accessible name), or pass `closeButton={false}` on dialogs that provide their own dismissal (for
example, a command dialog). Text close buttons (`Cancel`, `Done`) and icon-only closes named for
another action are not flagged.

### Themes and color regions

Commits `611b4257`, `d677b886`. Page color values moved into `palette` and `brandPalette`; `colors` and `brand` are now mappings
applied by `pageRoles` (`@celados/glaze/tokens/page-roles.stylex`), enabling colored regions
(`@celados/glaze/tokens/regions`).

Every popup root (Dialog, Menu, Popover, Select, Tooltip, NavigationMenu, …) applies `pageRoles`
again, so it re-reads `palette` and `brandPalette`: a value written straight onto `colors` or
`brand` at the app root no longer reaches a popup, which shows Glaze's defaults instead. Typecheck does not see this; the codemod
reports the candidates.

- Apps spreading stock `...themes.system` / `...themes.light` / `...themes.dark` (or a
  `grayRoles.*` / `grays/<name>.stylex` mode bundle) need no change: each carries `pageRoles`. A
  stock brand bundle (`tokens/brands/*`) or `brandRoles` / `signageRoles` applied on the same
  element is mapped by it.
- `brandRoles` / `signageRoles` now theme `brandPalette`: in a bundle without a stock mode bundle,
  add `...pageRoles` (or `pageBrand`) to it, or `brand` never sees them, popups or not.
- A page-wide custom theme (`stylex.createTheme(colors, { … })` or `(brand, { … })` applied at the
  app root) writes the values instead, `createTheme(palette, …)` / `createTheme(brandPalette, …)`,
  with `pageColors` / `pageBrand` (or `...pageRoles`) on the same element. A local recolor (a
  `brand` theme in a button's trailing styles, a region with no popup inside) stays on `brand`.
- Direct imports of `lightColors` / `darkColors` / `systemColors` from
  `@celados/glaze/tokens/themes.stylex` rename to `lightPalette` / `darkPalette` / `systemPalette`.
- `brandDefault` (`@celados/glaze/tokens/themes.stylex`) is now a tuple bundle
  (`[brandPaletteTheme, ...pageRoles]`): spread `...brandDefault` where it was passed bare.
- `brand` gained optional region mapping keys (`mark`, `markForeground`, `primaryActive`,
  `controlOff`, `controlOffHover`, `controlOffBorder`, `controlOffForeground`, defaulting to
  `'initial'`); `glaze palette` generates a `brandPalette` theme.

### NavigationMenu panel width

beta.28 (`6eb081f6`) moved `NavigationMenuContent`'s `styles` onto the body inside the panel's
ScrollArea while the panel kept a `min(560px, …)` cap, so a wider body was cut at 560px and
scrolled sideways ([#419]). From beta.29 the cap is
the body's default and the panel sizes to the body, never past the window less 32px:

```tsx
<NavigationMenuContent styles={s.wide}>…</NavigationMenuContent>
// s.wide = { width: 800, maxWidth: 'calc(100vw - 32px)' }: an 800px panel
```

An app that styled around the cap on beta.28 (a narrower grid, a wrapper outside the menu) can
drop that and set the width in `styles`. A panel without its own width looks as before.

### Toc becomes FF's rail

[#431] replaces the NavMenu-list `Toc` with FF's
TableOfContents: a 16px rail of bars in the page margin that opens into the list of headings on
hover or keyboard focus ([toc](../fluid-port/toc.md)). There is no variant and no shim. The
type checker names every call site (the removed props and `activeIds` are type errors); the
codemod has no rule for it, since each site needs a placement decision.

| Old                                                          | New                                                                                                                                                                                 |
| ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `<Toc title="On this page" …>`                               | no title: the rail is named "Table of contents"; pass `aria-label="On this page"` to keep the name                                                                                  |
| `rootMargin`, `root`, `threshold` (on `Toc` and `createToc`) | gone: the view is found (the nearest scroller around the headings, or the window), and a section is current once its heading reaches its own `scroll-margin-top` (24px without one) |
| `toc={state}` on `Toc`                                       | gone: `Toc` runs its own spy; share the current section with `activeId` / `onActiveChange`                                                                                          |
| `onActiveChange(ids: string[])`                              | `onActiveChange(id: string \| null)`                                                                                                                                                |
| `createToc(…).activeIds()`                                   | `activeId()`: one section, the last whose heading reached the line                                                                                                                  |
| `tocIndentLevel(depth, min)` (0–3)                           | `tocLevel(depth, min)` (1–3)                                                                                                                                                        |
| placed as a column beside the text (sticky)                  | placed in the margin with `styles`: `position: fixed`, 24px from the side, `top: 50%`, `translateY(-50%)`                                                                           |

The old `rootMargin` top inset was the sticky header's height; it moves into CSS as the
headings' `scroll-margin-top`, which the browser's own hash links and find use too, and which
the Toc's clicks land on. The first section is current from the server on (the old list had
none until the observer ran). Three call sites:

- **A blog post**: `createToc({ ids, rootMargin:
  '-96px 0% -62% 0%' })` and `toc.activeId()`. Drop `rootMargin` and give the post's headings
  `scroll-margin-top: 96px`; `toc.activeId()` stays, now a section from the first frame.

  ```ts
  const toc = createToc({ ids: () => headings().map((h) => h.id) })
  // the article's h2/h3: { scrollMarginTop: 96 }
  ```

- **A page's own rail**: `createToc({ ids, rootMargin: '-45% 0px
  -54% 0px' })` and `toc.activeIds().at(-1)`. That band was a line 45% down the view; the
  spy's line is the headings' `scroll-margin-top`. Read `toc.activeId()` and either keep the
  mid-view line with `scroll-margin-top: 45vh` on those headings (a click then lands them
  there too) or take FF's reading, the header's height plus air (the rail's own links land
  there). `navigate(event, id)` on the rail's links gives them the smooth landing and focus
  hand-off.

  ```ts
  const toc = createToc({ ids: () => sections.map((s) => s.id) })
  const current = () => toc.activeId()
  // <a href={`#${id}`} onClick={(event) => toc.navigate(event, id)}>
  ```

- **A docs page**: `<Toc title="On this page" items={TOC_ITEMS}
  rootMargin="-96px 0% -55% 0%" styles={s.toc} />`, `s.toc` sticky at 88px and hidden under
  1180px. The Toc is now a rail, not a titled list: drop `title` and `rootMargin`, keep the
  name with `aria-label`, place the rail in the page's left margin, and move the header inset
  to the headings. The 1180px rule can stay or go: the rail needs only 16px plus 24px of
  margin, so it fits from about 768px.

  ```tsx
  <Toc aria-label="On this page" items={TOC_ITEMS} styles={s.toc} />
  // s.toc = { position: 'fixed', left: 24, top: '50%', transform: 'translateY(-50%)',
  //           display: { default: 'none', '@media (min-width: 768px)': 'block' } }
  // the doc's h2/h3: { scrollMarginTop: 96 }
  ```

### Visual differences to expect in before/after compares

- **SegmentedControl (`62b30ead`)**: active pill is flatter (shadcn Tabs look, no outer ring in
  light mode).
- **Checkbox (`aaab7acc`)**: a checked labeled row no longer takes a background fill (hover still
  highlights; the square and semibold label indicate checked).
- **Default brand (`a2000864`)**: `brand.accentForeground` is FF's `#171717` (was `#FFFFFF`).
- **Landing hero reveal (`6b328041`)**: the first section no longer runs scroll-leave
  (`reveal-leave` removed on the landing hero so `position: fixed` descendants stay pinned) and
  reveal animations use `animation-fill-mode: backwards` instead of `both`.
