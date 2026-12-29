---
type: Guide
title: Migrating Glaze Flutter components to the behavior layer
status: done (2026-11-22); every stateful component is on the behavior layer (lists, popups, inputs, disclosure, gestures batches) with the AgentAction registry; what remains is listed under "Not moved"
description: >
  The pattern the port thread follows to move the remaining Glaze Flutter components onto the
  behavior layer (controller + raw widget + component, the change funnel, WidgetInput, render
  drive, semantics, tests to copy), the per-component checklist with the UI SDK behavior each maps
  to, the public API changes already made, and the rill v0.2.1 → v0.7.0 points that bit.
when: Moving a Glaze Flutter component onto lib/src/behavior + lib/src/raw.
---

# Migrating components to the behavior layer

The decision and the contract are [behavior-layer.md](behavior-layer.md) (§3 the change funnel,
§6 render drive, §7 springs, §8 touch, §9 semantics; "Implementation" for what landing changed).
rill's side: `docs/migration.md` in [celados/rill](https://github.com/celados/rill) at `v0.7.3`
(`518dac5`, the public release: same API as v0.7.2; v0.7.1 changed the lint only, v0.7.2 added
`ReactiveTransform`'s origin). The finished examples to
copy are the files named below; read them instead of this summary when in doubt.

## The pattern

One component becomes three files, no compatibility layer (the old component file is replaced):

| Layer | File | Holds | Copy from |
| --- | --- | --- | --- |
| Behavior | `lib/src/behavior/<name>.dart` | A `final class <Name>Controller`: state as the app's controlled `Readable` or its own `Signal`, one `ChangeFunnel<T, R>` per state key, a closed `enum <Name>ChangeReason implements ChangeReason` (UI SDK vocabulary names), derived state as `computed`, `request<Key>(…)` methods. Pure Dart: rill and `dart:` only | `listbox.dart`, `select.dart`, `sheet_controller.dart` |
| Raw | `lib/src/raw/<name>.dart` | `Raw<Name>`: owns or takes the controller; focus nodes, `Shortcuts` / `Actions`, recognizers, `Semantics`, `OverlayPortal`; hands typed `Readable`s to builders; no look | `raw/listbox.dart`, `raw/select.dart`, `raw/sheet.dart` |
| Component | `lib/src/components/<name>.dart` | `Glaze<Name>` as a `StatelessWidget` where possible: data props (`label`, `icon`, `items`) forwarded to the raw widget, Glaze painters and motion in its builders | `components/listbox.dart`, `select.dart`, `drawer.dart` |

Export the controller and reasons from `lib/behavior.dart`, the raw widget from `lib/raw.dart`,
and the reason enum from `lib/glaze.dart` (a styled component's caller switches on it).

### The funnel

- A user or agent change never writes a signal: the event handler calls
  `controller.request<Key>(next, reason:, source:)`, which calls the caller's
  `on<Key>Change(next, details)` *before* the write. `details.cancel()` writes nothing,
  `details.override(v)` writes `v`, a request made inside the callback supersedes. Outcomes:
  `unchanged | committed | overridden | canceled | superseded`.
- The controller writes the value and the behavior state that goes with it (anchor, highlight,
  target detent) in one rill `batch` (`ListboxController._moved`).
- State params are UI SDK's controlled / uncontrolled triple: `value: Readable<T>?` (controlled,
  read only, never written), `onValueChange` (the only way to ask: `(next, ChangeDetails)`,
  `ChangeOutcome.committed` = asked and not canceled when controlled) and `defaultValue`
  (uncontrolled, the controller's own signal). A controller keeps `Readable<T>?` in its inputs and
  sets the funnel's `controlled` from it before each request; the funnel is built from whether
  `value` was given and never inspects the readable's type (behavior-layer.md section 3;
  [migration-state-params.md](migration-state-params.md)).
- A generic entry visited through its base type (`GlazeMenuRadioGroup<dynamic>`) must not reach a
  generic function that infers `T`: give the entry a method that builds its state (`toNodes()`),
  so `T` is the entry's own and a typed callback does not throw at build.
- A write to the app's own source (the signal it passed as `value`) is programmatic: no callback. Follow it from the raw widget
  with `followOn` (below), never by having the component call back after a write.
- Flutter-side reactions (focus, ticker, portal, announcements) run from the raw widget's
  follows on committed state, never from the caller of `request` reading the outcome. A request
  that writes nothing but needs a visual answer (a canceled drag dismissal) raises it explicitly
  (`SheetController.settleTo`).
- `request` runs only from event handlers, never in `build`, `initState`, `didUpdateWidget` or
  `dispose`.
- `ChangeSource`: pointer kind from the recognizer (`mouse`, `touch`, `stylus`), `keyboard`,
  `accessibility` (a semantics tap or custom action), `agent`, `system` (back), `programmatic`.
  `GlazePressable.onActivate(ChangeSource)` gives it to you.

### Configuration: `WidgetInput`

- Plain configuration (items, options, snap points, dismissible, `loop`, …) reaches the
  controller as `ReactiveState.input(initial)`'s `readable`; sync it with one call in
  `didUpdateWidget` after `super`. Values that change together are **one** record or class with
  `==` and **one** `input` (several `sync`s in a `batch` are rejected). Inherited values (reduced
  motion: `glazeReducedMotion(context)`) are synced in `didChangeDependencies` (`raw/sheet.dart`).
- Define `==` on the inputs class so a fresh but equal configuration does not propagate:
  signals and readables by identity, callbacks by `==` (pass method tear-offs from controllers,
  not closures, where a computed builds inputs: `SelectController._activated`).
- Readers must be in the owner's subtree; an `OverlayPortal` child counts, an `OverlayEntry`
  does not (build the owner inside the entry, as `showGlazeDrawer` does).
- Never write configuration in a post-frame callback. Layout-measured values (sizes) are the one
  exception: they reach the controller after the frame (`RawSheet._measured`), and what can be
  derived from them is `computed` (`SheetController.extent`).

### Overlays

A raw widget that opens an overlay owns the trigger, the portal and the controller
(`RawSheet(trigger: …)`, `RawSelect`). The trigger asks (`RawSheetTrigger.toggle()`,
`SelectController.toggle`), dismissal asks (`RawPopup.onDismiss`, required), the portal follows
the controller's `present` / `open`. A controller's open state is `OpenState<R>`
(`behavior/open.dart`): the caller's signal or its own, one funnel, a reason enum per component.
A nested popup (a submenu) passes its parent's `groupId`, so a press in either is not outside.

### Follows: `RawFollow`

Mix `RawFollow` into the raw widget's State (after `ReactiveState`). In `initState` and whenever
the controller (or a passed signal) is replaced: `bindFollows(controller, () { followOn(() =>
c.x.value, (x, previous) { … }); … })`. The first apply runs after the frame with
`previous == null`; a reaction for a replaced controller is dropped. `stopFollows()` in `dispose`.

### Render drive

Per-frame values (drag offset, fade, a spring) are signals read only by `ReactiveTransform`,
`ReactiveOpacity` or a `ReactivePainter` in `ReactivePaint`: no rebuild per frame. Motion stays in
`GlazeMotion` for state transitions; a release uses the ported `solveSpring` with the velocity
converted once from px/s to px/ms (`SheetController.dragEnd`).

### Semantics and agents

Gesture-only actions become `CustomSemanticsAction`s from the current state (`RawSheet`: Expand,
Collapse, Close), labels localized through the raw widget (`RawSheetLabels`), invoked through the
funnel with `source: accessibility`. Gesture detectors set `excludeFromSemantics: true`. Agent
actions with arguments stay agent-only (`AgentAction<C>` registry, §9; not built yet).

### Tests to copy

| What | Example |
| --- | --- |
| Purity of `behavior/` (no Flutter, `dart:ui`, other layers) | `test/behavior/purity_test.dart` (covers new files automatically) |
| The re-entry table, cancel / override, outside writes, `Unchanged` kept valid by a cancel | `test/behavior/change_test.dart` (funnel-level; a new controller only needs its own outcome cases) |
| Exhaustive reason switch (no `default`) and the analyzer fixture with a branch removed | `test/behavior/exhaustive_test.dart`, `test/behavior/fixtures/missing_reason.dart.txt` |
| Controller without Flutter: requests, one commit (no reader sees new value + old anchor) | `test/behavior/listbox_controller_test.dart`, `sheet_controller_test.dart` |
| Second consumer of the raw widget with data and builders only | `test/raw/raw_listbox_test.dart` |
| Configuration lands in the same frame, one build | `raw_listbox_test` "new configuration lands…", `sheet_test` "configuration lands…" |
| Controller replaced before the first apply | `raw_listbox_test` "a replaced controller…" |
| `tester.mountApp` (runApp's synchronous idle first build) | `test/raw/mount_app_test.dart`, `sheet_test` "mounted the way runApp mounts" |
| Zero builds while only render values move; hit test and semantics rects mid-transform | `sheet_test` "falsifier 2", "opens to its first snap point…" |
| Press vs scroll in the arena | `test/pressable_scroll_test.dart` |
| Back through the funnel (route stack, callback count) | `sheet_test` "back" |
| Trigger through the funnel (a canceled open stays closed) | `drawer_test` "the trigger asks through the funnel…" |

Goldens must not change unless the look changes on purpose; say why in the commit.

## Per-component checklist

Done, by batch (controller in `behavior/`, raw widget in `raw/`):

- **Lists** (`ad85e1d0`): `GlazeListbox`, `GlazeMultiListbox` (`ListboxController`, `RawListbox`);
  `GlazeTabs` (`TabsController`, `RawTabs`); `GlazeSegmentedControl`
  (`SegmentedControlController`, `RawSegmentedControl`); `GlazeNavMenu` (`NavMenuController`,
  `RawNavMenu`); `GlazeTable` (`TableController`, `RawTable`: sort and row selection on
  `SelectionModel`). `GlazeFluidHover` ignores touch hover (§8).
- **Popups** (`a95d4332`, `eaab1cc4`): `GlazeSelect` (`SelectController`, `RawSelect`),
  `GlazeMenu` (`MenuLevelController`, `RawMenu`, `RawMenuItem`; submenus, hover open),
  `GlazePopover` (`PopoverController`, `RawPopover`), `GlazeAlertDialog` /
  `showGlazeAlertDialog` (`AlertDialogController`, `RawAlertDialog`), `RawPopup` (was
  `GlazePopup`), all on `OpenState`.
- **Inputs** (`1391a6f4`): `GlazeSwitch` (`SwitchController`, `RawSwitch`), `GlazeRadioGroup`
  (`RadioGroupController`, `RawRadioGroup`), `GlazeInput` / `GlazeTextarea` (`InputController`;
  `EditableText` edits are reconciled with the funnel by `raw/text_binding.dart`: a cancel puts
  the old text back), `GlazeTokenInput` (`TokenInputController`), `GlazeOtpInput`
  (`OtpInputController`, `onValueCommit` when full), `GlazeFileInput` (`FileInputController`,
  rules before the write), `GlazeField` (`FieldValidity`). These text-like ones hold the
  controller in the component's State (no separate raw widget): their look is interleaved with
  `EditableText` and the control frame.
- **Disclosure and gestures** (`cc5d5ef9`): `GlazeThinkingSteps`, `GlazeAgentDisclosure`
  (`CollapsibleController`, `RawCollapsible`); `GlazeToaster` / `GlazeToastRegion`
  (`ToasterController`: dismiss through a funnel, swipe to dismiss with rubber band and
  projection, render-driven drag offset, pausable timers).
- **Composer**: `GlazeInputMessage` (`InputMessageController` over an `InputController` and a
  `FileInputController`): the web `InputMessage` (FF chat composer) with send / Stop / Queue,
  `onSend(message, details)` before the composer clears (cancel keeps the draft), the queue
  through its own funnel (`InputMessageQueueReason`), history recall, suggestions and the Tab
  placeholder suggestion; agent actions `setText`, `send`, `stop`, `steer`, `fillSuggestion`.
  `steer` (Cmd/Ctrl+Enter and a row's Send now while streaming) and `readClipboardFiles` (pasted
  files) are Glaze's own: neither UI SDK nor FF has them.
- **Queued stack**: `GlazeQueuedStack` (`patterns/queued_stack.dart`), FF's Sonner-style stack
  of the composer's queue above `GlazeInputMessage(showQueue: false)`; a pattern, so no
  controller of its own: it reorders through the composer's queue funnel and hands edit, remove and
  Send now to the app (`editQueued`, `removeQueued`, `steerQueued`).
- **Waterfall**: `GlazeWaterfall` (`WaterfallController`, `RawWaterfall`): UI SDK's Waterfall, a
  treegrid of spans on one time axis. Selection and expansion through their own funnels
  (`WaterfallValueReason`, `WaterfallExpandedReason`), the focused row or cell and the treegrid
  keyboard reducer in the controller, the axis (`spanRange`, `tickTimes`, `waterfallTicks`,
  `formatTime`) ported in `behavior/waterfall_time.dart`; the raw widget builds rows lazily; agent
  actions `select`, `expand`, `collapse`, `expandAll`, `collapseAll`.
- **Sheets** (slice B): `GlazeDrawer`, `showGlazeDrawer` (`SheetController`, `RawSheet`).
- **Agents** (`b1c382d5`): `AgentAction<C>` lists on every controller above, `AgentRegistry`
  (on only for an eval session), `RawAgentSlot`, `agentSemanticsActions`.

Presence of `RawPopup` and the alert dialog is on the composite layer (rill v0.7.2's
`ReactiveTransform(alignment:)` and `ReactiveOpacity`; `_RenderPopupPose` is gone): the popup's
pose is a `computed` matrix in the State, its origin (the side it landed on after flipping) is
measured in layout and reaches the pose after the frame, when the enter is still transparent.

The UI SDK column names the primitive in `docs/ui-sdk-migration/map/<name>.json` (web) and its
page `node_modules/@ui-sdk/solid/docs/components/<name>.md`.

Not moved, on purpose:

| Component | Why |
| --- | --- |
| `patterns/message_scroller.dart` | Follow / reveal becomes a controller when a second consumer appears |
| `patterns/sidebar_layout.dart` | No two-way collapse state, no hover glide yet |
| `components/button.dart`, `card.dart` `GlazeCardButton` | Already `GlazePressable` on the arena; a styled `onActivate(ChangeSource)` waits for a caller that needs the source |
| `components/badge.dart`, `kbd.dart`, `spinner.dart`, `status_dot.dart`, `status_glyph.dart`, `timeline.dart`, `chat_message.dart`, `control_frame.dart`, `patterns/agent_prose.dart` | Display only |

Left out against UI SDK (web-only or not needed yet): find-in-page, item-removed, form reset /
restore reasons; OTP undo / redo; the token input's draft text is a plain signal; toast's release
spring does not carry the drag velocity (`GlazeMotion` spring, not `solveSpring`).

Not built in Flutter yet (web has them): accordion, autocomplete, combobox (on
`ListboxController`), command, checkbox, slider, tooltip, tree, toolbar, number / date / time
inputs. Build them on the layers directly.

## API changes already made (since `flutter-stage-1`)

| Before | Now |
| --- | --- |
| `value` / `open` / `checked` / `text` / `tokens` / `files` / `queue` / `sort` / `selection` / `expanded` / `snapPoint` as `Signal<T>?` (two-way) | The UI SDK triple per state: `value: Readable<T>?` (controlled: read, never written), `onValueChange` (asked), `defaultValue` (uncontrolled). A shared signal is `value: s, onValueChange: (v, _) => s.value = v`. Renames: input / textarea `text` → `value`; file input `files` → `value`; token input `tokens` → `value` and its draft `text` → `inputValue`; `GlazeMessageScroller.atBottom` is controlled state with `onAtBottomChange` and `defaultAtBottom`, no longer written by the scroller. Per-component table: [migration-state-params.md](migration-state-params.md). `SheetController`'s `open` / `snapPoint`, `OpenState.current`, `*Controller.openSignal` are `Readable` |
| `GlazeMenuRadioGroup<T>.onValueChange` threw `type '(T, ChangeDetails…) => void' is not a subtype of … (dynamic, …)` at build | `T` is reified: the group builds its own nodes (`toNodes()`) |
| `GlazeListbox.onChange(T?)` | `onValueChange(T? next, ChangeDetails<T?, ListboxChangeReason>)`, called before the write; cancel / override |
| `GlazeMultiListbox.onChange(Set<T>)` | `onValuesChange(Set<T>, ChangeDetails<Set<T>, ListboxChangeReason>)` |
| `GlazeSelect.onChange(T)` | `onValueChange(T?, ChangeDetails<T?, ListboxChangeReason>)` plus `onOpenChange(bool, ChangeDetails<bool, SelectOpenReason>)` |
| `GlazeDrawer.onOpenChange(bool)` after every write | `onOpenChange(bool, ChangeDetails<bool, SheetChangeReason>)` before a user or agent change; the app's own writes to `open` are not reported |
| — | `GlazeDrawer.snapPoints`, `.snapPoint` (`Readable<SnapPoint>?`, controlled), `.defaultSnapPoint`, `.onSnapPointChange`; `showGlazeDrawer(snapPoints:)` |
| `GlazeDrawerTrigger.open` (`Signal<bool>`), `toggle()` wrote it | `open` is `Readable<bool>`; `toggle()` asks through the funnel (`triggerPress`) |
| `GlazeDrawerHandle.open` (`Signal<bool>`) | `open`, `snapPoint` are `Readable`s; `close()` asks (`closePress`) |
| `GlazePressable.onPressed` only | adds `onActivate(ChangeSource)`; activation on a `TapGestureRecognizer` (a scroll that wins never activates; a mouse dragged past 18px and released inside does not activate; nested pressables activate only the innermost) |
| `GlazePopup` (in `glaze.dart`), `onOpenChange`, optional `open`, closed itself on Escape / outside press | `RawPopup` (in `raw.dart`): `open` and `onDismiss(PopupDismissal)` required, never writes `open`; `GlazeDismissal` → `PopupDismissal`, `GlazePopupPose` → `RawPopupPose`; new `groupId` |
| `GlazeMenu.onOpenChange(bool)` after the write | `onOpenChange(bool, ChangeDetails<bool, MenuOpenReason>)` before a user change |
| `GlazeMenuTrigger.open` (`Signal<bool>`), `toggle()` wrote it | `open` is `Readable<bool>`; `toggle()` asks (`triggerPress`) |
| Menu arrows skipped disabled rows | disabled rows are reached (focusable, inert), as UI SDK keeps them discoverable |
| — | `GlazeMenuSubmenu` (hover after `GlazeMenu.delay`, arrows, Escape one level), `GlazeMenuItem.closeOnSelect`, `GlazeMenuCheckboxItem.onCheckedChange`, `GlazeMenuRadioGroup.onValueChange` (`MenuItemChangeReason`) |
| `GlazePopover.onOpenChange(bool)` after the write | `onOpenChange(bool, ChangeDetails<bool, PopoverOpenReason>)` before a user change (trigger, Escape, outside press, close part, back) |
| `GlazePopoverTrigger.open`, `GlazePopoverHandle.open` (`Signal<bool>`) | `Readable<bool>`; `toggle()` / `close()` ask |
| `GlazeAlertDialog.onOpenChange(bool)` after the write | `onOpenChange(bool, ChangeDetails<bool, AlertDialogOpenReason>)`: Cancel `closePress`, Confirm `action`, Escape `escapeKey`, back `back` |
| `GlazeAlertDialogTrigger.open` (`Signal<bool>`) | `Readable<bool>`; `toggle()` asks |
| Popover and alert dialog ignored the system back | back closes them through the funnel (`source: system`); the route stays |
| `GlazeTabs.onChange(T)` | `onValueChange(T?, ChangeDetails<T?, TabsChangeReason>)`, before the write; `GlazeTabsActivation` is a typedef of `TabsActivation` |
| `GlazeSegmentedControl.onValueChange(T)` after the write | `onValueChange(T?, ChangeDetails<T?, SegmentedControlChangeReason>)` before it |
| `GlazeNavMenu.onSelect(T)` on every press | `onValueChange(T?, ChangeDetails<T?, NavMenuChangeReason>)` (not for the current link) and `onActivate(T, ChangeSource)` (every press) |
| `GlazeTable` sort display only, rows not selectable | `onSortChange(GlazeTableSort?, ChangeDetails<…, TableChangeReason>)`; `selectionMode` (default `none`), `selection`, `onSelectionChange`; `GlazeTableSort` is a typedef of `TableSort`; `onRowPressed` unchanged |
| `GlazeFluidHover` lit on any hover | ignores touch hover |
| `GlazeSwitch.onChange(bool)` | `onCheckedChange(bool, ChangeDetails<bool, SwitchChangeReason>)` |
| `GlazeRadioGroup.onChange(T)` | `onValueChange(T?, ChangeDetails<T?, RadioChangeReason>)` |
| `GlazeInput.onChanged(String)`, `GlazeTextarea.onChanged`, `GlazeField.input(onChanged:)` | `onValueChange(String, ChangeDetails<String, InputChangeReason>)` (`inputChange`, `clearPress`, `imperative`) |
| `GlazeTokenInput.onChange(List<T>)` | `onValueChange(List<T>, ChangeDetails<List<T>, TokenInputChangeReason>)`; a paste is one change |
| `GlazeOtpInput.onComplete(String)` | `onValueCommit(String, CommitDetails<OtpChangeReason>)` (after a user or controller change that leaves every slot filled; never for the app's writes) and `onValueChange(…, OtpChangeReason)` |
| `GlazeFileInput.onChange`, `GlazeFileInput.add(…, onChange:)` | `onValueChange(List<GlazeFile>, ChangeDetails<…, FileInputChangeReason>)`; `add` goes through the funnel (reason `drop`); `GlazeFile` and its rules types live in the behavior layer, still exported from `glaze.dart` |
| — | `GlazeInputMessage.steer` (default off), `steerLabel` ('Send now'): while streaming, Cmd+Enter (macOS, iOS) / Ctrl+Enter sends the draft through `onSend` with `InputMessageSendReason.steer` (a commit clears like a send, cancel keeps the draft; Enter still queues) and every inline queued row gets a Send now button. Controller: `steerDraft()`, `steerQueued(id)` (send with `queuedId`, then on commit the row leaves through `onQueueChange` with `InputMessageQueueReason.steer`; cancel changes nothing), `canSteer`; agent action `steer` (optional `id`) |
| — | `GlazeInputMessage.readClipboardFiles: Future<List<GlazeFile>> Function()?`: with attachments on, a paste in the field (the `PasteTextIntent`) awaits it; files join through the rules with `FileInputChangeReason.paste` (new), an empty result is the normal text paste. Controller: `canPasteFiles`, `pasteFiles(files)` |
| — | `GlazeQueuedStack(queue, onQueueChange, onEdit, onRemove, onSteer, …labels)` and `GlazeQueuedStack.collapsedHeight(count)` (`patterns.dart`): collapsed pile (12px / 0.05 per step, two peeks), fan-out on hover, focus or tap, drag and Alt+Arrow reorder (`InputMessageQueueReason.drag` / `moveKey`), the ↳ marker and the overflow count; Alt+ArrowUp moves a card visually up (later in the queue) |
| `TriggerMenu` + `TokenInput` (prompt composer) | `GlazeInputMessage.triggers: List<GlazeTrigger>` (default empty: nothing changes). `GlazeTrigger(char, type, items: List<TriggerCandidate>)` / `GlazeTrigger.loader(char, type, load: Future<List<TriggerCandidate>> Function(String query))`, with `boundary`, `spaces`, `maxLength`; `GlazeTriggerItem(value, label, icon / leading, description)` is the row. Typing a trigger at the line start or after whitespace opens a menu (`RawPopup`, side top, anchored at the trigger's caret rect) listing candidates (static: contains, case and accents ignored; loader: asked on every query, the newest answer wins, a Loading row while empty); ArrowUp / ArrowDown move the highlight (focus stays in the field), Enter / Tab insert the token and a space, Escape closes and keeps the text (the match stays dismissed until the caret leaves it), a space or the caret moving out closes it. While it is open it owns Enter, Tab, arrows and Escape (no send, steer, history, suggestion). Menu: `Semantics` list with the highlighted option in a live region. Behavior: `TriggerMenuController` (`update(text, caret)`, `move`, `highlight`, `choose`, `dismiss`; ported matching in `trigger_match.dart` from UI SDK `trigger-match.ts` with its tests) |
| `TokenInput` `value` / `toText` / `codec` / `copy` | The draft is a `TokenValue` (UI SDK's `TokenInputValue`, ported with its tests: `token_value.dart`, `token_codec.dart`, `token_editing.dart`, `undo_stack.dart`): strings and `Token`s (`id`, `type`, `value`, `label`, and the trigger and glyph in `data`); U+FFFC (`tokenChar`) is only the offset projection (`offsetText`) the `EditableText` shows. Every edit is an operation on the value: `replaceRange` with the range rule, word deletion (a token is one word), line start / end, `removedTokens`. `InputMessageController.draft` is the value, `requestValue` the one write, `editValue` a user's edit (undo grouping like UI SDK), `undo` / `redo`, `copyText`, `parse`. In the field `TokenFieldEditor` maps the platform's edits (a formatter diffing the projection: typing, IME composing ranges, platform deletions) and the intents (DeleteCharacter / DeleteToNextWordBoundary / DeleteToLineBreak, CopySelectionText for copy and cut, PasteText through `codec.parse`, UndoText / RedoText) onto them; chips are `WidgetSpan`s drawn by `TokenTextController`. `GlazeInputMessage`: `value` / `defaultValue` / `onValueChange` (`TokenValue`), `codec` (default `@label`), `copy: TokenCopy.codec \| label`; `text` / `defaultText` / `onTextChange` stay for apps that keep plain text (plain text without triggers, codec text with triggers); the draft is one channel or the other, never both; `InputMessageSend.parts` and `QueuedMessage.parts` are `TokenValue`s (`InputMessagePart`, `InputMessageTextPart`, `InputMessageTokenPart` and `tokenPlaceholder` are gone). `insertToken(trigger, item, {start, end})`, `removeToken(id)`, agent action `insertToken(trigger, value, label?)` |
| `TokenInput` `tokenDeletion`, `status`, `updateToken`, `insert` + `resolve`, drag and drop, `text/html`; `TriggerMenu` status and empty | **`GlazeInputMessage.tokenDeletion: TokenDeletion.whole \| select \| revert`** (UI SDK's names; its default is `whole`, so Glaze's is too): `planDeletion(value, selection, unit, forward:, policy:, armed:)` plans it (`Deletion.armed` is the token a `select` press selected, `replacement` the reverted text), `TokenFieldEditor` holds the armed id and forgets it when the selection is anything but that token; the selected chip wears the token input's ring (`brand.focusRing`, an opaque neutral fill, the tint of the text selection hidden for a selection of tokens alone); a line deletion and a selection never arm; one undo step (the removal; selecting adds none). **Pending tokens**: `Token.status` (`pending` / `unresolved`, UI SDK's two) with `TokenPatch` (`label`, `value`, `type`, `data`, `status`, `resolve`); `InputMessageController.insert(content, {range, resolve})` (UI SDK `insert`: text, a `Token` or a `TokenValue` at the range, else the caret, else the end; a token gets a space after it unless white space follows), `insertToken(..., resolve:)`, `GlazeTrigger.resolve` (UI SDK `onSelect` returning a Promise: inserted at once pending, settled by the future, removed with "Couldn't add" if it fails; the answer is a then-callback guarded by `dispose`), `updateToken(id, TokenPatch)` (rewrites the draft and every history step, no undo step, no caret move; settling a pending token says "… ready"). A pending chip shows a `GlazeSpinner` (12px) in place of its icon; every chip's accessible hint is `describe(token)` ("node", "node, loading"). The public handle is `GlazeInputMessageController` (`controller:`): `insert`, `updateToken`, `removeToken`, `offsetAt(Offset)`, `dropText`, `dragData`, `tokens`. **Announcements**: `GlazeMentionAnnouncements` (one object of formatters, UI SDK's English by default: `describe`, `inserted`, `removed`, `selected`, `ready`, `failed`, `loading`, `noMatches`, `suggestions(count)`) through a polite live region joined per turn like UI SDK's `say` (a repeated message gets a trailing nbsp); the menu's status (`InputMessageController.mentionStatus`: Loading, No matches, "N suggestions. Up and Down to choose, Enter to insert") is said 350ms after typing pauses; the highlighted option keeps its live region. **Menu empty / loading**: `mentionsEmptyLabel` (default "No matches"; null closes the menu as UI SDK does without an empty part; `TriggerMenuController(showEmpty:)`), the loading row (`loadingLabel`); with an open empty list Enter is consumed and Tab moves on (UI SDK's keyboard). **Drag and drop**: a chip is a `Draggable` (a mouse drags at once; on iOS and Android a long press): the drop target is the field, the drop point is `RenderEditable.getPositionForPoint`, a caret (the focus ring colour) shows there, the preview follows the pointer; `planMove` is the value operation (remove, insert at the shifted offset, ids kept, range rule), one undo step; dropped on its own place nothing happens. Across apps Flutter has no text drag and drop and Glaze takes no plugin: `GlazeInputMessage.onTokenDragOut(token, data, position)` reports a chip dropped where no part of the composer took it (`data` is `controller.dragData(token)`: the codec text, the label with `copy: label`), and `controller.dropText(codecText, {at: Offset, offset: int})` takes text dropped by another app (parsed with the codec: tokens survive with fresh ids and their trigger's glyph; one undo step). **Rich clipboard**: UI SDK does write `text/html` (a `<span data-ui-tokens="codec text">labels</span>`) beside `text/plain` on copy, cut and drag, and reads the attribute first on paste and drop; Flutter's `Clipboard` is text only, so `GlazeInputMessage.clipboard: GlazeRichClipboard?` (`write(plain:, html:)`, `read()`) is the app's hook (`richClipboardHtml`, `codecTextOfHtml` are the ported carrier); without it the composer is text only, the codec text. Different from UI SDK: only a chip drags (UI SDK moves any selection, text included), no `pendingAnnouncement` after 1s, an `unresolved` chip has no look of its own (its description says so), a loader is not debounced or aborted, the `revert` and `select` announcements are English formatters like the rest |
| — | Send payload: `InputMessageSend.text` stays the plain projection (each token as trigger char + label) and gains `parts: List<InputMessagePart>` (sealed: `InputMessageTextPart(text)` / `InputMessageTokenPart(trigger, type, value, label)`; outer white space trimmed; always set, text-only without triggers). `QueuedMessage.parts` keeps them through enqueue, dispatch, `steerQueued` and `editQueued` (which restores the tokens); queued cards read as the plain text. History recall restores plain text only (no tokens). Limits: copy puts U+FFFC on the clipboard (no token round trip), undo does not bring back a removed token, the IME composing underline is not drawn while tokens are present, a loader is not debounced or aborted |
| — | Localizable text (no more fixed English): `GlazeInputMessage` and `GlazeQueuedStack` take `attachmentCountLabel: String Function(int)` (default `englishAttachmentCount`, "N attachment(s)"; `QueuedMessage.labelWith(fn)`), `queuedItemLabel(index, count, label)`, `queuedItemHint`; the composer also `queuedLabel`, `removeQueuedLabel(label)`, `removeFileLabel(name)`, `suggestionsLabel`, `suggestionHint(suggestion)`, `dropLabel`, `dispatchedLabel(remaining)` (default `englishDispatched`), `mentionsLabel`, `loadingLabel`. Key names (the Tab keycap) are not localized |
| Queued row double click anywhere on the row | the label takes the double click, so the row's buttons are not held back by the double-tap recognizer |
| `GlazeFieldControl` | adds `valid` |
| `GlazeAgentDisclosure.onOpenChange(bool)` after the write | `onOpenChange(bool, ChangeDetails<bool, CollapsibleOpenReason>)` before it |
| `GlazeThinkingSteps` without a callback | `onOpenChange(bool, ChangeDetails<bool, CollapsibleOpenReason>)` |
| `GlazeToastDismissReason` (`timeout`, `action`, `close`, `escape`, `dismiss`); `onDismiss(reason)` after removal | `ToastDismissReason` (`timeout`, `closePress`, `swipe`, `escapeKey`, `action`, `imperative`); `onDismiss(next, details)` before removal, `cancel()` keeps the toast |
| `GlazeToastType`, `…Action`, `…Cancel`, `…Data`, `…Item` classes | typedefs of the behavior layer's `ToastType`, `ToastAction`, … |
| — | Swipe to dismiss on dismissible toasts; each toast has a screen reader "Dismiss" action |
| — | `CommitDetails`, `GlazeCommitCallback`; `AgentAction`, `AgentRegistry` (`behavior.dart`), `RawAgentSlot`, `agentSemanticsActions` (`raw.dart`) |
| — | `GlazeWaterfall(items, value, onValueChange, expanded, onExpandedChange, range, format, barLabel, columns, marks, ...)`; `GlazeWaterfallSpan`, `GlazeWaterfallColumn`, `GlazeWaterfallMark`; `WaterfallValueReason`, `WaterfallExpandedReason` (`glaze.dart`) |
| `GlazeListboxActivation` enum | typedef of `ListboxActivation` |
| — | New libraries `package:glaze/behavior.dart`, `package:glaze/raw.dart`; `glaze.dart` exports `ChangeDetails`, `ChangeReason`, `ChangeSource`, `ChangeOutcome`, `ListboxChangeReason`, `ListboxActivation`, `SelectOpenReason`, `SheetChangeReason`, `SnapPoint`; since the popups batch `MenuOpenReason`, `MenuItemChangeReason`, `PopoverOpenReason`, `AlertDialogOpenReason` |

## rill v0.2.1 → v0.7.0: what bit

- **Every `watch` / `effect` apply** is `(value, previous, onCleanup)` returning `void`: 63 sites
  in the package, 5 in the gallery, all mechanical (`return null;` removed, cleanup through
  `onCleanup`). Use `_` for each unused parameter (`unnecessary_underscores` rejects `__`).
- **`ReactivePainter`**: `draw` → `paint`, every `shouldRepaint` deleted (31). A painter repaints
  when `ReactivePaint` gets a non-identical instance or a signal it read changes; painters built
  in `build` (all of Glaze's) behave as before.
- **No `RillScope`**: the gallery's `main` calls `debugInstallRillGuards` after
  `WidgetsFlutterBinding.ensureInitialized()`; tests use `tester.mountApp` without it.
- **`Task.expect` removed**: `final asked = Unchanged(x)` at the start, `tx.require(asked)` in the
  `publish` (`test/behavior/change_test.dart`).
- **Frame-time writes defer effects** (v0.3.1, v0.7.0): a `watch` woken by `sync` or a bridged
  notifier applies after the frame. Anything a build needs from configuration is `computed`.
- **A new signal identity is a new owner**: `RawSheet` (like `GlazePopup`) rebinds when the
  `open` / `snapPoint` signal it is given changes identity; creating that signal inside a
  `Reactive` builder makes a new controller every rebuild, and `rill_create_in_build` does not
  report it there (reported to rill: `.scratch/rill-v070-create-in-builder/`).
- **v0.7.1's lint reports creations inside builder closures** (`Reactive`, `Builder`,
  `OverlayEntry`'s builder): a `signal(true)` handed to a widget there is a new signal every
  rebuild. One test did it (`drawer_test`); hoist it to the test body or a State field.
- **Flutter trap met on the way**: a `FocusScopeNode.context` stays set after its `FocusScope`
  unmounts; check `context.mounted` before using it (`RawSheet._focusFirst`).
