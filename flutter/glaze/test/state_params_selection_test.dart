// State params of the selection components (switch, radio group, segmented
// control, tabs, nav menu): `value` is controlled (read, never written; the
// app writes its own source in `onValueChange`), `defaultValue` seeds an
// uncontrolled component that writes its own state through the funnel.
//
// Per component: (a) controlled with a Signal written in the callback follows
// both ways, (b) controlled read-only stays put and follows the app's source,
// (c) uncontrolled defaultValue + callback + cancel (+ override).
import 'dart:ui' show CheckedState, Tristate;

import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';

import 'golden.dart';

Future<void> _settle(WidgetTester tester) async {
  await tester.pump();
  await tester.pump(const Duration(milliseconds: 400));
}

Future<void> _tap(WidgetTester tester, Finder f) async {
  await tester.tap(f);
  await _settle(tester);
}

Future<void> _scene(WidgetTester tester, Widget child) => pumpGlaze(
  tester,
  SizedBox(key: UniqueKey(), width: 320, height: 300, child: child),
  size: const Size(320, 300),
);

/// One component under test, by what it exposes.
class _Subject {
  const _Subject({
    required this.name,
    required this.build,
    required this.first,
    required this.second,
    required this.isSecond,
  });

  final String name;

  /// The widget; `value` and `defaultValue` are the second option's key or null.
  final Widget Function(Readable<String?>? value, String? defaultValue, GlazeChangeCallback<String?, ChangeReason>? on)
  build;

  /// What to tap to ask for the first / second option.
  final Finder Function() first;
  final Finder Function() second;

  /// Whether the second option is shown as the chosen one.
  final bool Function(WidgetTester tester) isSecond;
}

GlazeChangeCallback<String?, R>? _as<R extends ChangeReason>(GlazeChangeCallback<String?, ChangeReason>? on) =>
    on == null ? null : (next, d) => on(next, d as ChangeDetails<String?, ChangeReason>);

final _subjects = <_Subject>[
  _Subject(
    name: 'GlazeRadioGroup',
    build: (value, def, on) => GlazeRadioGroup<String>(
      items: const [
        GlazeRadio(value: 'a', label: 'Alpha'),
        GlazeRadio(value: 'b', label: 'Beta'),
      ],
      value: value,
      defaultValue: def,
      onValueChange: _as<RadioChangeReason>(on),
    ),
    first: () => find.text('Alpha').last,
    second: () => find.text('Beta').last,
    isSecond: (t) => t.getSemantics(find.byType(GlazePressable).at(1)).flagsCollection.isChecked == CheckedState.isTrue,
  ),
  _Subject(
    name: 'GlazeSegmentedControl',
    build: (value, def, on) => GlazeSegmentedControl<String>(
      segments: const [
        GlazeSegment(value: 'a', label: 'Alpha'),
        GlazeSegment(value: 'b', label: 'Beta'),
      ],
      value: value,
      defaultValue: def,
      onValueChange: _as<SegmentedControlChangeReason>(on),
    ),
    first: () => find.text('Alpha').last,
    second: () => find.text('Beta').last,
    isSecond: (t) => t.getSemantics(find.bySemanticsLabel('Beta')).flagsCollection.isChecked == CheckedState.isTrue,
  ),
  _Subject(
    name: 'GlazeTabs',
    build: (value, def, on) => GlazeTabs<String>(
      items: const [
        GlazeTab(value: 'a', label: 'Alpha'),
        GlazeTab(value: 'b', label: 'Beta'),
      ],
      value: value,
      defaultValue: def,
      onValueChange: _as<TabsChangeReason>(on),
      panel: (context, v) => Text('panel $v'),
    ),
    first: () => find.text('Alpha').last,
    second: () => find.text('Beta').last,
    isSecond: (t) => t.any(find.text('panel b')),
  ),
  _Subject(
    name: 'GlazeNavMenu',
    build: (value, def, on) => GlazeNavMenu<String>(
      items: const [
        GlazeNavItem(value: 'a', label: 'Alpha'),
        GlazeNavItem(value: 'b', label: 'Beta'),
      ],
      value: value,
      defaultValue: def,
      onValueChange: _as<NavMenuChangeReason>(on),
    ),
    first: () => find.text('Alpha').last,
    second: () => find.text('Beta').last,
    isSecond: (t) => t.getSemantics(find.bySemanticsLabel('Beta')).flagsCollection.isSelected == Tristate.isTrue,
  ),
];

void main() {
  for (final s in _subjects) {
    group(s.name, () {
      testWidgets('(a) controlled: a Signal written in onValueChange follows both ways', (tester) async {
        final handle = tester.ensureSemantics();
        final value = signal<String?>('a');
        final asked = <String?>[];
        await _scene(
          tester,
          s.build(value, null, (next, d) {
            asked.add(next);
            value.value = next;
          }),
        );
        expect(s.isSecond(tester), isFalse);
        await _tap(tester, s.second());
        expect(asked, ['b']);
        expect(value.value, 'b');
        expect(s.isSecond(tester), isTrue);
        value.value = 'a';
        await _settle(tester);
        expect(s.isSecond(tester), isFalse, reason: 'the app wrote its source; no callback');
        expect(asked, ['b']);
        handle.dispose();
      });

      testWidgets('(b) controlled read-only: asked, never written, stays put', (tester) async {
        final handle = tester.ensureSemantics();
        final value = signal<String?>('a');
        final asked = <String?>[];
        // A Signal handed over as `value` is still only read.
        await _scene(tester, s.build(value, null, (next, d) => asked.add(next)));
        await _tap(tester, s.second());
        expect(asked, ['b']);
        expect(value.value, 'a');
        expect(s.isSecond(tester), isFalse);
        await _tap(tester, s.second());
        expect(asked, ['b', 'b'], reason: 'still asked: nothing moved');
        value.value = 'b';
        await _settle(tester);
        expect(s.isSecond(tester), isTrue);
        handle.dispose();
      });

      testWidgets('(c) uncontrolled: defaultValue seeds, the callback is asked, cancel keeps', (tester) async {
        final handle = tester.ensureSemantics();
        final asked = <String?>[];
        var cancel = false;
        await _scene(
          tester,
          s.build(null, 'a', (next, d) {
            asked.add(next);
            if (cancel) d.cancel();
          }),
        );
        expect(s.isSecond(tester), isFalse);
        await _tap(tester, s.second());
        expect(asked, ['b']);
        expect(s.isSecond(tester), isTrue);
        cancel = true;
        await _tap(tester, s.first());
        expect(asked, ['b', 'a'], reason: 'canceled: nothing written');
        expect(s.isSecond(tester), isTrue, reason: 'canceled: nothing written');
        handle.dispose();
      });
    });
  }

  group('GlazeSwitch', () {
    Tristate toggled(WidgetTester t) => t.getSemantics(find.byType(GlazePressable)).flagsCollection.isToggled;

    testWidgets('(a) controlled: a Signal written in onCheckedChange follows both ways', (tester) async {
      final handle = tester.ensureSemantics();
      final on = signal(false);
      await _scene(tester, GlazeSwitch(label: 'Wi-Fi', checked: on, onCheckedChange: (v, _) => on.value = v));
      await _tap(tester, find.text('Wi-Fi'));
      expect(on.value, true);
      expect(toggled(tester), Tristate.isTrue);
      on.value = false;
      await _settle(tester);
      expect(toggled(tester), Tristate.isFalse);
      handle.dispose();
    });

    testWidgets('(b) controlled read-only: asked, never written, stays put', (tester) async {
      final handle = tester.ensureSemantics();
      final on = signal(false);
      final asked = <bool>[];
      await _scene(tester, GlazeSwitch(label: 'Wi-Fi', checked: on, onCheckedChange: (v, _) => asked.add(v)));
      await _tap(tester, find.text('Wi-Fi'));
      expect(asked, [true]);
      expect(on.value, false);
      expect(toggled(tester), Tristate.isFalse);
      on.value = true;
      await _settle(tester);
      expect(toggled(tester), Tristate.isTrue);
      handle.dispose();
    });

    testWidgets('(c) uncontrolled: defaultChecked seeds, cancel keeps, override writes another', (tester) async {
      final handle = tester.ensureSemantics();
      final asked = <bool>[];
      var mode = 'plain';
      await _scene(
        tester,
        GlazeSwitch(
          label: 'Wi-Fi',
          defaultChecked: true,
          onCheckedChange: (v, d) {
            asked.add(v);
            if (mode == 'cancel') d.cancel();
            if (mode == 'override') d.override(true);
          },
        ),
      );
      expect(toggled(tester), Tristate.isTrue);
      mode = 'cancel';
      await _tap(tester, find.text('Wi-Fi'));
      expect(asked, [false]);
      expect(toggled(tester), Tristate.isTrue);
      mode = 'override';
      await _tap(tester, find.text('Wi-Fi'));
      expect(asked, [false, false]);
      expect(toggled(tester), Tristate.isTrue);
      mode = 'plain';
      await _tap(tester, find.text('Wi-Fi'));
      expect(asked, [false, false, false]);
      expect(toggled(tester), Tristate.isFalse);
      handle.dispose();
    });
  });
}
