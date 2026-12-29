import 'dart:ui' show CheckedState, Tristate;

import 'package:flutter/gestures.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';

import 'golden.dart';

Future<void> tab(WidgetTester tester) async {
  await tester.sendKeyEvent(LogicalKeyboardKey.tab);
  if (FocusManager.instance.primaryFocus == null) {
    FocusScope.of(tester.element(find.byType(Overlay).first)).nextFocus();
  }
  await tester.pump();
}

Future<void> settle(WidgetTester tester) async {
  await tester.pump();
  await tester.pump(const Duration(milliseconds: 400));
}

const _proxy = [
  GlazeRadio(value: 'off', label: 'Off'),
  GlazeRadio(value: 'rule', label: 'Rule', description: 'Match by the rule set'),
  GlazeRadio(value: 'global', label: 'Global'),
];

List<GlazeRadio<String>> withDisabled() => [
  const GlazeRadio(value: 'a', label: 'Alpha'),
  GlazeRadio(value: 'b', label: 'Beta', disabled: Readable.constant(true)),
  const GlazeRadio(value: 'c', label: 'Gamma'),
];

Widget group({
  List<GlazeRadio<String>> items = _proxy,
  Signal<String?>? value,
  String? defaultValue,
  ValueChanged<String>? onChange,
  Readable<bool>? disabled,
  Axis orientation = Axis.vertical,
}) => SizedBox(
  // A fresh state for each pump: a test that pumps twice starts over.
  key: UniqueKey(),
  width: 240,
  child: GlazeRadioGroup<String>(
    items: items,
    value: value,
    defaultValue: defaultValue,
    onValueChange: (next, _) {
      onChange?.call(next as String);
      // The app's own write: a controlled value is never written by the group.
      value?.value = next;
    },
    disabled: disabled,
    orientation: orientation,
    semanticLabel: 'Proxy mode',
  ),
);

Finder at(String label) => find.text(label).last;

String? focusedLabel(WidgetTester tester) {
  final node = FocusManager.instance.primaryFocus;
  final ctx = node?.context;
  if (ctx == null || !(node!.debugLabel ?? '').startsWith('RawRadio')) return null;
  final text = find.descendant(of: find.byWidget(ctx.widget), matching: find.byType(Text));
  return text.evaluate().isEmpty ? null : (tester.widget<Text>(text.at(1)).data);
}

void main() {
  for (final mode in modes) {
    Future<void> shot(WidgetTester tester, String name, Widget child, {Size size = const Size(280, 190)}) async {
      await pumpGlaze(tester, child, mode: mode, size: size);
      await expectGolden(tester, 'radio/$name-${mode.name}');
    }

    testWidgets('unchecked and checked (${mode.name})', (tester) async {
      await shot(tester, 'rest', group(defaultValue: 'rule'));
    });

    testWidgets('nothing checked (${mode.name})', (tester) async {
      await shot(tester, 'none', group());
    });

    testWidgets('disabled radio and disabled group (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        Row(
          mainAxisSize: MainAxisSize.min,
          spacing: 16,
          children: [
            SizedBox(
              width: 120,
              child: group(items: withDisabled(), defaultValue: 'a'),
            ),
            SizedBox(
              width: 120,
              child: group(items: withDisabled(), defaultValue: 'c', disabled: Readable.constant(true)),
            ),
          ],
        ),
        mode: mode,
        size: const Size(320, 150),
      );
      await expectGolden(tester, 'radio/disabled-${mode.name}');
    });

    testWidgets('horizontal (${mode.name})', (tester) async {
      await shot(
        tester,
        'horizontal',
        GlazeRadioGroup<String>(
          items: const [
            GlazeRadio(value: 'a', label: 'Daily'),
            GlazeRadio(value: 'b', label: 'Weekly'),
          ],
          defaultValue: 'b',
          orientation: Axis.horizontal,
          semanticLabel: 'Backups',
        ),
        size: const Size(280, 64),
      );
    });

    testWidgets('hover (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        group(defaultValue: 'off'),
        mode: mode,
        size: const Size(280, 190),
      );
      final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
      await mouse.addPointer(location: tester.getCenter(at('Global')));
      addTearDown(mouse.removePointer);
      await settle(tester);
      await expectGolden(tester, 'radio/hover-${mode.name}');
    });

    testWidgets('keyboard focus (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        group(defaultValue: 'rule'),
        mode: mode,
        size: const Size(280, 190),
      );
      GlazeModality.reset();
      await tab(tester);
      await settle(tester);
      await expectGolden(tester, 'radio/focus-${mode.name}');
    });
  }

  testWidgets('clicking checks, and a controlled signal written in onValueChange follows', (tester) async {
    final v = signal<String?>(null);
    final seen = <String>[];
    await pumpGlaze(
      tester,
      group(value: v, onChange: seen.add),
      size: const Size(280, 190),
    );
    await tester.tap(at('Rule'));
    await tester.pump();
    expect(v.value, 'rule');
    expect(seen, ['rule']);
    v.value = 'global';
    await settle(tester);
    // An external write does not fire onChange; a press on a checked row neither.
    expect(seen, ['rule']);
    await tester.tap(at('Global'));
    await tester.pump();
    expect(seen, ['rule']);
    await tester.tap(at('Off'));
    await tester.pump();
    expect(v.value, 'off');
  });

  testWidgets('the value is internal when no signal is given', (tester) async {
    final seen = <String>[];
    await pumpGlaze(
      tester,
      group(defaultValue: 'off', onChange: seen.add),
      size: const Size(280, 190),
    );
    await tester.tap(at('Global'));
    await tester.pump();
    expect(seen, ['global']);
  });

  testWidgets('Tab lands on the checked radio, else the first enabled one', (tester) async {
    await pumpGlaze(tester, group(defaultValue: 'rule'), size: const Size(280, 190));
    await tab(tester);
    expect(focusedLabel(tester), 'Rule');
    // One tab stop: Tab goes round to the same radio, not to the next one.
    await tab(tester);
    expect(focusedLabel(tester), 'Rule');
  });

  testWidgets('Tab skips a disabled first radio', (tester) async {
    final items = [
      GlazeRadio(value: 'a', label: 'Alpha', disabled: Readable.constant(true)),
      const GlazeRadio(value: 'b', label: 'Beta'),
      const GlazeRadio(value: 'c', label: 'Gamma'),
    ];
    await pumpGlaze(tester, group(items: items), size: const Size(280, 190));
    await tab(tester);
    expect(focusedLabel(tester), 'Beta');
  });

  testWidgets('arrows move and check, skipping disabled radios, wrapping', (tester) async {
    final seen = <String>[];
    await pumpGlaze(
      tester,
      group(items: withDisabled(), defaultValue: 'a', onChange: seen.add),
      size: const Size(280, 190),
    );
    await tab(tester);
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
    await tester.pump();
    expect(focusedLabel(tester), 'Gamma');
    expect(seen, ['c']);
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
    await tester.pump();
    expect(focusedLabel(tester), 'Alpha');
    expect(seen, ['c', 'a']);
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowUp);
    await tester.pump();
    expect(focusedLabel(tester), 'Gamma');
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowLeft);
    await tester.pump();
    expect(focusedLabel(tester), 'Alpha');
    expect(seen, ['c', 'a', 'c', 'a']);
  });

  testWidgets('Space checks the focused radio, Enter does not', (tester) async {
    final v = signal<String?>(null);
    await pumpGlaze(tester, group(value: v), size: const Size(280, 190));
    await tab(tester);
    expect(focusedLabel(tester), 'Off');
    await tester.sendKeyEvent(LogicalKeyboardKey.enter);
    await tester.pump();
    expect(v.value, isNull);
    await tester.sendKeyEvent(LogicalKeyboardKey.space);
    await tester.pump();
    expect(v.value, 'off');
  });

  testWidgets('a disabled radio cannot be clicked; a disabled group does nothing', (tester) async {
    final v = signal<String?>('a');
    await pumpGlaze(
      tester,
      group(items: withDisabled(), value: v),
      size: const Size(280, 190),
    );
    await tester.tap(at('Beta'));
    await tester.pump();
    expect(v.value, 'a');
  });

  testWidgets('a disabled group takes no press and no focus', (tester) async {
    final off = signal(true);
    final w = signal<String?>('a');
    await pumpGlaze(
      tester,
      group(items: withDisabled(), value: w, disabled: off),
      size: const Size(280, 190),
    );
    await tester.tap(at('Gamma'));
    await tab(tester);
    await tester.pump();
    expect(w.value, 'a');
    expect(focusedLabel(tester), isNull);
    off.value = false;
    await tester.pump();
    await tester.tap(at('Gamma'));
    await tester.pump();
    expect(w.value, 'c');
  });

  testWidgets('the dot fades and pops, and keeps the fade under reduced motion', (tester) async {
    for (final reduced in [false, true]) {
      final v = signal<String?>(null);
      await pumpGlaze(
        tester,
        group(value: v),
        reducedMotion: reduced,
        size: const Size(280, 190),
      );
      v.value = 'off';
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 30));
      final early = await dotRadius(tester);
      await tester.pump(const Duration(milliseconds: 400));
      final done = await dotRadius(tester);
      if (reduced) {
        expect(early, done, reason: 'no pop under reduced motion');
      } else {
        expect(early, lessThan(done), reason: 'the dot pops in');
      }
      expect(done, closeTo(8, 1), reason: 'the 8px dot');
    }
  });

  testWidgets('semantics: a radio group of labelled radios with a checked state', (tester) async {
    final handle = tester.ensureSemantics();
    await pumpGlaze(
      tester,
      group(items: withDisabled(), defaultValue: 'c'),
      size: const Size(280, 190),
    );
    final root = tester.getSemantics(find.byType(GlazeRadioGroup<String>));
    expect(root.getSemanticsData().role, SemanticsRole.radioGroup);
    expect(root.label, 'Proxy mode');
    final alpha = tester.getSemantics(find.byType(GlazePressable).at(0));
    final beta = tester.getSemantics(find.byType(GlazePressable).at(1));
    final gamma = tester.getSemantics(find.byType(GlazePressable).at(2));
    expect(alpha.label, 'Alpha');
    expect(alpha.flagsCollection.isChecked, CheckedState.isFalse);
    expect(gamma.flagsCollection.isChecked, CheckedState.isTrue);
    expect(gamma.flagsCollection.isEnabled, Tristate.isTrue);
    expect(beta.flagsCollection.isEnabled, Tristate.isFalse);
    handle.dispose();
  });
}

/// The dot's width in logical px: the run of saturated (brand orange) pixels
/// across the middle of the first row's circle. The harness draws at 2x.
Future<double> dotRadius(WidgetTester tester) async {
  final boundary = tester.renderObject<RenderRepaintBoundary>(find.byKey(const ValueKey('golden')));
  final row = tester.getRect(find.byType(GlazePressable).first);
  final data = await tester.runAsync(() async {
    final image = await boundary.toImage();
    return (await image.toByteData(), image.width);
  });
  final (bytes, width) = data!;
  final y = row.center.dy.round();
  var run = 0;
  for (var x = row.left.floor(); x < row.left + 80; x++) {
    final o = (y * width + x) * 4;
    if (bytes!.getUint8(o) - bytes.getUint8(o + 2) > 100) run++;
  }
  return run / 2;
}
