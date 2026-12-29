# ui-sdk capability map and harness inventory (Solid adapter focus)

The repo is vercel-labs/ui at `…/scratchpad/vui/repo`, HEAD `de…` plus 6 commits after the `@ui-sdk/*@0.1.0-beta.1` tag. I fetched history to 446 commits. Everything below was read from source or docs. "Not found" means I searched and found nothing.

## 1. Layer model

**Kernel and core** (`packages/core/src/foundation/kernel/`). `definePrimitive` (`primitive.ts`, `primitive-types.ts`) takes `{ name, options, state, live, sync, api, slots, agent }`.

- `options` and each slot's `props` are schemas of kinds: `string | number | boolean | list | value | callback | action | id | key`, plus `{ kind, from: "item", required }`.
- `state(options)` gives the initial state. `sync(options)` maps controlled options onto state.
- `api(ctx)` uses `createChange(ctx)`, which calls `on<Key>Change` with details and skips the write when controlled or canceled.
- A slot has `attrs(state, ctx)`, `press`, `on`, `bind(el, part) → cleanup`, `present`, `state` and `selects`. A role is declared on the slot, never in `attrs`.

**Core exports** (`@ui-sdk/core`, `src/index.ts`, grouped by folder).

- Kernel: `definePrimitive`, `createChange`, `createCommit`, `dispatch`, `createController`, `createUndoStack`, `selects`, `live`, `direct`, `elements`, `idPart`, `openAttrs`, `checkedAttrs`, `isDismissal`, `isComposing`, `sourceOf`, `isFocusFromKeyboard`, `settleDraft`, `css`.
- Platform: `isRTL`, `position`, `bindLayer`, `bindPersistentLayer`, `announce`, `prepareAnnouncements`, `bindViewport`, `bindAvoidKeyboard`, `supportsTopLayer`, `formatShortcut`, `ariaKeyshortcuts`, `matchesShortcut`.
- Focus: `createRovingFocus`, `createGridFocus` (`byCell`), `createFocusRecovery`, `keepFocus`, `nearestInDirection`, `spatialMove`.
- Selection and lists: `createSelection`, `createCellRange`, `createLasso`, `createListbox`, `createTreeCollection` (`treeDataNodes`, `treeFromPaths`, `visibleTreeRows`, `toggleTreeChecked`, `treeCheckedStates`), `createVirtualizer`, `createStickToBottom`, `bindScrollPicker`, `createInlineEdit`, `createTypeahead`, `labelOf`.
- Drag and direct manipulation: `createReorder`, `createTreeReorder`, `bindDrag`, `createAutoScroll`, `bindDragPreview`, `createTransfer`, `createMove`, `createResize`, `createPreview`, `createArea`, `createSpans`, `createSwipeActions`, `bindHold`, `bindRepeat`.
- Canvas: `createViewport`, `createConnect`.
- Motion and disclosure: `animateIn`, `animateOut`, `bindPanel`, `bindFindable`, `hiddenAttrs`, `supportsHiddenUntilFound`.
- Popups: `createPopup`, `popupState`, and the slot factories `popupTrigger|Content|Backdrop|Arrow|Close|Title|Description|Viewport|Slots`.
- Text, locale, history and preferences: `pageLocale`, `toLocale`, `userLocale`, `createInputHistory`, `createPointerKind`, `createColorScheme`, `createPreference`, `preferencesScript`, `createLocalStorage|SessionStorage|CookieStorage`.
- Entries: one per component, plus `./date`, `./number`, `./color`, `./image`, `./text-match`, `./async-options`, `./shortcuts`, `./overlays`, `./agent`, `./observe`, `./history`, `./gesture`, `./renderer`, `./testing`, `./web.css`.
- `./renderer` is a checked adapter-only list. `./internal/*` resolves only inside the repo, and a lint forbids renderers from importing it.

**Adapters** (`packages/solid/src/use-primitive.tsx`, 1280 lines; re-exported from `./primitive`).

- `createParts(primitive, tags)` returns `Root` plus one PascalCase part per tagged slot. Unlisted slots are not rendered.
- `usePrimitive(primitive, () => options)` returns `PrimitiveHandle { primitive, instance, state, api, present(slot, props?), slot(slot, props?, user?) }`.
- `usePart(handleOrPrimitive, slot, () => slotProps, userProps, tag)` renders one part. Given the primitive, it finds the nearest instance by context.
- Also exported: `PartProps<Tag, State>`, `RenderProp<State>`, `PartComponent`, `GenericPartComponent`, `Parts`.
- Used internally: `providePrimitive`, `renderStatic`, `renderAs`, `useAround`, `useNearest`, `useHandle`, `callHandler`, `toSolidProps`.
- `popup.tsx` exports `popupPart`, `renderPopup`, `sheetViewport`, `usePopupContainer`, `useControllerEntry` and `useControllerTarget`. Of these, only `createParts`, `usePart` and `usePrimitive` are public (the `./primitive` entry). The other adapter helpers are repo-internal.

**Components** (`packages/solid/src/<name>.tsx`). Each is a hand-written or `createParts`-generated set of parts over a core primitive. The package `index.ts` also re-exports everything, so Solid has a root entry (the contributing docs say React has none).

**How a consumer builds things**

- **(a) Styled wrapper over a package component.** The only documented route is `render`, plus `class`, `style` and `children` as functions of state. There is no styled layer in the repo and no design-system guide. I found only "Wrap ours and add behavior from outside" in `packages/core/skills/ui-sdk/references/create-component.md`: render their Input inside your root slot and drive it through its public controller. A wrapper is a plain Solid component that spreads `PartProps<"button", MenuItemState> & MenuItemProps` onto the part. Types come from `PartProps`, `RenderProp`, `<Part>State` and `<Part>Props`.
- **(b) New component from behaviors.** Write `definePrimitive`, then call `createParts(prim, { root: "div", item: "div" })` from `@ui-sdk/solid/primitive`. Write a custom root with `usePrimitive` plus `usePart(handle, "root", …)`, and a custom child with `usePart(prim, "star", () => ({ value }), omit(props, "value"), "button")` (`docs/custom-parts.md`). Popup components copy Popover and use `createPopup`, `createOpenSteps` and `popupState`.

**Solid props shape**

- Controlled and uncontrolled: `x`, `defaultX`, `onXChange(next, details)`. Keys are `open`, `value`, `checked`, `pressed`.
  - Nothing selected is `null`, never `undefined`, because `undefined` means uncontrolled.
  - Single value is `T | null`; `multiple` makes it `T[]`.
  - `Select<T, Multiple>` and `Tabs<T>` are generic.
  - Accordion and Toggle Group always use arrays.
  - Dev warnings fire for both `x` and `defaultX`, and for switching between controlled and uncontrolled.
- Callbacks:
  - The new value comes first. Details are always a named type: `ChangeDetails<Reason> = { reason, event?, source, cancel(), readonly canceled }`.
  - `source` is `mouse | touch | pen | keyboard | virtual | programmatic | agent`.
  - Callbacks are synchronous. `cancel()` blocks the change. Controlled components ignore `cancel()`.
  - Action handlers (`onSelect`, `onAction`, `Button onClick`) may return a Promise, which sets `data-pending` and `aria-busy`.
  - Collection-root callbacks add the item to the details: `(checked, details & { value })`.
- `onOpenChangeComplete(open)` runs after animation. `debug` logs changes.
- `class` is used, not `className`. `children` and `style` may be functions of state.
- `render(props, state) => JSX` is function-only. There is no `as`, no `asChild`, no element form.
  - The props are a Proxy that can be spread onto your element.
  - Your handlers run first, as a function or `[handler, data]`. `preventDefault()` skips the built-in handler.
  - This only covers events a slot's `on` map handles. Listeners core adds in `bind` (such as `bindHold`) run before Solid's delegated handlers.
- Refs: a user `ref` becomes `[userRef, bind]`. Solid never calls a ref with null, so unbinding happens in `onCleanup`. A disconnected element binds after the flush inserts it, and while hydrating binds after `hydrate()`.
- Attribute precedence:
  - Slot attributes win. Classes and styles combine, with the part's style properties winning. User handlers run first.
  - The author wins for `id`, `aria-label`, `aria-labelledby`, `aria-description`, `title`, `autocomplete`, `autocapitalize`, `autocorrect`, `spellcheck`, `inputmode` (`yieldToAuthor`).
  - `role`, `tabindex`, `aria-controls`, `aria-activedescendant`, `aria-describedby`, state attributes and `data-slot` stay the part's.

**External state access**

- `create<Name>Controller()` is exported by every stateful component, e.g. `createMenuController`, `createPopoverController<Payload>`, `createSelectController<T, Multiple>`.
  - Pass it as `controller={c}` on the root. A Trigger also takes `controller` and `payload`, so it can sit outside the root.
  - Methods: `getX()` or `isX()`, `setX(v, { reason, event })`, verbs (`open`, `close`, `toggle`, `select`, `clear`), `focus()`.
  - Every write returns boolean. A popup's `open({ payload, anchor, reason, signal })` returns a Promise that resolves once with `{ reason, source, returnValue? }` and never rejects.
  - Reads return `undefined` on the server and before mount, and are not reactive. You must mirror state into a signal via the `x` and `onXChange` props.
- There are no public `use<Component>()` hooks. The api guide says "Component contexts stay internal." Parts find the root through Solid context (`scopeOf(primitive)`), not an exposed hook.
- Public Solid hooks that exist: `useFieldControl`, `usePreference`, `useShortcut`, `useShortcutHint`, `useAsyncOptions`.
- Reading from outside a popup is `controller.getPayload()`, or content `children` as `(state) => …` where `state.payload` is available.
- Other state surfaces: `data-*` attributes, and the `PrimitiveHandle` (`handle.state`, `handle.api`) when you write your own parts.

## 2. Styling, state hooks, motion

**Attributes.** Every part has `data-slot="<component>-<slot>"` (root suffix dropped in #381). State is boolean presence attributes with `""` as the value, and there is no `data-state`.

- Open and closed: `data-open`, `data-closed`.
- Checked: `data-checked`, `data-unchecked`, `data-indeterminate`.
- Other single states: `data-pressed`, `data-selected`, `data-highlighted`, `data-disabled`, `data-readonly`, `data-required`, `data-invalid`, `data-valid`, `data-focused`, `data-pending`.
- Animation: `data-starting-style`, `data-ending-style`.
- Layout: `data-orientation`, `data-side`, `data-align`, `data-arrow-clamped`, `data-nested`.
- `data-modality="keyboard|pointer"` on every popup content, as a live attribute. Style highlighted items through it, since virtual focus never matches `:focus-visible`.
- Docs tables `DataAttributes` and `CssVariables` are generated by grepping `setAttribute("data-…")` and `setProperty("--…")` in core.

**CSS variables.**

- Unprefixed, shared by popups: `--anchor-width`, `--anchor-height`, `--available-width`, `--available-height`, `--transform-origin`, `--arrow-offset`. The two `--available-*` are registered non-inherited.
- Per component: `--accordion-panel-height`, `--active-tab-width`, `--drawer-stack`, `--scrollbar-width`, `--sheet-backdrop` and others.

**`web.css`** (`packages/core/src/web.css`, 3378 lines, optional).

- Everything sits in `@layer ui-sdk`, and the page declares `@layer ui-sdk;` first.
- It defines `--ui-*` tokens (background, foreground, muted, border, input, primary, destructive, ring, overlay, shadow, radius, spacing, font-size, font-family, and `--ui-icon-*` data-URI icons) with `light-dark()` colors.
- It contains some structural rules, such as `[data-slot][hidden]:not([hidden="until-found"]) { display: none }`.
- Separately from `web.css`, core injects its own small CSS at runtime via `writeStyle` (`platform/style.ts`; callers include `item-icon`, `modal`, `popup`, `sheet-presentation`, toast, resizable, token-input).
  - It uses adopted sheets, unless the `<meta property="csp-nonce">` tag carries a nonce, in which case it writes a `<style nonce>`.
  - Server HTML has none of it until hydration.

**Presence (enter and exit).** Implemented in `foundation/motion/presence.ts` and `popups/popup.ts`.

- `animateIn(el)` sets `data-starting-style` for the first frame. It also finishes a running transition first, so an already-shown element does not jump.
- On close, `writeOpen(el, false)` writes `data-closed` early. Then `animateOut(el, done)` sets `data-ending-style` and `inert`, and waits for `getAnimations({ subtree: true })` to settle.
  - It also waits on the element's `::backdrop` duration, and has a timeout fallback of `max(computed duration, remaining) + 50` ms.
  - Then it sets `mounted=false`, hides, and runs `onOpenChangeComplete`.
- Exit CSS goes on `data-ending-style`, not `data-closed`, because `data-closed` does not hold the element.
- State exposes `open` (false while animating out) but not `mounted`. Content state is `{ open, modal, presentation, payload }`.
- A consumer-owned JS presence layer has no hook:
  - There is no `present`, `unmountOnExit`, `lazyMount` or `onExitComplete` prop.
  - WAAPI animations are awaited automatically. rAF or JS-driven animations are invisible to `getAnimations()`, so unmount does not wait for them. The only fallback is the CSS-duration timeout.
  - `keepMounted` (on Popover, Select and Dialog content, and the Dialog backdrop) keeps content in the DOM while closed. It gets `hidden` only when `!state.mounted`.
    - Its JSDoc says it exists "for animation libraries that drive the exit from state". Tooltip content is always kept mounted.
    - You drive animation from `state.open` and the starting/ending attributes. Even then `mounted` still flips after core's own `animateOut` finishes.
  - Closed popup parts render nothing (`<Show when={popup.present(slot)}>` inside `popupPart`).
- Other motion: gesture physics in `foundation/motion` (spring, velocity, rubber-band, snap-points), exported as `@ui-sdk/solid/gesture`.

## 3. Popups

**Top layer.** `popover="manual"` is set in `bind`, never in `attrs`, so server-rendered open content is visible before JS. `showPopover()` has a z-index fallback. A popup renders in place, with no Portal or Positioner part.

**Positioning.** Pure `computePlacement` plus `position(anchor, el, opts)`, in `platform/position.ts`.

- Props (`PositionProps`) on content: `side` (`top|bottom|left|right|start|end`), `align`, `sideOffset` (default 4), `alignOffset`, `collisionPadding`, `arrowPadding`, `anchor`.
- `anchor` accepts an element, a CSS selector, a `{x,y}` point, or anything with `getBoundingClientRect()`, and is re-read on every check. A controller's `open({ anchor })` overrides it per open.
- Behavior: flips to the opposite side only (never perpendicular), then shifts along the anchor. It swaps for RTL.
- Writes `data-side`, `data-align` and the `--*` variables listed above. There is no `data-anchor-hidden`, and a clipped anchor does not hide the popup (decisions.md "Known and open").
- Placement runs synchronously on bind, then every animation frame while something moves, then sleeps and wakes on scroll, resize, DOM changes and animation starts, with a 500 ms slow check.
- Select has `alignItemWithTrigger`. Arrows: `Arrow` part, or `--arrow-offset` with a `::before`.
- Also: `Backdrop` part, `::backdrop` styling, `data-modality`.

**Portals and containers.** Each root popup content part takes `container` (Element, DocumentFragment or null). `portalTarget(container)` returns the container, else `document.body` if there is no top layer, else null to render in place. Nested popups inherit via `InheritedContainer` context. Submenus and nested popups never portal. Containers work for iframes and shadow roots.

**Nested layers.** `pushLayer` in `platform/layers.ts`. The parent is `findLayer(trigger)` unless a component passes `parent` (submenus do). A layer that is animating out lets presses through. A modal layer swallows backdrop presses.

**Modal.** `modal: boolean | "pointer" | "trap-focus"`, mapped by `modalTriple()` into `{ consumeOutsidePress, trapFocus, inertAndLock }`.

- Inert: `inertOutside(keep)` keeps live regions live, crosses shadow roots, and releases when the close starts.
- Scroll lock: `lockScroll()` picks `html` or `body`, uses `scrollbar-gutter` and writes `--scrollbar-width`, is reference-counted and restores per property, and guards iOS touch moves. It never uses `position: fixed`.
- Tab modes (`close | flow | trap | native`) and blur modes (`always | iframe | never`) come from presets: `menu`, `select`, `combobox`, `popover`, `dialog`, `tooltip`, `hoverCard`.

**Dismissal customisation.**

- `dismissible={false}` plus `onDismissAttempt({ reason, event })` on Popover, Menu, Select, Combobox, Autocomplete, Trigger Menu, Dialog, Alert Dialog and Drawer.
- Reason vocabulary: `escape-key`, `outside-press`, `focus-out`, `window-blur`, `back`, `swipe`. `isDismissal(reason)` groups them.
- Tooltip and Hover Card never take it (WCAG 1.4.13).
- Per-reason cancel works through `onOpenChange` details.
- Focus handling: `initialFocus` (`auto|content|none|selector|element|()=>el`) and `finalFocus`. A focus-return chain is looked up at close time: `finalFocus`, trigger, previously focused element, parent popup's trigger, nearest surviving element. A `"later"` mode handles presses on empty space.
- Built in: `method="dialog"` forms, `bindPersistentLayer`, Escape skipping IME composition, outside press decided at pointerdown and never on a scrollbar.
- `presentation: "auto"|"sheet"|<default>` turns Menu, Popover, Dialog, Select, Combobox and Autocomplete into a lazily loaded swipeable sheet (`import()`).
- Payloads and several triggers per root are supported. `open({payload})` on an open popup replaces the payload.

## 4. Forms, RTL, SSR, ids, i18n, CSP

**Forms** (`foundation/forms/form.ts`, `docs/forms.md`).

- React, Vue, Svelte and Solid render a visually hidden native input that is in the server HTML, so forms submit before hydration.
- Props: `name`, `form`, `required`, `readOnly`, `disabled`, `value` (the submitted value). They add `data-readonly` and `data-required`.
- Form reset goes through `onXChange` with reason `reset`.
- `<fieldset disabled>` and the `form=""` attribute are honored.
- `Field` is deliberately small. It has no Form component, no validate, dirty or touched state, and never calls `setCustomValidity`. It uses native validity and a three-way `invalid`. Parts: `Field`, `FieldLabel`, `FieldDescription`, `FieldError`, `FieldControl`, `FieldSet`, `FieldLegend`, `FieldGroup`.

**RTL.** No provider and no `dir` prop. `isRTL(el)` reads computed style. Arrows swap, and `start`/`end` sides swap. `checkDirection` tests this.

**SSR and hydration.**

- Attributes (`attrs()`) must be pure and SSR-safe. `checkServer` verifies that creation reads no DOM, clock or randomness.
- Ids come from `createUniqueId()` (prefixed `ui-sdk-`), stable across server and client.
- Author ids win through `takeOwnId`, so later parts point at them from their first render. A `Field` label rendered before a control with your id uses the generated id until bind.
- Solid binds after `hydrate()` via `onSettled`, and `provided()` forces document-order rendering on the server.
- Platform-specific output (shortcut glyphs) starts neutral and updates in a microtask.
- Opening a modal before hydration makes not-yet-hydrated markup inert (a pitfall).
- Server markup shows a composed Select's value key until mount.
- `Preferences` renders an inline script for pre-hydration `data-*` attributes (`createPreference`, `createCookieStorage` with a request cookie).

**i18n.**

- `pageLocale(el)`, `userLocale()`, `toLocale()`. The default is `"en-US"` until bind, so server markup never depends on the server's language. `Intl` is used for dates, numbers and collation.
- Some strings (such as the pending announcement "Loading") are localizable. I did not find a generic message or translation catalog. Treat that as "not found".

**CSP.** `<meta property="csp-nonce" nonce>` for nonced `<style>`. With no nonce, adopted sheets are used. Solid's `renderToString` takes `{ nonce }`. Server HTML needs `style-src-attr 'unsafe-inline'` for hidden-input style attributes. Core dev code is excluded from production via the `#dev` conditional import.

## 5. Testing kit (`@ui-sdk/core/testing`)

Exports, from `src/testing.ts`:

- `mount(primitive, options, markup)`
- `checkPattern(root, pattern)`
- `checkDirection(primitive, options, markup)`
- `checkServer(primitive, options, markup)`
- `partAttrs`, `partState`, `partPresent`
- `setPlatform`

**`mount`.** A framework-less DOM mount of a primitive from markup like `<root><step value="a">A</step></root>`.

- Tags named after slots become parts, and attributes become part props.
- Returns `root`, `part(slot, key?)`, `state`, `api`, `changes`, an observed-changes list, `announced` (what a screen reader would read), `keys(...names)`, `type`, `click`, `drag`, `hover`, `settle()`, `unmount()`, plus setOptions and setProps for repo tests.
- It stubs popover and animation APIs itself. A non-present part stays as a detached node.

**`checkPattern`.** Async, and throws one error that lists every problem. It checks roles, required states, names, id references and one tab stop per composite. It then drives keys from the focused element, swapping arrows by `aria-orientation` and direction, with typeahead, Escape, Enter and Space. After every key, focus must not fall to the body or land in `aria-hidden` or `inert` content.

- Patterns (15): `listbox`, `menu`, `menubar`, `tabs`, `radio-group`, `toolbar`, `tree`, `dialog`, `alertdialog`, `disclosure`, `accordion`, `combobox`, `slider`, `switch`, `checkbox`.
- It is stricter than the APG: Home and End are required in listbox, tabs and toolbar; a modal dialog needs `aria-modal`; a tablist needs a name.
- Marked `@experimental`.

**`checkDirection`.** Mounts in `ltr` and `rtl`, presses the horizontal arrows, and compares the focus and state outcomes. It also fails if the arrows do nothing.

**`checkServer`.** Checks the primitive renders under a DOM, clock and randomness block, and that part attributes read only state.

**Running it.**

- Vitest in jsdom for core and adapter tests. `globalThis.__UI_SDK_STRICT__ = true` makes dev warnings fail tests.
- `packages/solid/vitest.config.ts` has two projects: `dom` (jsdom, `@solidjs/vite-plugin`) and `ssr` (node, `solid({ ssr: true })`, files `*-ssr.test.tsx`).
- `packages/solid/test/` has about 56 files, including `diagnostics.test.tsx`, which fails on any Solid dev diagnostic code except the allowed ones. A skills doc recipe covers the jsdom stubs and WebMCP mock.

**Playwright tiers** (`tests/README.md`, `tests/playwright.config.ts`).

| Kind          | Files and notes                                                                                                                                                                                                                                                                    |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Behavior      | `specs/<name>.spec.ts`. Projects: `react`, `vue`, `web`, `svelte`, `solid`, `solid-data`, `solid-ssr`, plus `*-portal` and `*-sheet`. A spec whose fixture is missing skips.                                                                                                       |
| A11y          | `*.a11y.spec.ts`: axe in each state, `toMatchAriaSnapshot`, and `checkPattern` on the fixture.                                                                                                                                                                                     |
| Screen reader | `*.sr.spec.ts`: `@guidepup/virtual-screen-reader` phrase logs.                                                                                                                                                                                                                     |
| RTL           | `*.rtl.spec.ts`: `?dir=rtl`.                                                                                                                                                                                                                                                       |
| SSR           | `*.ssr.spec.ts`: render to a string, hydrate, and assert `window.__hydrationErrors` is empty.                                                                                                                                                                                      |
| Render        | `*.render.spec.ts`: `render`, `as` and `as-child` variants.                                                                                                                                                                                                                        |
| Enhancements  | `@enhancement` tag, for behavior past the pattern.                                                                                                                                                                                                                                 |
| Kitchen sink  | One page of every variant, failing on console errors.                                                                                                                                                                                                                              |
| Count gates   | `*.counts.spec.ts`: exact counts of renders, subscriptions, DOM calls (`compareDocumentPosition`, `getBoundingClientRect` and others, by wrapping prototypes), attribute writes and frames, against `tests/perf/budgets.ts`. Run on `react`, `vue`, `web` only, so Solid has none. |
| Leaks         | `leaks.spec.ts`, Chromium only, via CDP: 200 open/close, 200 mount/unmount, and unmount while open. Listeners, rAFs, layers, detached `[data-slot]` and heap must return to baseline. Includes Solid projects.                                                                     |
| One-offs      | virtualized, payload, motion, scrub and others.                                                                                                                                                                                                                                    |

- Engines: WebKit and Firefox run `web` only.
- CI tiers: `affected` (PR), `affected-engines`, `engines`, `main`, `nightly`, `full` (weekly). `scripts/affected-specs.mjs` plans specs from the changed-module import graph and sizes the runners.
- Other gates:
  - `scripts/check-coverage.mjs` requires every component to have base, a11y, rtl and ssr specs, fixtures in all five frameworks, leak-fixture entry, a core unit test, docs and a docs spec. Exemptions go in `tests/coverage-exemptions.json`.
  - `pnpm docs:perf --check` requires the perf catalog to match budgets.
  - `pnpm test:docs` (nightly) renders every example in every framework.
- Gate commands: `pnpm lint`, `lint:idioms`, `format`, `typecheck`, `--filter <pkg> test`, `--filter examples build`, `check:packages --build`, `test:pr [--engines]`, `test:sweep`, `size [--strict|--update]`.
  - AGENTS.md says to run every Playwright or vitest command through `scripts/test-slot.sh`, which holds one of two machine-wide slots (`UI_SDK_TEST_SLOTS`).
  - Every server command sets its own port (`PLAYGROUND_PORT`, `DOCS_PORT`). Check exit codes, not grep.

## 6. Agent API (`@ui-sdk/core/agent`, `@ui-sdk/solid/agent`)

`createAgent({ allow })` returns `snapshot()`, `act({ steps })` and `query({ text, within, kind })`.

- `snapshot()` lists live ui-sdk components, each as `AgentComponent { ref, component, label, row, state…, items, text, buttons, pending, error, confirm, offPage, source, actions[] }`. It sees only ui-sdk components, via a registry shared with `./observe` that hears instances through the kernel's `watchers`.
- `act` steps are `{ ref|label, action, args }`, run through the component's own api. Changes report `source: "agent"` in `on<Key>Change` details, so `cancel()` can refuse them. `press` with a button's text presses buttons or items.
- Other exports: `agentTools` (names and JSON Schemas for three tools), `registerTools` (WebMCP via `document.modelContext.registerTool`).
- Primitives declare `agent: { actions, closed, items, reveals, shown, secret }`.
- App marks: `data-agent-confirm` (needs `allow`), `data-agent-secret`, `data-agent-hidden`.
- Dev builds report `source` from `data-review-loc` attributes.

**Driving app-level tests.**

- After mount, `await agent.act({ steps: [{ ref: "Project name", action: "setValue", args: ["x"] }] })`, then assert on `agent.snapshot()`.
- This runs in a browser or jsdom with no coordinates or selectors, so it checks wiring (names, callbacks, `source === "agent"`) rather than DOM details.
- It is limited to ui-sdk parts. A plain `<button>` or `<input>` is invisible to it. The skill (`references/agent-ready.md`) mandates one agent test per interface (the testing skill says to use it as the wiring check).
- The checklist says every control needs a unique accessible name.
- `packages/core/test/agent*.test.ts` and `observe` are the examples.

## 7. Harness inventory worth copying

**AGENTS.md** (root, about 45 lines). It is a router to `contributing/README.md` and `tests/README.md`, with 7 hard rules:

- Zero runtime dependencies.
- One shape everywhere: `render`, never `as`.
- Discuss API changes first.
- Conventional commits with a lowercase subject.
- Code standard: no return-type annotations, inline types, named exports listed at the end.
- Comments are rare: 3 lines maximum, and only why. No JSDoc on app code.
- Finish with unslop. Run tests through `test-slot.sh`, and check exit codes.

**`.agents/skills/`** (4, plain Markdown; `.claude/skills` is a symlink to it). All are marked `internal: true` so `npx skills add` does not offer them.

- `ui-sdk-write-code` (6 steps):
  1. Find the "twin" file in a table and copy its shape.
  2. Load the framework expert's `knowledge.md` and `decisions.md`.
  3. Write by the code rules.
  4. Run the gates.
  5. Read the diff cold, as that framework's expert.
  6. Run unslop.
- `ui-sdk-unslop`: removes restating comments, filler JSDoc, banners, hedge words, impossible-case checks, one-caller helpers and vague names.
  - Behavior must not change. If a pattern appears in 3 or more files, it proposes a lint rule.
- `ui-sdk-expert-review`: runs `node scripts/expert-scope.mjs --json` to find which experts a diff reaches.
  - Core, specs and the playground reach every expert.
  - It runs eslint first, spawns one `<framework>-expert` agent per framework in parallel with the prompt "Review mode. Scope… Don't report anything decisions.md lists", then merges one table.
  - After triage, each finding is fixed now, added as a Known-and-open line in `decisions.md`, or added as Settled. `Last reviewed: <sha>` is then advanced.
- `ui-sdk-write-docs`.

**Experts** (`.agents/experts/<react|vue|svelte|solid|web>/`; loaded as named subagents via `.claude/agents/<fw>-expert.md`, which has `model: opus` and one line, "Read expert.md and follow it"). The triad:

- `expert.md`: persona and a "read before every task" list. Two modes: Question, and Review (every finding must be proven by a throwaway test or measurement, else "Suspected"). Read-only unless told to fix.
- `knowledge.md`: pinned framework facts (the Solid file has a Solid 1 vs Solid 2 table, ownership and cleanup, and SSR and hydration notes), how the adapter is built, and a review checklist. The expert is told to trust it over memory.
- `decisions.md`: Settled items that must never be re-raised, Known and open items, Revisit items, and a "Last reviewed" PR range. Dated with PR numbers.

**Lint stack.**

- `eslint.config.mjs` (65 lines) applies framework plugins per glob: `eslint-plugin-solid` on `packages/solid/src/**`, react-hooks, vue and svelte. `eslint-suppressions.json` (4.8 KB) is a debt ledger: fix one, then run `--prune-suppressions`.
- `scripts/check-code.mjs` (1312 lines) has these custom rules:
  - `return-type` (with `--fix`), `popup-steps`, `drag-session`, `slot-roles`.
  - `import-layers` (core imports downward only, with per-folder `index.ts` allow-lists).
  - `public-docs` (JSDoc on every public export), `public-docs-pages` (named on a docs page), `name-only-docs` (JSDoc must say more than the name), `stability` (`@stable` or `@experimental`).
  - `exports-at-end`, `renderer-imports`, `public-names` (`define*`, `create*`, `bind*`, `is*`, `*Attrs`, `register*` naming), `internal-exports`, `nuxt-imports`.
  - `api-files`, `named-api`, `entry-types` (each adapter entry re-exports exactly core's types for that entry).
- `check-comments.mjs`: comment-length (3 lines maximum, on the branch diff) and example-comments (none allowed).
- `check-braces.mjs` (`--fix`), `check-type-imports.mjs`, `check-coverage.mjs`.

**Scripts.**

- `test-slot.sh`: machine-wide semaphore for parallel agent sessions.
- `affected-specs.mjs`: graph-based test selection, CI shard sizing, `--engines` and `--all`.
- `expert-scope.mjs`.
- `check-packages.mjs`: packs every package as published, installs into a scratch app, runs strict `skipLibCheck:false` typechecks per entry, and bans `@ui-sdk/core/internal/*` in declarations.
- `size.mjs`: gzip budgets per entry against `size-budget.json`. Rows include `(lazy)` and `(perf pages)`. It fails if dev strings leak, if non-Field entries bundle Field, or for `absent` and `minimalPages` violations. `--strict` is used in CI.
- `perf-docs.mjs`: generates `tests/perf/README.md` from `budgets.ts`. Each budget needs `measures` and `why`.
- `public-exports.mjs`, `package-docs.mjs` (docs shipped in the packages plus `llms.txt`), `tsgo.mjs` (TypeScript 7 native), `ci-report-summary.mjs`.
- Build: `scripts/build/*` (transpile, `transpile-solid.mjs`, declarations, server-modules, nuxt-module, publish-manifest).
- `.github/workflows`: `ci.yml`, `nightly.yml`, `weekly.yml`, `release.yml`, `scheduled-issue.yml`.

**Docs rules.**

- `contributing/docs-writing.md`: friend-explaining voice, Title Case, verb-first `description`, "behaviors" and "primitive" vocabulary, no marketing, and reference pages to model each page type on.
- `docs-site.md`, `examples.md`: no comments in examples, and every framework has the same example names (`test:docs` enforces it).
- Component pages generate the API reference from the types: `TypeTable`, `StateTable`, `ReasonTable`, `ControllerTable`, `DataAttributes`, `CssVariables`, `SpecList`.
- Every public prop must appear in an example (`tests/docs/props.spec.ts`).

**Shipped skill** (`packages/core/skills/ui-sdk/`, 6.2 KB `SKILL.md` plus 7 references: `build-interface`, `create-component`, `agent-ready`, `testing`, `patterns`, `styles`, `web-components`). It teaches:

- Read `node_modules/@ui-sdk/<fw>/docs/llms.txt` first.
- "Don't hand-roll what we ship": a `role=` attribute next to an installed ui-sdk package is almost always a bug.
- Don't read `dist/*.js`.
- A "Break it on purpose" mutation check is mandatory for new components.
- Probe a component with a throwaway jsdom test, then delete it.
- End with a report listing every command with its exit code.
- `skills.sh.json` points `npx skills add vercel-labs/ui` at it.

**Changesets.** `fixed: [["@ui-sdk/*"]]`, in pre mode with tag `beta`. All six packages share one version.

**Pitfalls (`contributing/pitfalls.md`, 13 KB).** The 15 that matter most for us:

1. Solid and Svelte cannot read composed children before render, so a composed Select shows its value key in server HTML until mount.
2. Never put `popover` in `attrs`. The browser hides `[popover]:not(:popover-open)`, so server-rendered open content stays invisible until JS. Set it in `bind`.
3. Options that affect rendering must reach state through `sync`. A raw `options()` read in `attrs` goes stale.
4. `selects` declarations must be right (guarded by `test/selects.test.ts`), or parts hear every change or miss updates.
5. Never `hidePopover()` on unbind while the component is still mounted (the browser returns focus to the trigger).
6. Initial focus runs in a microtask after bind. Focus after a pointer open runs in rAF so mousedown focus does not undo it.
7. Nested popups are DOM descendants of their parent, so keydown handlers must check the closest popup is their own.
8. Page styles go through `writeStyle`, never an own `<style>`, because of CSP and `@layer` ordering.
9. Global side effects (scroll lock, inert) are reference-counted, with idempotent releases, restoring only what they set.
10. Write final attributes before unbinding, or content closed without animation keeps `data-open`.
11. Platform-specific render output must start neutral, or SSR mismatches on Macs.
12. iOS VoiceOver ignores `aria-activedescendant`, so lists move real focus when the source is `virtual`. NVDA stops echoing typed characters once it is set, so text fields set it only after an arrow key.
13. Synchronous store writes during `input` events break React controlled inputs. `execCommand("insertText")` is the only insertion that keeps native undo.
14. Safari does not focus buttons on click or on Tab. Firefox's validation bubble swallows the next click. Automated Firefox never fires window blur.
15. Two dev servers in one checkout share `node_modules/.vite`, and any server needs its own port; run each session in its own worktree. Examples are precompiled, so a stale build shows old code.

## 8. Components in `@ui-sdk/solid` (parts)

Per `packages/solid/package.json` exports and each file's `export {}`. Entries also exist at the root `index.ts`.

- **Disclosure and layout:** Accordion (Header, Item, Panel, Trigger), Collapsible (Panel, Trigger), Tabs (Indicator, List, Panel, Tab, TabIcon), Carousel (Content, Indicator, IndicatorGroup, Item, Next, PlayToggle, Previous, Viewport), Resizable (Handle, Panel), ScrollArea (Content, Corner, Scrollbar, ScrollToEnd, Thumb, Viewport), Separator, Toolbar (Button, Group, Input, Link, Separator), Menubar (root only), NavigationMenu (Content, Indicator, Item, Link, LinkIcon, List, Trigger, Viewport), Pagination (Ellipsis, First, Item, Last, Link, List, Next, Previous).
- **Popups:**
  - Popover (Arrow, Close, Content, Description, Shortcut, Title, Trigger).
  - Dialog and AlertDialog (Backdrop, Close, Content, Description, Shortcut, Title, Trigger). AlertDialog adds `confirm` and `createConfirm`.
  - Drawer (Backdrop, Close, Content, Description, Handle, Outlet, Shortcut, Title, Trigger; `sheetPhysics`).
  - Tooltip (Arrow, Content, Shortcut, Trigger), HoverCard (Arrow, Content, Trigger).
  - Menu (CheckboxItem, Content, ContextTrigger, Group, GroupLabel, Item, ItemIcon, ItemIndicator, Items, RadioGroup, RadioItem, Separator, Shortcut, Sub, SubContent, SubTrigger, Trigger).
  - TriggerMenu (Content, Empty, Group, GroupLabel, Hint, Input, Item, ItemIcon, Items, List, Separator, Status; `textFieldAdapter`).
  - Toast (Action, Close, Description, Region, Title; `createToaster`, `toast`), Overlays (`createOverlays`, `overlays`, `OverlayHost`).
- **Selection and lists:**
  - Select (Arrow, Clear, Content, Empty, Group, GroupLabel, Input, Item, ItemIcon, ItemIndicator, Items, ItemText, Label, List, SelectAll, Separator, Status, Trigger, Value, ValueIcon).
  - Combobox (the Select set plus Chip, ChipRemove, Chips, ChipsOverflow, Create).
  - Autocomplete (Arrow, Clear, Content, Empty, Group, GroupLabel, Input, Item, ItemIcon, Items, ItemText, Label, List, Separator, Status, Trigger).
  - Command (Empty, Group, GroupLabel, Input, Item, ItemIcon, Items, ItemText, List, Page, Separator, Shortcut, Status).
  - Listbox (Group, GroupLabel, Item, ItemIcon, ItemIndicator, Items, Separator), Tree (Group, Item, ItemCheckbox, ItemIndicator, ItemLabel, Items), Waterfall.
- **Form controls:** Field (Control, Description, Error, Group, Label, Legend, Set), Label, Input (Clear, Group), Textarea, NumberInput (Control, Decrement, Group, Increment, ScrubArea, ScrubAreaCursor), PasswordInput (Control, Toggle), OTPInput (Group, Separator, Slot), TokenInput (Editor, Token, TokenRemove), FileInput (Dropzone, Item, ItemRemove, List, Trigger), DateInput and TimeInput (Segment), DatePicker (Clear, Content, Hint, Input, Preset, Trigger; Calendar parts re-exported), Calendar (Day, Grid, Heading, MonthSelect, Next, Previous, Weekday, Weekdays, Weeks, YearSelect), Checkbox (Group, Indicator), Switch (Thumb), Radio (Group, Indicator), RadioGroup, Toggle (Group, Icon), SegmentedControl (Indicator, Item), Slider (Control, Indicator, Thumb, Track, Value), Rating (Item), ColorPicker (Area, AreaCanvas, AreaThumb, ChannelInput, EyeDropper, Input, Slider, SliderThumb, Swatch, Swatches, SwatchItem), ImageCropper (Flip, Grid, Handle, Image, Rotate, Selection, Viewport, Zoom), Button.
- **Display:** Avatar (Fallback, Image), Progress and Meter (Indicator, Label, Track, Value), Timeline (Connector, Description, Item, Marker, Time, Title).
- **Utility entries:** async-options (`createAsyncOptions`, `useAsyncOptions`), color, date, number, image (`cropImage`), gesture, preferences (`Preferences`, `usePreference`), shortcuts, agent, observe, history, text-match, `./primitive`.

The core `package.json` exports map lists the same entries. `dist` for Solid ships twice, as compiled JS and as JSX under the `solid` export condition (`transpile-solid.mjs`).

## 9. Stability evidence

**Commit rate.** 446 commits from 2026-10-26 to 2026-11-13 (19 days). Per day:

| Day   | Commits |
| ----- | ------- |
| 10-26 | 8       |
| 10-27 | 12      |
| 10-28 | 8       |
| 10-29 | 29      |
| 10-30 | 71      |
| 10-31 | 11      |
| 11-01 | 30      |
| 11-02 | 42      |
| 11-03 | 15      |
| 11-04 | 12      |
| 11-05 | 43      |
| 11-06 | 24      |
| 11-07 | 20      |
| 11-08 | 1       |
| 11-09 | 21      |
| 11-10 | 44      |
| 11-11 | 35      |
| 11-12 | 18      |
| 11-13 | 2       |

The commit-type mix is about 225 `fix`, 67 `docs`, 57 `feat`, 25 `chore`, 22 `perf`, 17 `ci` and 15 `test`.

**Breaking changes since 2026-10-30.** Only 2 were flagged with `!` in the subject; there were a handful of unflagged renames:

- `refactor!: one rule per idea across every component's API (#217)`, 2026-11-03, 614 files. Sub-commits:
  - Root state types renamed `<Name>State`.
  - Every controller write now returns boolean, plus added verbs.
  - Names, callback shapes, pending actions and form props realigned across components.
  - Positioning and trigger props shared in core and remaining outliers renamed.
- `feat(web)!: rename the trigger menu's select event to itemselect (#234)`, 2026-11-05.
- `refactor(core): drop the root suffix from data-slot (#381)`, 2026-11-10. This changes a styling hook.
- `refactor(core): rename createHistory to createUndoStack and createTimeline to createHistory (#385)`, 2026-11-10. A public rename, with the same name reused for a different thing.
- `feat(core): declare a part's role on its slot, and require what the role needs (#219)` and `#220` (2026-11-05, "require each role's ARIA states, and reject attributes it doesn't take") tightened primitive authoring.
- `docs(core): drop grid from the patterns checkPattern supports (#311)`.

**Release state.**

- All six `@ui-sdk/*` published as `0.1.0-beta.1` on 2026-11-12 20:37, the day before the HEAD I read. The Solid CHANGELOG says only "Initial release".
- `.changeset/pre.json` has `mode: pre, tag: beta`. Only 6 commits post-date the tag, and 2 pending changesets (patch) exist.
- Versioning: lockstep (`fixed`) across all packages. Publishing is by trusted publishing via changesets, with provenance. The merge of a "version packages" PR is the release (`contributing/releasing.md`).
- The README states: "UI SDK is currently in beta and subject to the Vercel beta terms; the framework, APIs, documentation, and behavior may change before general availability."
- Stability labels: every public export is `@stable` (semver) or `@experimental` (may change in any minor). "New blocks start experimental." `checkPattern` and `PopupContentState`/`PopupTriggerState`/`PopupContentProps` are `@experimental`. Components such as `Popover` and `usePart` are `@stable`.
- A roadmap or GA date is not found. The only forward-looking statement is "Finishing what exists comes before new components" (`contributing/README.md`). Pre-launch audit PRs (about #86–#92, #175–#186, 10-30 to 11-02) show hardening.
- `contributing/README.md` also says "Ask before changing what users see": a public API name or shape change needs maintainer sign-off.

**Known limitations** (`.agents/experts/solid/decisions.md`, "Known and open"). I have kept the ones that would hurt a library on top:

- **Solid 2 only** (`solid-js >=2.0.0-rc.14 <3`) and `ownedWrite` workarounds stay until Solid 2 is final. The tested version is rc.14, and the repo patches `@solidjs/web` (`patches/@solidjs__web@2.0.0-rc.14.patch`).
  - Solid's delegated event handler defines a per-event `currentTarget` getter that V8 keeps on the shared shape. The result is that one event, its target and the page around it are retained for the life of the page.
  - The patch only applies in this repo, so any app that uses `@ui-sdk/solid` still has the leak. rc.19 does not fix it, and moving to it fails the Solid combobox, slider and resizable leak tests.
- **Parts hear every change** (`WASTED_RECOMPUTE`). The fix, recording which state keys a part reads, is still open.
- **Callbacks behind core's caches** (a combobox `filter` cached by identity, anything `sync` derives) are tracked only by the first part that reads them and may stay stale. Suspected, not reproduced.
- **A popup stays shown when its anchor is clipped** by a scroll container. A marker such as `data-anchor-hidden` would be public API and awaits discussion.
- **An anchor moved by WAAPI** is followed only by the 500 ms slow check.
- **Payload types:** a content part's payload type is asserted by the user, not tied to the controller's.
- **An open drawer or popover in server HTML** is unpositioned until hydration.
- **Hydration gaps:** Tabs with panels before the list (a bottom tab bar) render the first tab selected and no panel on the server. An author id on a control inside a Field is not in the server label `for`. A Checkbox inside its own Field inside a CheckboxGroup is unnamed on the server until hydration.
- **`useAsyncOptions` inside an `onSettled` callback** throws `CLEANUP_IN_FORBIDDEN_SCOPE`.
- **No released SolidStart supports Solid 2**, so no SolidStart setups are documented.
- Missing coverage: no Solid count gate (Waterfall and others), no `solid-ssr` fixtures for `bindScrollPicker` or author ids, and an `index.ts` ordering nit under Revisit.

## 10. Building on top; licence

**Wrapping package components.** No official guidance beyond what is in section 1. For types, the reusable pieces are:

- `PartProps<Tag, State>` and `RenderProp<State>`.
- Per-part `<Part>Props` (such as `PopoverTriggerProps`) and `<Part>State`.
- Per-component `<Name>Options`, `<Name>Controller` and `<Name>Primitive`.
- The re-exported reason unions (`PopoverOpenChangeReason`).

A `Select<T, Multiple>` wrapper must keep the generic signature. The adapter's own wrapper pattern is `PartProps<"button", XState> & XProps` with `omit` and `merge`. React, per the api guide, is meant to use `PartProps<Tag, State> & <Core>Props`. I did not find a styled-wrapper or design-system recipe. Every component entry is `@ui-sdk/solid/<name>`, and re-exporting your own parts from your entries is allowed because there is no `export *` constraint on consumers. The rule is that an entry may not use `export *` itself.

**Licence.**

- Apache-2.0 for all packages, with `prepack` copying the root `LICENSE`. The `files` list is `dist, docs` (Solid) and `dist, docs, skills` (core).
- No NOTICE file exists in the repo, and I found no per-package NOTICE.
- No "adapted from" or third-party attribution headers in `packages/*/src` (grep for Base UI, Radix and Floating UI found nothing). Positioning is the repo's own, and there are no runtime dependencies.
- The README adds that the beta is under Vercel's beta terms (`SECURITY.md` and `CODE_OF_CONDUCT.md` exist). For our obligations, Apache-2.0 applies to a library that depends on or bundles `@ui-sdk/*`. I found no downstream NOTICE requirement, so that part is not found rather than confirmed.
- Docs include "Beta terms" language.

## Risks for a library built on top

1. **Pre-GA churn.** Beta.1 shipped 2026-11-12 after 19 days of 23 commits per day on average, a repo-wide `refactor!` (#217), a `data-slot` rename and a public function rename in the last 3 days. Pin exact versions, because lockstep versions make partial upgrades impossible.
2. **Solid 2 is rc.14.** The peer range is `>=2.0.0-rc.14 <3`, and they hold a Solid patch for a leak that a library consumer will not get.
3. **Presence is owned by core.** A JS motion layer cannot control mount or unmount. Only WAAPI animations or CSS timeouts are awaited, and `keepMounted` only partly helps because `mounted` is not in content state.
4. **Contexts are intentionally private.** There are no `use<Component>()` hooks. External reads go through controllers, which are non-reactive and return `undefined` on the server.
5. **Wrapper ergonomics.** Parts are generic and highly overloaded through `Parts<P, Tags>`, `GenericPartComponent` and `PartOf`, so wrapper types are heavy. Items 3 and 4 combine: wrapping Menu items still needs `render` to forward props.
6. **Hydration edge cases** are listed in section 9. They show up in a styled layer (Select value text, Tabs, labels with author ids).
7. **Bundle size.** Per-entry gzip budgets: Solid button about 26.6 KB, dialog 45.9 KB, popover 47.8 KB, tooltip 46.6 KB, menu 58.9 KB, select 64.7 KB, combobox 67.8 KB. These include the core kernel and the Solid runtime share.
8. **Test infrastructure is repo-bound.** `checkPattern` and the rest are `@experimental`. Count gates and leak specs depend on `apps/playground` fixtures and cannot be reused as-is.

## Things Glaze's Ark-style contract relies on that ui-sdk does not offer

- **`<Root>RootProvider` with an app-owned machine.** The equivalent is `controller` plus `createXController()`.
  - It exposes only the methods the component defines, not machine context. Derived values are not readable, and there is no `use<Root>()` or `use<Root>Context` hook.
  - Reads return `undefined` on the server and before mount, and are not reactive.
- **Ark's `Root` props passed verbatim.** The names and shapes differ: `onOpenChange(open, details)` takes a boolean first, where Ark takes a details object.
- **Array `value` everywhere.** Single is `T | null`, and arrays only appear with `multiple`, in Accordion, Toggle Group and CheckboxGroup. There is no `{ value: string[] }` details form.
- **`lazyMount`, `unmountOnExit`, `present`.** None. `keepMounted` is the only knob, plus the starting/ending style attributes.
- **A Positioner part and `positioning` object.** None. Placement props are flat on Content (`side`, `align`, `sideOffset`, and so on), and Ark's `placement` strings, `gutter`, `getAnchorRect` and `strategy` have no equivalent. `anchor` replaces `getAnchorRect`.
- **`asChild` or an `as` prop.** Neither exists; only the function-form `render`. Glaze's `render` rule survives, but the element form does not.
- **Ark's `data-state` attributes.** None; they use boolean presence attributes (`data-open`/`data-closed`, `data-checked`/`data-unchecked`), so selectors need migrating.
- **A `Portal` and `container` prop on every part,** an `onExitComplete`, and arbitrary `getRootNode`/`environment` injection. `container` on content parts only; there is no environment prop.
- **Machine inspection and events** (Zag's `service`, `send`, and state-machine debugging). There is only `debug`, the dev devtools hook (`globalThis[Symbol.for("ui-sdk.devtools@1")]`) and `window.__UI_SDK__`.
- **Provider-level `locale` and `dir` props.** Direction and locale are read from the DOM (`isRTL`, `pageLocale`); some components take a `locale` option, but there is no provider.
- **Children slot on styled layers.** Not applicable. Glaze's own rule (no `href`, `as` or children slot on styled components) matches ui-sdk's `render`-only stance, so that part of the contract carries over directly.
