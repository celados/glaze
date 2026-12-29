# UI SDK migration: pitfalls

Traps that reach a styled layer built on UI SDK, found by the pilots and their reviews
([plan §5.1](plan.md#51-knowledge)). Each says what goes wrong, how it shows, and what to do.
Read it before rebuilding a component; add to it when a pilot finds a new one.

## Styling

- **A component-local name inside `stylex.attrs(...)` fails the build.** The StyleX Babel plugin
  tries to evaluate `stylex.attrs` arguments, and a local arrow function, signal or variable
  there (`size() === 'wide' && s.wide`, `col === status() && s.x`) throws `Unsupported
  expression: Identifier` (or `VariableDeclarator`) with no code frame. Read the prop directly in
  the condition (`props.size === 'wide' && s.wide`), or carry the state on a `data-*`
  attribute and style it with `':is([data-x])'`.
- **Forward StyleX `style` as well as `class`, and never parse it.** A dynamic StyleX style
  (`stylex.create({ track: (w) => ({ width: w }) })`) yields a class _and_ inline custom
  properties. Forwarding only the class leaves the dynamic value unset (a `width` of `0px`).
  `stylex.attrs()` returns that style as CSS text, and splitting text on `;` truncates a value
  such as `url("data:image/svg+xml;base64,…")` (Popover's first helper did).
  Use `withStyleX(() => stylex.props(...), props)` from `src/stylex/compose.ts`:
  `stylex.props()` returns the style as an object, the helper merges it with the app's by key,
  keeps UI SDK's function-of-state forms and returns an object, so Solid updates single
  properties and leaves inline motion and UI SDK's popup position alone. Omit `class` and
  `style` from the props spread onto the part. Tests: `tests/storybook/style-merge.spec.ts`,
  `tests/storybook/switch.spec.ts` "a dynamic styles value reaches the track".
- **A text `style` is rewritten whole.** When an app passes `style` as text and it changes (with
  Glaze, also when a dynamic recipe's value changes), Solid sets `cssText`, which drops what UI
  SDK wrote inline: a popup loses its position until it is placed again. Recommend an object or
  a function returning one. The type stays upstream's (text is allowed) and nothing is parsed;
  `mergeStyle` in `src/stylex/compose.ts` warns once per page, or per server
  process, when text meets a recipe's inline properties. The warning is behind Solid's `DEV`,
  which is `undefined` in production builds, so it is not in them. Test:
  `tests/storybook/style-merge-text.spec.ts`.
- **Forced colors drop `box-shadow` and author colors.** A ring drawn with `box-shadow`
  vanishes, and two boxes that differ only by background become one color. Under
  `@media (forced-colors: active)` give the parts system colors (`Canvas`, `CanvasText`,
  `Highlight`, `HighlightText`, `GrayText`) and draw the focus ring and edges as outlines.
  StyleX resolves a top-level `@media` value below a pseudo-class branch: nest the forced
  value inside the `[data-checked]` (or other state) branch, or the state's own color wins and
  is then forced to `Canvas`. Test with Playwright's `test.use({ forcedColors: 'active' })`.
- **Lightning CSS rewrites `:dir(rtl)`** to a `:lang(...)` list under Glaze's targets, which a
  `dir="rtl"` attribute never matches. Select right to left with an ancestor `[dir="rtl"]`
  (`':is([dir="rtl"] *)'`). Settled: `src/vite.js` is not changed for it.
- **Lightning CSS 1.33 mis-minifies animations** when a build sets no targets
  ([decisions](decisions.md#known-and-open), parcel-bundler/lightningcss#1369): never pair the
  `animation` shorthand with `animation-timeline` (write name, duration, timing function and
  fill mode as longhands), never write `animation-timeline: none` beside a shorthand, and
  always name the animation in a shorthand (an unnamed one becomes `animation: none`). StyleX
  output is not affected; hand-written CSS is.
- **UI SDK makes `--available-height` and `--available-width` non-inheriting for the whole page.**
  Its first popup calls `CSS.registerProperty({ inherits: false })` for both (Popover docs, CSS
  variables). A Zag popup reads them below its positioner, where Zag sets them, so once a UI SDK
  popup is on the page a Zag Select, Combobox, menu or date-picker time list loses its max
  height and cannot scroll (found by the integration in the availability scheduler). The Zag
  popups hand the value down from the positioner as `--zag-available-height`, which their
  surfaces read (the shared popover surface reads `var(--available-height,
  var(--zag-available-height))`, UI SDK's own value first); it goes with the last Zag popup. A UI SDK part that needs the value below the
  popup copies it on the popup element, as UI SDK's docs say.
- **A ScrollArea's overflow and progress variables don't reach its children.** UI SDK
  registers `--scroll-area-overflow-{x,y}-{start,end}` and `--scroll-area-progress-{x,y}`
  with `inherits: false` and writes them on the root (ScrollArea docs, CSS variables). A fade,
  mask or progress bar on a child of the root (the viewport, a sibling `<div>`) that reads
  `var(--scroll-area-overflow-y-end, 0px)` gets the fallback: the fade is 0px tall and nothing
  warns. Declare `'--scroll-area-overflow-y-end': 'inherit'` in the same style. The sink's
  "Ten thousand tracks" lost its bottom fade this way, and with it the cover for the strip of
  not-yet-rendered rows that compositor scrolling shows for a frame on a fast scroll, so it
  looked like it flashed blank more than UI SDK's own sink (2026-12-09).
- **A closed Select list is still in the DOM, `hidden`.** UI SDK keeps it mounted after its
  first open, and from the start when rows are composed. Select only the open list
  (`[data-slot="select-content"]:not([hidden])`) and wait for a close on `hidden`, not on
  removal.
- **A dragged element needs `touch-action: none`.** Without it a finger drag is a pan, and the
  browser cancels the pointer before the drag starts (the bare Switch did). Test
  touch with CDP touch events (`Input.dispatchTouchEvent`) under `test.use({ hasTouch: true })`.
- **Tabs: the docs' `[data-activation-direction="none"] { transition: none }` makes the first
  move jump** (UI SDK 0.1.0-beta.1, [#532](https://github.com/vercel-labs/ui/issues/532) closed before beta.7).
  On the first selection after mount, that version wrote the
  indicator's `--active-tab-*` variables one task before `data-activation-direction` leaves
  `none`, so the new geometry lands while transitions are off: the first click or key press
  jumps (0 frames between start and end, automatic and manual, click and keys), every later one
  slides. Reproduction: raw `@ui-sdk/solid/tabs` with the docs' indicator CSS, click a tab once
  after load, sample `getBoundingClientRect()` per frame (a `MutationObserver` on the list shows
  the order: style first, the direction about 6ms later). Do not key any indicator rule on
  `data-activation-direction="none"`: the first placement does not slide without it, because the
  variables are unset before the first measurement and `auto` to a length is not interpolated
  (measured on mount and across hydration). Tests: `tests/storybook/tabs.spec.ts` "the first
  move included", "the first key press after mount travels too". Draft:
  [upstream/tabs-indicator-first-move.issue.md](upstream/tabs-indicator-first-move.issue.md).
- **A sheet is shown in place while UI SDK loads its sheet code** (UI SDK 0.1.0-beta.1). UI SDK
  imports its sheet module on demand; until it arrives the content is `data-open` and
  `data-presentation="sheet"`, not `hidden`, inside a viewport that is not yet a popover, so it
  renders in the page's flow at the trigger's width and pushes the page down (raw
  `@ui-sdk/solid/select`: 48px of shift for two rows). Production hits it when the sheet opens
  before the idle prefetch has finished; Storybook's dev server serves UI SDK unbundled
  (`optimizeDeps.exclude`), so there it happens on every first open and a test that measures
  the sheet right after `data-presentation="sheet"` reads the in-flow list (Select's sheet test
  failed 5/5 on dev only). Fixed in UI SDK 0.1.0-beta.7 (vercel-labs/ui#530): the content stays
  `hidden` until the sheet code has loaded, and Glaze's stand-in (`UPSTREAM-SHEET-PENDING`) is
  gone. A test still waits for the sheet to be visible, never for time. Test:
  `tests/storybook/select.spec.ts` "while its code loads". Draft:
  [upstream/sheet-shown-before-presented.issue.md](upstream/sheet-shown-before-presented.issue.md).
- **StyleX:** `stylex.when.*` only inline inside `stylex.create` (a module constant survives to
  runtime and throws); no `!fn()` inside a `stylex.attrs()` condition ("Unsupported
  expression: Identifier"); `:has(...)` as a plain pseudo string.

## Props and content

- **A Solid 2 setter returns what it set, and a UI SDK callback may read that.** A binder
  callback that returns `false` cancels its action; `onPress: () => setX(false)` makes
  `bindHold` reject every press, by pointer and by keyboard, with no warning. Write callbacks
  handed to UI SDK as blocks: `() => { setX(false) }`.
- **Content ownership is decided per part, not copied from Switch.** Switch withholds
  `children` because Glaze renders the thumb and the label comes through `label`. That is a
  decision about Switch's parts, not a template: a region the app fills (a dialog's body, a
  tab's panel) keeps `children`, while a row or trigger whose structure Glaze designs (a menu
  item, a tab's trigger) takes `label` and the other data props and no `children`. The three
  classes are in [conventions](conventions.md#5-content-ownership-per-part). Record a withheld
  key with its reason in `map/<name>.json`, and remember the styled layer has no free-form slot:
  free-form content is UI SDK's own parts, imported directly.
- **A pending controlled input rebuilds the app's component.** A component that reads a
  controlled prop in its body (upstream UI SDK's `usePrimitive` did, vercel-labs/ui#523) suspends
  the owner the app's component runs in when the value has not produced yet; it is rebuilt when
  the value arrives, subscribes again and never settles. It passes on the dev server and fails in
  a production build; a component that happens to sit inside a `<Show>` passes by accident. The
  repack Glaze installs gives every UI SDK root a scope of its own (`oncePending` is gone); a
  styled component must not reintroduce the read. Run `tests/storybook/pending-values` on the
  production build.
- **Glaze's own lint can encode the old layer.** `no-setter-callback` flagged a Solid setter
  passed point-free to an Ark `on…Change`, which took a details object. UI SDK passes the value
  first (`onCheckedChange={setX}` is its documented pattern), so the rule was deleted before
  1.0.0-beta.0; check a lint rule's premise against UI SDK's docs, not the old layer.
- **Composed rows cannot label a server-rendered select.** The trigger shows the value key
  until the rows mount on the client; pass `items` on the root (Select pilot, "Server HTML").
  The pilot's first pass converted the call sites' values but left their rows composed, so the
  studio and docs selects still rendered keys on the server; scan every call site for `items`.
- **UI SDK labels a Select's list by its trigger, which names it nothing.** An `aria-labelledby`
  that points at a combobox does not carry the combobox's own label, so the list is unnamed
  unless a `SelectLabel` names both. Glaze's `SelectContent` names it from the trigger
  ([draft](upstream/select-listbox-unnamed.issue.md)); a new list component checks its own.
- **A JSX-valued prop is read once.** `children`, and any data prop typed `JSX.Element`
  (`TableEmpty`'s `action`, a header's `meta`), is a getter that builds its JSX again on each
  read. `<Show when={props.action}>{props.action}</Show>` reads it twice: the `when` copy claims
  the server's nodes and is dropped, the body copy finds none ("Hydration key miss") and stays
  detached, so the control is dead after hydration. Use the `Show` callback
  (`{(action) => action()}`), `children(() => props.x)`, or one read into a local in a render
  function. A copy drawn twice on purpose (a ghost label, a marquee's loop) is fine: both reads
  are inserted, on the server and the client alike. Each case has a fixture in
  `tests/ssr/hydration`; the render-function ternary
  `typeof props.children === 'function' ? props.children(state) : props.children` (NavigationMenu's
  panel lost its links this way) fails `scripts/lint-children-read-once.mjs`.
- **Children read before a provider exist under the outer owner.** Reading `props.children`
  into a local and placing it inside `<SurfaceProvider>` (or any context) builds the children
  first, so a nested part reads the outer value: a dialog opened in a dialog took the page's
  surface level, not the panel's. Read children inside the provider's JSX; a raised part uses
  `SurfaceContent` (`src/components/surface.tsx`). Test: `tests/storybook/dialog.spec.ts`
  "Nested: the inner panel rises above the outer one".
- **A controller write carries no event.** UI SDK's `imperative` reason lists no event, so
  `controller.setValue(x, { event })` warns that the vocabulary doesn't list it (InputMessage's
  suggestion pick and history recall did). Call it without one.

## Tests

- **A leak check is meaningful on the production build only.** Storybook's dev server keeps
  every unmounted story's DOM alive (Solid's dev registries), so `detachedElements` reads a
  leak that is not there. Call `skipOnDevServer(page)` first; CI runs the built Storybook.
- **A leak test must not hold element handles.** A Playwright handle keeps its node alive and
  reads as a leak: `locator.elementHandle()`, `page.$()`, and a `page.waitForFunction` whose
  predicate returns the element (it becomes a JSHandle). Return a boolean; locators resolve
  per call and keep nothing. Select on `data-slot`, since Solid keeps one detached copy of
  each JSX template, which a bare tag selector matches.
- **Loading UI SDK's test kit can bundle a second `@ui-sdk/core`.** The condition: Vite's
  dependency optimizer (`optimizeDeps`) pre-bundles `@ui-sdk/core/testing` (found late,
  through a dynamic `import()`) while the `@ui-sdk/solid/*` parts reach core another way
  (served unbundled, or bundled in an earlier optimizer pass). The test kit then carries its
  own copy of core's kernel, and parts throw `Cannot read properties of undefined (reading
  'writes')`. Storybook excludes `@ui-sdk/*` from `optimizeDeps` (`.storybook/vite.config.ts`).
  Suspected for consumers that pre-bundle UI SDK and load the test kit in the same dev
  server; not reproduced outside Storybook.
- **`checkPattern` has known defects; scope them, never work around them.**
  `checkPattern('switch')` ignores `aria-readonly` (it demands that Space change a read-only
  switch), and `checkPattern('dialog')` treats a focus trap as modal and demands `aria-modal` on
  `modal="trap-focus"`, which keeps the page usable (UI SDK 0.1.0-beta.1). Each contract records
  the defect as a known problem scoped to one rule, version and story (`KnownProblem` in
  `tests/conformance/contract.ts`) and asserts the documented behavior in its own scenario.
  Upstream drafts: [read-only switch](upstream/checkpattern-readonly-switch.issue.md),
  [trap-focus](upstream/checkpattern-trap-focus-aria-modal.issue.md),
  [a combobox's popup listbox](upstream/checkpattern-listbox-tab-stop.issue.md). Not every
  checker complaint is a checker defect: where UI SDK chose another model than the pattern
  (Select moves real focus instead of `aria-activedescendant`), it is an accepted upstream
  deviation, recorded in decisions.md with no draft ([conventions §8](conventions.md#8-tests)).
- **A role target with an empty name matches anything.** Playwright ignores `name: ''`, so
  `getByRole('listbox', { name: '' })` finds an unnamed listbox and a named one alike; the Select
  contract asserted an "empty name" that way while the list was unnamed. The conformance runner
  now rejects a role target without a name: name the element, or fix it so it has one.
- **Without its provider, a Solid 2 context throws.** `useContext` of a context created with no
  default throws `ContextNotFoundError` when no provider is above. An experiment that removes a
  styled root's provider to see whether something else shields it breaks the parts first (the
  first `oncePending` review read that error as a pending failure). Give the context a default in
  the experiment, or keep the provider and remove something else.
- **`loop={false}` is excluded from `checkPattern('tabs')` as a configuration, not a defect.**
  The checker's wrapping check assumes the APG's looping arrows; `loop={false}` is a documented
  UI SDK option that stops them at the ends, so the checker flags it correctly for what it
  checks. Such a story is left out of the contract's `pattern.stories` (with a comment) and its
  own scenario asserts the stopping arrows; it is not a `known` problem and no upstream draft
  is written for it (Tabs' `Keyboard` story).
- **A popup must be open, visible and focused before `checkPattern`.** Give the pattern story
  `setup` steps (click the trigger) and the `focus` the popup lands on. A wait on motion alone
  is not enough: UI SDK's sheet carries `data-open` while it is still `hidden`, nothing animates
  on a hidden element, and the checker then reported "has no open dialog" about one run in three.
  The shared runner waits for visibility, then focus, then motion (`waitForPopup`), and runs the
  checker once: it presses keys, so a retry starts from another state.
