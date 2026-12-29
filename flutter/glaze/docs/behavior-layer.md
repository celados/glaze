---
type: Decision
title: A behavior layer for Glaze Flutter, after UI SDK's model
status: implemented for Listbox, MultiListbox, Select and Drawer on rill v0.7.0 (2026-11-21); the remaining components migrate in batches (migration-behavior-layer.md)
description: >
  Split Glaze Flutter's components into pure-Dart behavior controllers, headless raw widgets and
  Glaze painters; adopt UI SDK's change contract (reason, source, cancel) on rill Signals; port
  UI SDK's DOM-free algorithms as code with their tests; the gesture, semantics and render-layer
  work a mobile build needs; the spike that decides it.
---

# A behavior layer for Glaze Flutter

## Context

Web Glaze sits on UI SDK, which ships behavior as a public layer: a primitive holds state, an API
and parts; behaviors compose (`createViewport` + `createMove` + `createConnect` is a node canvas);
every visible change passes one funnel with a reason; state reaches styling as attributes; a
framework adapter only renders. Glaze adds the look, and when its styled component does not fit,
an app drops to the primitive.

Glaze Flutter ports UI SDK's behavior "as specs, not code" ([README](../README.md)). Behavior and
painting live in each component file: `listbox.dart` 1101 lines, `drawer.dart` 1002, `menu.dart`
851, `tabs.dart` 716. `lib/src/foundation/` holds a few shared pieces (`GlazePressable`,
`GlazeRovingFocus`, `GlazePopup`, fluid hover). The consequences:

- No layer below the styled component. An app whose need the component does not fit has nothing
  to compose from.
- Each component re-implements its behavior; a new one copies, a fix lands once per copy.
- The surfaces UI SDK's sink shows (sheets with detents, swipe actions, reorder, canvas) cannot be
  assembled; each would be another monolith.
- Behavior is tested only through painting.

A mobile, agent-native app (with an eval plane agents drive) makes this urgent: touch
gestures, platform screen readers and agent operation all need behavior that is separate from the
look and declared once.

## Decision

### 1. Layers

| Layer | Holds | Imports Flutter |
| --- | --- | --- |
| Tokens, motion | As today | Motion: yes |
| **Behavior** (`lib/src/behavior/`, public `package:glaze/behavior.dart`) | Controllers and algorithms: state machines, selection, focus order, typeahead, gesture physics and spring solvers, sheet and swipe reducers. State in rill, exposed as `Readable`s | **No**: `package:rill` and `dart:*` only. A test fails on any import of `package:flutter`, `dart:ui` or another Glaze layer. Run with `flutter test test/behavior/` (the package depends on the Flutter SDK, so plain `dart test` does not resolve) |
| **Raw widgets** (`lib/src/raw/`, public `package:glaze/raw.dart`) | Connect a controller to the tree: `FocusNode`, `Shortcuts` / `Actions`, `Semantics`, `TapRegion`, gesture recognizers, `OverlayPortal`; hand typed state `Readable`s to a builder. No look | Yes |
| Components (`lib/src/components/`) | A raw widget plus Glaze painters and motion | Yes |
| Patterns | Compositions, as today | Yes |

`raw.dart` re-exports `behavior.dart`; the change types (`ChangeDetails`, `ChangeReason`, `ChangeSource`) are also exported by `glaze.dart`, since a styled component's caller writes `onValueChange` too.

The web rule carries over: when a component's structure does not fit, build on the raw widget.
Components take data (`label`, `icon`), never free-form children; raw widgets take builders.

### 2. Controllers and raw widgets, not a `definePrimitive` kernel

UI SDK's `definePrimitive` (options schema, string-keyed slots, `live` / `selects` bookkeeping)
exists because one definition serves five frameworks, the DOM is string attributes, and React
re-renders whole trees. None of that holds here: one host, static types, and rill already updates
the reader of each signal. A Dart mirror would end in string keys and erased types, or in generic
boilerplate (rill's own lesson: proposal §15).

So the shape is Flutter's own (`RawMenuAnchor`, `RawAutocomplete`):

- **A controller** is a plain `final class` (`ListboxController<T>`, `SheetController`) that owns a
  rill `Scope` and its signals, and exposes `Readable`s and methods. Reuse is composition: a
  controller holds a `SelectionModel<T>`, a `Typeahead`, a `FocusOrder`.
- **A raw widget** (`RawListbox<T>`, `RawSheet`) creates or takes its controller, wires it to the
  tree, and calls `builder(context, state)` where `state` is a typed record of `Readable`s
  (`OptionState { selected, highlighted, disabled }`). Painters read those in a `ReactivePainter`;
  a value read only at paint never rebuilds.
- What UI SDK calls `live` needs no declaration: a per-frame value (drag offset, lit index) is its
  own signal, read only by the render layer (section 6).

### 3. The change contract

State params follow UI SDK's controlled / uncontrolled shape, with reading and writing separated
statically (below, "Controlled and uncontrolled"); `Readable<T>` for other inputs; plain values for
configuration. Added:

- **One funnel.** Inside behavior, a user or agent change to semantic state (`value`, `open`, a
  target detent) never writes a signal directly. It calls
  a typed request per key (`requestValue`, `requestValues`, `requestOpen`, `requestSnapPoint`), which
  returns a `ChangeOutcome`:
  `unchanged | committed | overridden | canceled | superseded`. The semantics follow UI SDK's
  `kernel/change.ts`, tracked **per state key** (a `changing` value and an `asked` count each):

  1. `next` equals the value this key is already changing to (an inner echo) → `unchanged`,
     nothing counted. Otherwise count the request as asked for this key; if `next` equals the
     current value → `unchanged`, no callback.
  2. Otherwise build `ChangeDetails<T, R> { reason, source, cancel(), override(T value) }` and call
     the caller's `onChange(next, details)` synchronously, with `changing[key] = next`.
  3. After the callback, in this order: `cancel()` was called → write nothing, `canceled` (cancel
     wins over any override); a request for the same key was made inside the callback → the inner
     one decided, the outer writes nothing, `superseded`; `override(v)` was called (the last call
     wins) → write `v`, `overridden` (`override(next)` is `committed`); otherwise write `next`,
     `committed`.
  4. `changing` is restored in a `finally`, so a callback that throws leaves no in-flight state.
     `asked` is a monotonic count and is never restored: restoring it would hide an inner request
     from the outer one and break the `superseded` row.

  Re-entry, as a table the spike asserts (callback count, inner and outer outcome, final value):

  | Current `A`, outer asks `B`; inside the callback… | Inner | Outer | Final |
  | --- | --- | --- | --- |
  | …a request for `B` (a view echoing it back) | `unchanged`, no callback, not counted as asked | `committed` | `B` |
  | …a request for `A` (undo) | `unchanged` (equals the current value), but it counts as asked | `superseded` | `A` |
  | …a request for `C` | its own callback; `committed` | `superseded` | `C` |
  | …a request on another key | independent | unaffected | both |

  A `superseded` outer request starts no nudge and moves no anchor: the inner request already
  did what it decided. `override` is a Glaze extension (UI SDK clamps by an inner request); both
  routes are allowed and give the same final value.
- **The callback never writes the signal itself**, by contract. No runtime check: comparing
  `peek()` around the callback would flag a legal inner request and miss an illegal `A→C→A`,
  which has already advanced the revision.
- **One commit per change.** The semantic value and the behavior state that goes with it (a
  selection's anchor, the highlighted option, a sheet's target detent) are written in one rill
  `batch` by the controller, so no reader, `watch` included, sees the new value with the old
  anchor. Flutter-side reactions (start a settle, move focus, announce) are driven from one place:
  the raw widget's `watch` on the committed state, never also from the caller of `request` reading
  the outcome. A change that writes nothing (`unchanged`, `canceled`, or an override to the
  current value, which rill does not even notify) still needs a visual reaction mid-drag; the
  controller raises it explicitly (a `settleTo(detent)` the raw widget follows), not by waiting
  for a notification that will not come.
- **Continuous state is outside the funnel.** Per-frame values (drag offset, rubber-band extent,
  the fluid hover's lit index) are plain signals the behavior writes; only the semantic change at
  the end of a gesture goes through `request`. A 60-frame drag calls `onChange` at most once.
- **Reasons and sources.** `ChangeReason` is a shared `abstract interface class` (with properties
  such as `isDismissal`); each controller declares a closed `enum` implementing it
  (`enum SheetChangeReason implements ChangeReason { drag, escapeKey, outsidePress, back, … }`) and
  its callbacks take `ChangeDetails<T, SheetChangeReason>`, so a component's callback switches
  exhaustively (an analyzer fixture: the full switch passes with no `default`, one branch removed
  fails) while an app's logging and eval plane handle any
  `ChangeReason`. Names follow UI SDK's `ReasonVocabulary` where one fits. `ChangeSource` is
  `mouse | touch | stylus | keyboard | accessibility | agent | system | programmatic` (`system`:
  the platform's back gesture or key); `accessibility`
  covers a screen reader's tap or custom action (UI SDK's `virtual`).
- **Controlled and uncontrolled: three params per state, never a param that means both.** Every
  state (`value`, `values`, `open`, `checked`, `files`, `queue`, `sort`, `selection`, `expanded`,
  `snapPoint`, the text of an input, a scroller's `atBottom`) is exposed as UI SDK exposes it
  (Solid: accessor + setter; UI SDK: `value` + `onValueChange`; Flutter: `value` + `onChanged`):
  - `value: Readable<T>?` (named `open`, `checked`, `snapPoint`, ... per UI SDK): **controlled**.
    The component only reads it and never writes it, whatever it is underneath (a `Signal`, a
    `computed`, a store accessor): the read is fine-grained (a tracked read, not a snapshot).
  - `onValueChange: GlazeChangeCallback<T, R>?` (`onOpenChange`, ...): the only way the component
    asks for a change, `(next, ChangeDetails)` with the reason, the source, `cancel()` and
    `override()`. In a store it calls an action. A shared signal is `value: s, onValueChange:
    (v, _) => s.value = v`.
  - `defaultValue: T?` (`defaultOpen`, ...): **uncontrolled**. The component owns an internal
    signal starting there and writes it itself, through the funnel: the callback runs first, then
    the write unless canceled (an override writes the override).

  `ChangeFunnel` is built statically from whether `value` was given: either with the app's
  read-only `Readable` (`ChangeFunnel.controlled`, or the `controlled` setter a controller sets
  before each request) or with the internal `Signal` it owns. It never asks what the readable is
  at runtime: judging "may I write" by type is a hole (an upcast `Signal` would be written, a
  read-only view is only a convention), and `rill_cast_to_signal` is deliberately un-ignorable.
  Swapping between controlled and uncontrolled after mount is a mistake (UI SDK warns): the
  funnel asserts in debug builds. A different `value` readable on rebuild is followed. Consequences:
  - **Controlled outcome.** `cancel()` and `override()` are accepted and there is nothing to
    write: `committed` means *asked and not canceled*, `overridden` *asked and overridden*, with
    nothing in the state; the UI keeps showing the readable until the app updates its source
    (in the callback or later), which is followed like any outside write with no second callback.
    Callers that act on a committed change (clearing a token input's draft, a composer's send)
    treat it as the app's acceptance. Commit callbacks (`onValueCommit`) report a value that was
    written, so they run when uncontrolled, or when a controlled app followed the change.
  - **Uncontrolled has no app write path** except controllers and agent actions (which go through
    the funnel): the app does not hold the signal.
  - **Anchors and derived state follow the readable.** A selection anchor is stored with the
    selection it describes (`at`, the asked set) and `anchorState` is valid only while the
    readable's selection has those members: an unfollowed controlled selection carries no anchor,
    one the app follows with exactly what was asked has it. Highlights follow focus, not the
    value. A composer's draft keeps its tokens against the asked text, so a controlled `text` the
    app follows with that text keeps them; an edit that changed nothing records no history step.
  - **Motion that anticipated the write settles back.** A sheet's drag dismissal or snap that the
    app has not followed settles on the readable's state (a nudge for a close request);
    a state that the app updates synchronously inside the callback does not.
  - **Text fields**: an `EditableText` edit is asked (`input-change`) and the field is put back
    on the readable's text unless the app followed (as a React controlled input).
    `GlazeTokenInput.inputValue` (the draft before it becomes a token) has its own
    `onInputValueChange` and `defaultInputValue`.
  - **Declarative entries** rebuilt on every build (a menu's checkbox and radio-group entries)
    have no place to keep state: they are controlled only (`checked` / `value` required).
  - **Outputs are callbacks**, never a param the component writes: a scroller's `atBottom` is
    controlled state like the rest (`onAtBottomChange`, `defaultAtBottom`).
  - **Agent actions** go through the same funnel: on a controlled control they ask, and write
    nothing.
  The per-component names and the rewrite for existing callers are in
  [migration-state-params.md](migration-state-params.md).
- **A write from outside is authoritative.** The app setting its own source (the signal it passed as
  `value`) is a programmatic change and never calls `onChange`. The controller derives what depends on it with `computed`;
  the raw widget follows it with `ReactiveState.watch` for Flutter-side effects (motion,
  `FocusNode`, overlay, announcements). Controllers create no effects that write during
  construction: a controller is often built in `initState`, where a first synchronous write hits
  rill's write-during-frame guard (F4).
- **Async decisions** cancel in the callback and start a rill `Task`; its publish writes the signal
  when the server agrees. Writing then reverting would advance the signal's revision twice and make
  every `Task` that `expect`s it conflicted (rill C3a rejects A→B→A); cancelling before the write
  does not.
- **Anchors** move only on `committed`, never on `overridden` or `superseded`, and are derived with
  `computed` rather than kept by a subscription. A controller owns a rill `Scope` only when it
  starts tasks or effects; Listbox and Select need none.
- **Configuration and ownership.** Plain configuration (`items`, `snapPoints`, `dismissible`)
  reaches the controller as a `Readable` the raw widget owns, never by writing controller signals
  in `initState` or `didUpdateWidget`. When the widget's configuration changes, the raw widget
  hands the controller the new input through a source the controller already depends on (the
  exact mechanism is settled by slice A's acceptance case: same controller, items replaced, the
  highlighted item removed; the focus order is current before the next key press), never a fresh
  constant `Readable` the old computeds do not see.

  **Widget configuration enters through rill's `WidgetInput` (decided with rill, 2026-11-20).**
  rill rejects a write in `didUpdateWidget`, even to a signal the raw widget owns (F4), and both
  slices hit it (Listbox `items`, Sheet snap points and reduced motion). The spike's post-frame
  write leaves controller-derived state one frame stale and costs a second build. rill adopted the
  Claude + Neon proposal:
  - `ReactiveState.input<T>(initial, {equals, name})` returns a `WidgetInput<T>`: not a `Signal`,
    it exposes `readable`, and `sync(T)` is legal only in the owner's `didUpdateWidget` /
    `didChangeDependencies`. Raw widgets hand `readable` to their controller; `equals` keeps a
    freshly built configuration object from propagating when nothing changed.
  - Readers must sit in the owner's subtree (an `OverlayPortal` child counts); they update in the
    same frame. Any other reader is a debug error (`RILL_WIDGET_INPUT_ESCAPED`).
  - Effects a frame-time write triggers run after the frame (rill v0.3.1), so a raw widget's
    `watch` never applies during build.
  - It shipped in rill v0.7.0, after v0.5.0 removed the implicit build Scope, together with
    `ReactiveTransform` / `ReactiveOpacity`. `RawListbox`, `RawSelect` and `RawSheet` are on it
    (see "Implementation").
  - Layout-measured values (the sheet's height on resize) stay post-frame for now: a value written
    back at layout cannot drive this frame's build. `SheetController.measure` first becomes a pure
    derivation (resting extent computed, only motion written), then a layout-input path is
    evaluated with a second consumer.
  - rill v0.3.0 renamed `.listenable` → `toListenable()` and `.signal` → `toReadable()`.
  - rill v0.3.1 (`docs/migration.md#v031` in rill) runs every effect and `watch` triggered by a
    bridged notifier sync after the frame, whatever the phase, events included; the reading
    Element still updates at once. For this layer: behavior state lives in rill signals written
    directly by the funnel and event handlers, never relayed through a Flutter notifier
    (`ScrollController`, `FocusNode`, `TextEditingController`) when the effect must run in the
    same frame; a value the frame needs from a notifier is derived with `computed`, not pushed by
    a `watch`. Once `WidgetInput` lands, `sync` in `didUpdateWidget` becomes this channel's main
    source.
- **Popups go through the funnel.** A raw widget that opens an overlay owns the anchor, the portal
  and the controller together, so a trigger opening it calls `requestOpen` like any other change
  (in the spike the sheet's controller lives inside the overlay and the trigger writes the signal
  directly). `GlazePopup.onOpenChange`, called after the write and for outside writes too, is
  replaced by the funnel. A controller or `Signal` passed in is the caller's: the raw
  widget never disposes it, and when `didUpdateWidget` sees a new instance it stops its `watch`es
  and binds again (first apply after the frame, `previous == null`), as `GlazePopup` does today; a
  first apply still pending for the old controller must not act on the new one.
- `request` runs only from event handlers (pointer, key, gesture, back, agent), never in `build`,
  `initState`, `didUpdateWidget` or `dispose`.

### 4. Composition granularity

Share what is actually shared, as UI SDK does:

- Building blocks used everywhere: `FocusOrder` (enabled items in order), roving focus,
  `Typeahead`, `RawPopup` (presence, placement, dismissal, focus return).
- `ListboxController` (with `SelectionModel`) serves Listbox, Select and a future Combobox.
- Menu is its own controller on the building blocks: heterogeneous rows (action, checkbox, radio,
  submenu), Tab closes, hover moves focus, no selection model. UI SDK's menu shares only item types
  with its listbox.

### 5. Port code, not only specs

UI SDK core's DOM-free modules are ported to `lib/src/behavior/` as Dart, each with its upstream
tests turned into Dart test cases, an attribution header naming the upstream file and commit SHA
(so a later sync diffs from it) and an entry in a `NOTICE` (Apache-2.0).
Candidates, in order of need: selection model, typeahead, `fuzzyScore` / `matchRanges`, the sheet
machine with snap points and hand-off decision, projection and rubber band, `solveSpring`,
swipe-actions reducer, reorder index math, tree collection, span stacking.

The sheet's `content-scroll.ts` is not ported as is: its `scroll` and `fling-scroll` effects
assume a captured pointer and drive `scrollTop` by hand. In Flutter the scroll stays Flutter's
(section 8); only the decision of who consumes a delta comes across.

Typeahead folds Latin diacritics with a table: Dart has no `Intl.Collator`, so locale rules
(Swedish `ä`, Turkish `ı`) are not honored yet.

Not ported: DOM attributes and ARIA wiring, tab order, top layer, server rendering, the direction
provider (`Directionality`), the virtualizer (slivers), text editing (`EditableText`), the velocity
tracker (Flutter's `VelocityTracker.withKind`). Units differ: Flutter reports px/s, UI SDK's physics
takes px/ms; convert at the raw-widget boundary.

### 6. Per-frame updates never rebuild

A drag, a fling or a spring moves render objects, not widgets: values live in signals read at
paint, layout or composite. rill_flutter ships `ReactivePaint` today; `ReactiveTransform` and
`ReactiveOpacity` are listed in rill's proposal §5.3
as waiting for a real reader. The sheet is that reader: they are added to rill_flutter before slice
B. They take over the translate and fade that `popup.dart`'s `_RenderPopupPose` (a
`RenderProxyBox`) and part of `drawer.dart`'s `_RenderDrawerStage` (a `RenderBox` that also lays
out the edge, paints the scrim and hit-tests it) do by hand; the stage keeps its layout and scrim.
One current matrix drives paint, the inverse transform in `hitTest`, `applyPaintTransform` and
semantics geometry, invalidated on every change, not only at settle: a drag paused halfway, an
interrupted settle or a screen reader exploring mid-motion must not see stale frames. A parent
whose bounds the moved child leaves must still route hits to it. Opacity does not disable hit
testing (as Flutter's `Opacity`); a caller that must block input adds `IgnorePointer`. Tests follow rill F7: hits and semantics rects at mid-drag; the old signal
written after the transform's input is replaced; a value changed while detached is hit
correctly on the first frame after re-attach. Budget, asserted
with rill_test: zero `build` calls in the sheet's content during a 60-frame drag and its settle.

### 7. Motion keeps two kinds of spring

`GlazeSpring` / `GlazeMotion` stay time-defined for state transitions (they deliberately carry no
velocity, matching motion.dev). A release (fling, swipe, throw) uses a physical spring that takes
the release velocity. Velocities are logical px/s everywhere in Glaze; they are converted once,
to px/ms, where they enter a ported solver. `VelocityTracker` samples local positions, so its
velocity is already local: do not divide by an ancestor's scale again. Under reduced motion a
state transition still runs its timed curve as an in-place fade, and a velocity settle lands at
once. The solver (`solveSpring`, settle time) is pure Dart in `lib/src/behavior/`;
the `Ticker` that drives it into a signal lives in the Flutter layer and honors reduced motion
(`glazeReducedMotion`). Grabbing a settling sheet stops the ticker and reports the live position
and velocity to the machine, which continues from there.

### 8. Touch and gestures

- `GlazePressable` today listens with a raw `Listener` (`interaction.dart:288`), outside the
  gesture arena: in a scrolling list, lifting a finger after a scroll activates whatever is under
  it. (Its `_up` checks the tracked pointer against the pressable's own bounds,
  so the failure is a scroll that won the arena while the finger lifts inside the same row, not
  another row activating.) Activation moves onto a `TapGestureRecognizer`: the pressed look starts
  at `onTapDown` (when the press deadline passes or the tap wins early; a mouse wins at once, so
  desktop keeps press-on-down), clears on `onTapCancel`, and only `onTap` activates. Enter and
  Space activation and their pressed state are unchanged. Tests: a short tap; a long press then a
  scroll; a scroll that wins before the first `onTapDown`.
- Sheets and swipe rows hand off to scrolling without changing the arena's winner, which Flutter
  cannot do mid-gesture. As `DraggableScrollableSheet` does, `RawSheet` gives the inner list a
  `ScrollController` whose `ScrollPosition` it controls:
  - `applyUserOffset` **splits** a delta at the boundary, never chooses one side: 3 logical px from
    the top detent, a 20 px upward drag moves the sheet 3 and the list 17 in the same update (and
    the reverse when collapsing).
  - `goBallistic` receives a velocity in the scroll position's coordinates, and the framework also
    calls it with `0` (layout changes, an ended hold). Only a gesture the sheet started produces a
    release request; at a boundary the running simulation's velocity is handed across; a new
    pointer down stops the old simulation at once. Open: whether a content fling that reaches the
    top carries on into collapsing the sheet; the spike leaves it to Flutter's physics (bounce or
    clamp) and the choice is made with the first real sheet.
  - Exactly one `Scrollable` (the sheet's direct list) holds the custom position; nested lists on
    the same axis scroll on their own and do not move the sheet.
  - The sheet's own drag recognizer covers the whole sheet, so it drags from any non-scrolling
    area (and a side sheet drags at all); on the direct list the `Scrollable` wins the arena, so
    every delta is still consumed once. A list too short to scroll still expands the sheet. With
    `DragStartBehavior.start` the move that wins the arena produces no update, as for any
    `Scrollable`; "deltas sum to the pointer" is per delivered update.
  - Keyboard `ScrollIntent`, semantic scroll actions and `ensureVisible` bypass `applyUserOffset`:
    they scroll the content only and never move the sheet.
  - Tests: start on the handle and on a row; a short list; `reverse: true`; iOS bouncing physics
    already overscrolled then reversed; grabbing during a settle.
  A vertical sheet passing these does not prove a horizontal swipe row's direction arbitration
  against a vertical list; that is its own test when swipe rows are built.
- The system back gesture: the drawer is an overlay on its host route, not a route of its own.
  While it is open, its `PopScope` sets `canPop: false` (decided before the gesture starts, as
  `PopScope` requires); a back attempt is then intercepted and becomes one
  `request(open, false, reason: back)`. Canceled, the overlay stays; committed, the overlay closes;
  the host route stays either way. Widget tests assert the route stack and callback count; an
  Android device checks predictive back and its preview.
- Gesture detectors in raw widgets set `excludeFromSemantics`: `RawGestureDetector`'s default
  semantics merge a whole sheet into one node with a scroll action and fight a pressable's own
  `Semantics`. `GlazePressable` reports `onActivate(ChangeSource)`; a mouse dragged past the slop
  (18 px) and released inside no longer activates (unlike a web `<button>`); nested pressables
  activate only the innermost.
- Hover is filtered by pointer kind, not by device: `GlazeFluidHover` ignores hover from
  `PointerDeviceKind.touch` and creates no motion for it, while its other layers (keyboard focus
  ring, selected and current-route backgrounds) and hover from a connected mouse or trackpad stay.

### 9. Semantics and agents

- Platform screen readers do not mirror ARIA: no `aria-controls` or active descendant, and they
  move by swipe, not by arrow keys. Actions that a gesture performs (a swipe row's actions, a
  sheet's expand, collapse, close) are `CustomSemanticsAction`s; a detent change is announced.
- A controller declares its agent actions as a typed registry (`AgentAction<C>`: id, default
  label, arguments, invoke), not method names as strings. An app's eval plane lists and calls them;
  an agent call runs through the funnel with `source: agent`. Outside an eval session it costs
  nothing.
- Only actions without arguments become `CustomSemanticsAction`s (which carry a label and no
  arguments), plus the concrete actions a raw widget expands from the current state (Expand,
  Collapse, Close; a row's Delete). An action with arguments (`select(value)`, `snapTo(detent)`)
  stays agent-only. The raw widget localizes labels from its `BuildContext`; the controller gives
  an id and a default.

## Validation: the spike

Two slices, each aimed at the largest risk on its side.

- **Slice A, behavior and contract.** Port the selection model and typeahead with their tests.
  Extract `ListboxController` and `RawListbox`; rebuild `GlazeListbox` and `GlazeSelect` on them.
  Menu only takes `FocusOrder`, roving focus and `Typeahead` from the shared blocks; its submenus
  and hover-open are not rewritten in the spike. Introduce the change funnel on Listbox and Select.
  `RawListbox` scrolls the focused option into view on keyboard and typeahead moves.
  Move `GlazePressable` onto the arena and prove a scroll in a list never activates an item.
- **Slice B, gesture and render layer.** Port the sheet machine, snap points, projection, rubber
  band, hand-off decision and `solveSpring` with their tests. Add `ReactiveTransform` / `ReactiveOpacity` to
  rill_flutter. Build `SheetController` + `RawSheet` with two detents and a scrolling `ListView`
  inside, rebuild `GlazeDrawer` on it, with a velocity-carrying release, `cancel()` nudging back,
  the semantics actions and `reason: back`.

Both slices also test their raw widgets mounted with rill_test's `tester.mountApp` (runApp's
first build is synchronous and idle, which `pumpWidget` does not reproduce; `mountApp` pumps a
frame itself, so ordering before the first apply is recorded inside the callbacks), and assert hit-test
positions and semantics bounds where a transform moves content.

The direction is wrong, and the batch migration does not start, if any of these holds:

1. `GlazeListbox` and `GlazeSelect` (without `behavior/` and `raw/`) still hold selection, focus or
   typeahead state, or a second consumer of `RawListbox` (Select, or a custom list in a test) has
   to supply more than data and a builder: it re-implements selection merging, disabled-item
   skipping or the typeahead buffer. Total line count is reported, not judged: today's
   Select already reuses Listbox's code, and a public raw layer has a surface cost.
2. During a 60-frame drag and settle where only the sheet moves, a plain build counter on a stable
   content subtree and on the raw widget's builder reads anything but 0. (While the list itself
   scrolls, slivers may build new rows; rows already visible are counted separately and must not
   rebuild. rill_test's `whyRebuilt` only follows reactive elements, so it does not prove this.)
3. The hand-off fails the per-update split in section 8 (sheet and list deltas sum to the pointer
   delta in every update), the activity does not end when the pointer lifts, the settle does not
   finish in a bounded number of frames, or it requires replacing Flutter's scroll physics.
4. The funnel tears: any row of the re-entry table fails; a cancel or an override to the current
   value invalidates a real `Task.expect` (tested separately from an `A→C→A` write in one batch,
   which must invalidate it); an outside write reaches `onChange`; or a reader sees the new value
   with the old anchor, with and without an enclosing batch.

## Spike results (2026-11-20)

Both slices passed; no falsifier held. Branches: `spike/behavior-a` (`4ee9c9d8`),
`spike/behavior-b` (`e9706a36`) with rill `spike/render-drive` (`58d60e5b`: `ReactiveTransform`,
`ReactiveOpacity`, rule F13, conformance C13a–g).

- **1**: `GlazeListbox`, `GlazeMultiListbox`, `GlazeSelect` are stateless; a test consumer gives
  data and two builders (2 and 6 lines) and gets range selection, disabled skipping, typeahead,
  scroll-into-view. Lines: Listbox + Select 1520 → 2262, plus `raw/` 583, behavior 681, ported
  317; drawer 1002 → 656 plus raw sheet 678, controller 586, ported 918.
- **2**: 77 frames of drag, fling and settle: 0 builds of raw builder, header and rows; while the
  list scrolls, visible rows rebuild 0 times.
- **3**: 43 updates, sheet + list deltas equal the pointer delta within 0.01 px; settle in 27
  frames; Clamping and Bouncing physics untouched.
- **4**: every re-entry row; cancel and override-to-current keep a real `Task.expect` valid, an
  `A→C→A` batch invalidates it; no reader sees a new value with an old anchor.
- Gates: `flutter analyze` with rill_lint, 731 / 736 tests, goldens unchanged.
- Gaps: real touch device, trackpad pan and predictive back unverified (the macOS gallery runs,
  but driving it was not possible); the source of a drag starting on the list is always `touch`;
  each raw widget repeats `watch` → `followX` glue, to extract before the next batch.

## Implementation (2026-11-21, rill v0.7.0)

Both spikes merged onto rill v0.7.0 (`4b2eb13`) on `main`; the whole package moved to v0.7.0
mechanically (effect / `watch` apply `(value, previous, onCleanup)`, `ReactivePainter.paint` with
no `shouldRepaint`, no `RillScope`, `Task.expect` → `Unchanged` + `tx.require`). What the
implementation settled or changed against the text above:

- **One `change.dart`**: slice A's `ChangeFunnel<T, R>`, one per state key, holding the target
  signal and the callback. Slice B's key-indexed funnel is gone; `SheetController` holds one funnel
  for `open` and one for `snapPoint`. `ChangeSource` gained `system` (the back gesture or key,
  which `RawSheet`'s `PopScope` reports). Reasons carry UI SDK's vocabulary name
  (`ChangeReason.vocabulary`); `SheetChangeReason` gained `triggerPress`.
- **Configuration is a `WidgetInput`**: `RawListbox` (its `ListboxInputs`), `RawSelect`
  (`SelectInputs`) and `RawSheet` (`SheetOptions`: snap points, dismissible and reduced motion in
  one record, synced from `didUpdateWidget` and `didChangeDependencies`). The post-frame writes and
  `RawListboxParts.options`' split read are gone (`parts.options` is `controller.options`, current
  in the frame). Inputs define `==` (options by value, label and the identity of their `disabled`
  readable; signals by identity; callbacks by `==`, so a method tear-off keeps `SelectController`'s
  list inputs equal), so an equal configuration does not propagate. Tests:
  `raw_listbox_test` (Tab stop and disabled in the same frame, one build, no catch-up frame) and
  `sheet_test` (new snap points and `dismissible` reach the semantics actions in one frame).
- **Popups through the funnel**: `RawSheet` takes an optional `trigger` builder; with it, the raw
  widget owns the trigger, the `OverlayPortal` and the controller, the trigger calls
  `RawSheetTrigger.toggle()` (`requestOpen` / `requestClose`, reason `triggerPress`) and the portal
  follows `present`. Without it, `RawSheet` is overlay content (`showGlazeDrawer`). `GlazeDrawer`
  is stateless on it; `GlazeDrawerTrigger.open` and `GlazeDrawerHandle.open` / `.snapPoint` are
  `Readable`s. `RawSelect`, `RawMenu`, `RawPopover` and `RawAlertDialog` own their popup and
  ask through it. The anchored popup is `RawPopup` (`package:glaze/raw.dart`, was
  `GlazePopup`): it only follows the owner's `open` signal and asks dismissals through a required
  `onDismiss`; `onOpenChange` (after the write) is gone.
- **`SheetController.extent` is derived at rest**: the motion signal is written while the sheet
  travels, settles or follows a finger, and cleared when it lands on a snap point; at rest the
  extent is that snap point's resolved extent, so a resize or new snap points move the sheet in the
  same frame without a write. `measure` only writes the measured geometry (post-frame, as
  decided) and brings the machine's own record along.
- **`RawFollow`** (`lib/src/raw/follow.dart`): the shared `watch` → `followX` glue. A raw widget
  binds its watches to the current controller with `bindFollows` / `followOn`; a reaction runs
  only for the bound controller and a mounted State, so a pending first apply for a replaced
  controller does nothing. Both `RawListbox` and `RawSheet` use it.
- `ReactiveTransform` / `ReactiveOpacity` are rill v0.7.0's (host-aware: they stop Pulse reads
  under `TickerMode` off); the spike's branch copies are gone.

## After the spike

The batch migration waits until four things pass repeatably: the re-entry table, the single
commit, the per-update hand-off split, and back. When both slices pass, components move to the layers in batches by kind (lists, popups, inputs,
gestures), one review per batch, with no compatibility layer: the old component files are replaced.
The behavior layer stays inside `flutter/glaze` until a second consumer needs it without Glaze's
look; then it moves to its own package.

## Open questions

- A layout-input path for measured values (the sheet's size on resize), evaluated with a second
  consumer; until then they reach the controller after the frame.

- Whether `RawSheet` and swipe rows belong in `raw.dart` or need a separate gesture library.
- The reason vocabulary's final list, settled with slice A's callers.
