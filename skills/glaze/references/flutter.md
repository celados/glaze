---
type: Reference
title: Glaze for Flutter
description: >
  Glaze on Flutter's widgets layer: the same UI SDK behavior model and Fluid Functionalism look as
  the web, on rill signals. The four libraries, choosing a component, a raw widget or a behavior
  controller, rill-typed inputs and the change contract, building a surface the package lacks,
  and where the source of truth for each lives.
---

# Glaze for Flutter

`flutter/glaze` in the Glaze repository is Glaze on Flutter's widgets layer (no Material or
Cupertino). It is the web Glaze translated, not a second design: tokens are generated from the
web's, motion values and springs match the web's, the look follows the web's style functions, and
behavior follows UI SDK's model. State is [rill](https://github.com/celados/rill) signals. Desktop
first (macOS, pointer and keyboard); touch, platform screen readers and agent operation are
designed in.

The package's own docs are the reference; read them at the ref the app pins, not this summary:

| Read | For |
| --- | --- |
| [`flutter/glaze/README.md`](https://github.com/celados/glaze/blob/main/flutter/glaze/README.md) | Install (git ref; rill at the same ref), theme, rill-typed inputs, motion, layers, foundation |
| [`docs/behavior-layer.md`](https://github.com/celados/glaze/blob/main/flutter/glaze/docs/behavior-layer.md) | The decision: layers, controllers instead of `definePrimitive`, the change contract (§3), what is ported from UI SDK as code (§5), per-frame updates (§6), springs (§7), touch (§8), semantics and agents (§9) |
| [`docs/migration-behavior-layer.md`](https://github.com/celados/glaze/blob/main/flutter/glaze/docs/migration-behavior-layer.md) | The controller + raw widget + component pattern with the files to copy, per-component status and the UI SDK behavior each maps to, API changes since `flutter-stage-1` |
| `flutter/glaze/example/` | The gallery: every component and state (`flutter run -d macos`) |
| `flutter/glaze/lib/src/` | `behavior/`, `raw/`, `components/`, `patterns/`, `foundation/`, `motion/`, `tokens/` |

## Four libraries, one decision order

| Import | Holds | Use when |
| --- | --- | --- |
| `package:glaze/glaze.dart` | Tokens, `GlazeTheme`, motion, the styled `Glaze<Name>` components, the change types and each component's reason enum | The component's look and structure fit |
| `package:glaze/raw.dart` | `Raw<Name>` widgets: a controller wired to focus, `Shortcuts` / `Actions`, gestures, `Semantics`, overlays; painted by your builders. Re-exports `behavior.dart` | The structure does not fit: build on the raw widget, never on a copy of the component |
| `package:glaze/behavior.dart` | Pure-Dart controllers and algorithms on rill: the change funnel, selection, typeahead, roving order, `ListboxController`, `SelectController`, `SheetController`, sheet machine and physics, `solveSpring` | A surface of your own that reuses Glaze's behavior |
| `package:glaze/patterns.dart` | Compositions (sidebar layout and menu, message scroller, agent prose and disclosure); no stability promise | A starting point; copy one when it needs another shape |

The web's rules carry over: components take data (`label`, `icon`, `items`), never free-form
children; free-form content goes through the raw widget's builders; the look is Glaze's tokens
(`context.glaze`), never a hand-set color or duration.

## Inputs are rill types

- A changing input is a `Readable<T>` (`Readable.constant(v)` for a constant); two-way state is a
  `Signal<T>` (omit it and the component owns one); static configuration is a plain value; events
  are callbacks.
- A user or agent change is asked, not written: `onValueChange(next, details)` /
  `onOpenChange(next, details)` run before the write, with `details.reason` (a closed enum per
  component, UI SDK's vocabulary), `details.source` (`mouse`, `touch`, `keyboard`,
  `accessibility`, `agent`, `system`…), `details.cancel()` and `details.override(v)`. The app's
  own write to the `Signal` is programmatic and is not reported back. This is UI SDK's change
  funnel; business and async state stay in the app's rill code and enter as these inputs.
- Inside components and your own raw widgets, follow rill's rules as the README states them:
  signals created in `initState`, reads in the innermost `Reactive` / `ReactivePainter`, per-frame
  values never rebuild, no `ChangeNotifier`, `ValueNotifier` or `AnimationController.repeat()`.
  `flutter analyze` runs `rill_lint`.

## A surface the package lacks

Same order as the web: find the behavior first, then give it Glaze's look.

1. **Find UI SDK's answer.** The [capability map](ui-sdk.md#2-find-the-behavior-the-capability-map)
   and the sink tiles show which behaviors compose the surface; UI SDK's source and tests at the
   tag are the spec.
2. **Reuse or port the behavior.** If `behavior.dart` already has it (selection, typeahead,
   sheet physics, rubber band, projection, springs), compose it. Otherwise port UI SDK's DOM-free
   module into `lib/src/behavior/` as Dart with its upstream tests, an attribution header and a
   `NOTICE` entry (`behavior-layer.md` §5 lists what is ported and what Flutter replaces:
   slivers for the virtualizer, `EditableText`, `VelocityTracker`). A surface needed by one app
   can stay in the app with the same structure; one reused belongs in Glaze.
3. **Structure it as Glaze does:** a controller (pure Dart, `Signal`s, one `ChangeFunnel` per
   state key, a closed reason enum), a raw widget (focus, keys, recognizers, semantics, overlays;
   builders, no look), then the painted widget. Copy the files the migration guide names.
4. **Paint with Glaze:** `context.glaze` tokens, `GlazeFluidHover`, `GlazeSurface` /
   `GlazeElevation`, `GlazeMotion` / `GlazeTransition` springs (reduced motion lands at once),
   loops on rill's `Pulse.phase`. Per-frame values drive a `ReactivePainter` or
   `ReactiveTransform`, never a rebuild.
5. **Verify:** behavior tests under `test/behavior/` (no Flutter import; `flutter test
   test/behavior/`), widget tests for keyboard, focus, semantics and agent actions, goldens on
   macOS, and the gallery page.

The web stays the source of truth for the look: when Flutter and Storybook disagree, the web's
style function decides, and a change to the look starts there.
