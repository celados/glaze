# State params: controlled / uncontrolled (breaking)

Every component's state follows UI SDK's shape, with reading and writing separated statically
(Solid accessor + setter, UI SDK `value` + `onValueChange`, Flutter `value` + `onChanged`). The
earlier "pass a `Signal` and the component writes it" is gone, and so is any runtime check of what
a readable is (an upcast `Signal` was written, a read-only view was only a convention). Design:
[behavior-layer.md section 3](behavior-layer.md).

| Param | Meaning |
| --- | --- |
| `value: Readable<T>?` | **Controlled.** The component only reads it and never writes it. A `Signal`, a `computed` or a store accessor all work (a tracked read, not a snapshot). A new instance on rebuild is followed. |
| `onValueChange: GlazeChangeCallback<T, R>?` | The only way the component asks for a change: `(next, ChangeDetails)` with `reason`, `source`, `cancel()`, `override(v)`. In a store it calls an action. |
| `defaultValue: T` | **Uncontrolled.** The component owns an internal signal starting here and writes it itself: the callback runs first, then the write unless canceled (an override writes the override). |

(`value` is `open`, `checked`, `snapPoint`, `expanded`, ... per component, below; the callback and
default follow: `onOpenChange` / `defaultOpen`.)

- **Controlled outcome.** `cancel()` and `override()` are accepted; there is nothing to write.
  `ChangeOutcome.committed` means asked and not canceled, `overridden` asked and overridden. The UI
  shows the readable, so it moves only when the app updates its source (in the callback or later);
  that is followed with no second callback. `onValueCommit` (OTP) runs when the change was written,
  that is uncontrolled, or controlled and followed by the app.
- **Uncontrolled** has no app write path except controllers and agent actions (they go through the
  same funnel and the callback).
- **App writes.** Controlled: the app writes its own source and the component follows. Uncontrolled:
  none; use `value` if the app needs to write.
- **Swapping** between controlled and uncontrolled after mount is a mistake (UI SDK warns); debug
  builds assert.
- Not every state can be uncontrolled: entries rebuilt on every build (a menu's checkbox and radio
  group entries) cannot hold state and are controlled only.

## Mechanical rewrite

| Before | After |
| --- | --- |
| `value: s` where the component wrote the `Signal` | `value: s, onValueChange: (v, _) => s.value = v` |
| the same over a non-null `Signal<T>` on a single-choice control (radio group, segmented control, tabs, nav menu, select, menu radio group; not a listbox, which can deselect) | `onValueChange: (v, _) { if (v != null) s.value = v; }`: their value is `T?` on purpose (UI SDK types it `T \| null`: null checks nothing, as a controller or form reset may ask); a user never deselects, so the check only satisfies the type |
| `value: s, onValueChange: (v, d) { log(v); }` | `value: s, onValueChange: (v, d) { log(v); s.value = v; }` (a callback that cancels writes nothing: write after the cancel check, or `if (!d.canceled)`) |
| `value: store.x, onValueChange: (v, d) { d.cancel(); store.setX(v); }` (cancelled and dispatched, the store writes itself) | `value: store.x, onValueChange: (v, _) => store.setX(v)`: drop the `cancel()`, nothing is written by the component |
| `value: store.x.select((s) => ...)` or `computed(...)` as a read-only view | unchanged, plus an `onValueChange` that dispatches (without one the control cannot change) |
| no `value`, state kept by the component | unchanged, or `defaultValue: v` for a non-empty start |
| a test or app that *overrode* via a callback on a shared signal (`d.override(x)`) | uncontrolled: `defaultValue` (the override is written); controlled: write the value you want in the callback |
| `d.cancel()` to veto | unchanged: do not write your source |

## Per component, old to new

Callbacks keep their `(next, ChangeDetails<T, Reason>)` shape; only the names that changed are listed.

| Component | Before | Now |
| --- | --- | --- |
| `GlazeSwitch`, `RawSwitch` | `checked: Signal` (two-way) | `checked` / `onCheckedChange` / `defaultChecked` |
| `GlazeRadioGroup`, `GlazeSegmentedControl`, `GlazeTabs`, `GlazeNavMenu` (and raw) | `value: Signal` | `value` / `onValueChange` / `defaultValue` |
| `GlazeSelect` | `value`, `open` | `value` / `onValueChange` / `defaultValue`; `open` / `onOpenChange` / `defaultOpen` |
| `GlazeListbox` | `value` | `value` / `onValueChange` / `defaultValue` |
| `GlazeMultiListbox` | `values`, `onValuesChange` | `values` / `onValuesChange` / `defaultValues` (UI SDK uses `value` for both; Glaze keeps two typed params) |
| `GlazeMenu`, `GlazePopover`, `GlazeAlertDialog`, `GlazeDrawer`, `GlazeAgentDisclosure`, `GlazeThinkingSteps`, `RawCollapsible` | `open` | `open` / `onOpenChange` / `defaultOpen` |
| `GlazeDrawer`, `RawSheet` | `snapPoint` | `snapPoint` / `onSnapPointChange` / `defaultSnapPoint` |
| `GlazeMenuSubmenu` | `open` | `open` / `onOpenChange` / `defaultOpen` (the level controller keeps its own) |
| `GlazeMenuCheckboxItem` | `checked: Signal` (written by the row) | `checked` (required) / `onCheckedChange`: controlled only |
| `GlazeMenuRadioGroup<T>` | `value: Signal<T>` | `value` (required) / `onValueChange`: controlled only |
| `GlazeInput`, `GlazeTextarea` | `text` | `value` / `onValueChange` / `defaultValue` |
| `GlazeField.input` | `text: Signal<String>` | `value` / `onValueChange` / `defaultValue` |
| `GlazeOtpInput` | `value` | `value` / `onValueChange` / `defaultValue` (+ `onValueCommit`) |
| `GlazeFileInput` | `files` | `value` / `onValueChange` / `defaultValue`; `GlazeFileInput.add(value, incoming, onValueChange:)` takes the readable and asks |
| `GlazeTokenInput` | `tokens`, `text: Signal<String>` | chips `value` / `onValueChange` / `defaultValue`; draft `inputValue` / `onInputValueChange` / `defaultInputValue` |
| `GlazeTable`, `RawTable` | `sort`, `selection` | `sort` / `onSortChange` / `defaultSort`; `selection` / `onSelectionChange` / `defaultSelection` |
| `GlazeWaterfall`, `RawWaterfall` | `value`, `expanded` | `value` / `onValueChange` / `defaultValue`; `expanded` / `onExpandedChange` / `defaultExpanded` |
| `GlazeInputMessage` draft | `value: Signal<TokenValue>` + `onTokenValueChange` | `value` / `onValueChange` / `defaultValue` (`TokenValue`) |
| `GlazeInputMessage` plain text | `text` + `onValueChange` (String) | `text` / `onTextChange` / `defaultText`; one draft channel only (`value` or `text`, never both) |
| `GlazeInputMessage` queue, files | `queue`, `files` | `queue` / `onQueueChange` / `defaultQueue`; `files` / `onFilesChange` / `defaultFiles` |
| `GlazeQueuedStack` | `queue` | `queue` / `onQueueChange`: a view of the queue, controlled only; pass `onQueueChange` too (`(q, _) => composer.queue…` or the composer controller), or a drag reorder asks nobody and the stack stays put |
| `GlazeMessageScroller` | `atBottom: Signal<bool>` (written by the scroller) | `atBottom` / `onAtBottomChange` (a `ValueChanged<bool>`) / `defaultAtBottom`; an app drives follow and "scroll to end" by writing its own source |

Controllers take the same: `value` (a `Readable`) in the `*Inputs`, the initial value as a
constructor argument (`initial`, `defaultOpen`, ...). A raw widget that rebuilds its controller
when `open` or `snapPoint` swap (`RawSheet`) asserts on a controlled / uncontrolled swap.

Deviations from UI SDK names: the multi-listbox keeps `values`; the token input's draft
(`inputValue` family) and the composer's plain `text` channel have no UI SDK counterpart (its
TokenInput has only the token value); menu checkbox and radio-group entries have no
`defaultChecked` / `defaultValue` (entries are rebuilt per build); `GlazeMessageScroller.atBottom`
is state, not an output only, so a read-only one is asked and stays put.

## Call-site shapes

| Site | Before | After |
| --- | --- | --- |
| `GlazeSegmentedControl` / `GlazeTabs` / `GlazeNavMenu` / `GlazeListbox` / `GlazeSelect` over a store signal (`devView`, `nodeView`, `histRange`, `settingsTab`, `view`, `group`, `histApp`, `keepDays`, `theme`, `trafficRange`) | `value: store.x` | `value: store.x, onValueChange: (v, _) { if (v != null) store.x.value = v; }` (or the store's action; see the non-null row above) |
| `GlazeRadioGroup` over `routeMode`, whose callback cancels and dispatches (`settings_page`) | `onValueChange: (m, d) { d.cancel(); if (m != null) store.setMode(...); }` | `onValueChange: (m, _) { if (m != null) store.setMode(...); }` (drop the `cancel()`; `setMode` writes `routeMode`) |
| `GlazeInput` / `GlazeTextarea` text signals (`chat.query`, `chat.draft`, `histQuery`, `ob.link`) | `text: s` | `value: s, onValueChange: (v, _) => s.value = v` |
| `GlazeField.input(text: _name)` | `text: _name` | `value: _name` with `onValueChange: (v, _) => _name.value = v` |
| `GlazeFileInput(files: ob.files)` | `files: s` | `value: s, onValueChange: (v, _) => s.value = v` |
| `GlazeOtpInput(value: ob.code)` | `value: s` | `value: s, onValueChange: (v, _) => s.value = v` |
| `GlazeMessageScroller(atBottom: _atBottom)` | `atBottom: s` | `atBottom: s, onAtBottomChange: (v) => s.value = v` |
| `GlazeThinkingSteps(open: run.open, defaultOpen: false)` | both given | `open: run.open, onOpenChange: (o, _) => run.open.value = o`; drop `defaultOpen` (it applies only without `open`) |
| `GlazeDrawer(open: open, onOpenChange: (o, _) { if (!o) store.peer.value = null; })` | the drawer wrote `open` | `onOpenChange: (o, _) { open.value = o; if (!o) store.peer.value = null; }` |
| `GlazePopover(open: _popover)`, `GlazeAlertDialog(open: _open)` over a local signal | `open: s` | `open: s, onOpenChange: (o, _) => s.value = o` |
| `GlazeListbox` used as a command list with no `value` (`gate.dart`) | `onValueChange` only | unchanged (uncontrolled; ask, no value kept) |
| `GlazeMenuRadioGroup<String?>` over `s.current` (`sidebar.dart`) | `value: s.current` | `value: s.current, onValueChange: (v, _) => s.switchProfile(v)` (the sidebar's own action) |
| Triggers (`t.open`, `m.open`, `t.toggle`) passed to `GlazeButton.expanded` / `active` | `Readable<bool>` | unchanged |
