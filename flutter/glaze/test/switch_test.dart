import 'dart:ui' show Tristate;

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

const _size = Size(280, 64);

void main() {
  for (final mode in modes) {
    Future<void> shot(WidgetTester tester, String name, Widget child, {Size size = _size}) async {
      await pumpGlaze(tester, child, mode: mode, size: size);
      await expectGolden(tester, 'switch/$name-${mode.name}');
    }

    testWidgets('off and on (${mode.name})', (tester) async {
      await shot(
        tester,
        'states',
        Row(
          mainAxisSize: MainAxisSize.min,
          spacing: 24,
          children: [
            const GlazeSwitch(semanticLabel: 'off'),
            const GlazeSwitch(defaultChecked: true, semanticLabel: 'on'),
            GlazeSwitch(disabled: Readable.constant(true), semanticLabel: 'disabled off'),
            GlazeSwitch(disabled: Readable.constant(true), defaultChecked: true, semanticLabel: 'disabled on'),
          ],
        ),
      );
    });

    testWidgets('label and description (${mode.name})', (tester) async {
      await shot(
        tester,
        'label',
        const SizedBox(
          width: 260,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              GlazeSwitch(label: 'Launch at login'),
              GlazeSwitch(label: 'Start minimized', description: 'Open in the menu bar', defaultChecked: true),
            ],
          ),
        ),
        size: const Size(280, 120),
      );
    });

    testWidgets('control at end (${mode.name})', (tester) async {
      await shot(
        tester,
        'end',
        const SizedBox(
          width: 260,
          child: GlazeSwitch(
            label: 'System proxy',
            description: 'Route traffic through the proxy',
            controlAtEnd: true,
            defaultChecked: true,
          ),
        ),
      );
    });

    testWidgets('hover (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        const GlazeSwitch(label: 'Hover me', defaultChecked: true),
        mode: mode,
        size: _size,
      );
      final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
      await mouse.addPointer(location: tester.getCenter(find.text('Hover me')));
      addTearDown(mouse.removePointer);
      await settle(tester);
      await expectGolden(tester, 'switch/hover-${mode.name}');
    });

    testWidgets('keyboard focus (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        const GlazeSwitch(label: 'Focus me'),
        mode: mode,
        size: _size,
      );
      GlazeModality.reset();
      await tab(tester);
      await settle(tester);
      await expectGolden(tester, 'switch/focus-${mode.name}');
    });
  }

  testWidgets('the label reads at full strength off and on; only disabled dims it', (tester) async {
    final on = signal(false);
    final theme = GlazeThemeData();
    await pumpGlaze(tester, GlazeSwitch(checked: on, onCheckedChange: (v, _) => on.value = v, label: 'Wi-Fi'));
    Color? ink() => tester.widget<Text>(find.text('Wi-Fi')).style?.color;
    expect(ink(), theme.colors.foreground);
    on.value = true;
    await settle(tester);
    expect(ink(), theme.colors.foreground);
  });

  testWidgets('a press on the track and on the label toggles; internal when no signal', (tester) async {
    final seen = <bool>[];
    await pumpGlaze(tester, GlazeSwitch(label: 'Wi-Fi', onCheckedChange: (next, _) => seen.add(next)));
    await tester.tap(find.byType(GlazeSwitch));
    await tester.pump();
    await tester.tap(find.text('Wi-Fi'));
    await tester.pump();
    await tester.tap(find.text('Wi-Fi'));
    await tester.pump();
    expect(seen, [true, false, true]);
  });

  testWidgets('a controlled signal written in onCheckedChange follows both ways', (tester) async {
    final on = signal(false);
    await pumpGlaze(tester, GlazeSwitch(checked: on, onCheckedChange: (v, _) => on.value = v, label: 'Wi-Fi'));
    await tester.tap(find.text('Wi-Fi'));
    await tester.pump();
    expect(on.value, isTrue);
    on.value = false;
    await settle(tester);
    expect(tester.getSemantics(find.byType(GlazePressable)).flagsCollection.isToggled, Tristate.isFalse);
    on.value = true;
    await settle(tester);
    expect(tester.getSemantics(find.byType(GlazePressable)).flagsCollection.isToggled, Tristate.isTrue);
  });

  testWidgets('defaultChecked seeds the internal signal', (tester) async {
    await pumpGlaze(tester, const GlazeSwitch(defaultChecked: true, semanticLabel: 'x'));
    expect(tester.getSemantics(find.byType(GlazePressable)).flagsCollection.isToggled, Tristate.isTrue);
  });

  testWidgets('Space toggles on key up, Enter does not', (tester) async {
    final seen = <bool>[];
    await pumpGlaze(tester, GlazeSwitch(label: 'Wi-Fi', onCheckedChange: (next, _) => seen.add(next)));
    GlazeModality.reset();
    await tab(tester);
    await tester.sendKeyEvent(LogicalKeyboardKey.enter);
    await tester.pump();
    expect(seen, isEmpty);
    await tester.sendKeyDownEvent(LogicalKeyboardKey.space);
    expect(seen, isEmpty);
    await tester.sendKeyUpEvent(LogicalKeyboardKey.space);
    await tester.pump();
    expect(seen, [true]);
  });

  testWidgets('disabled does nothing and takes no focus', (tester) async {
    final seen = <bool>[];
    await pumpGlaze(
      tester,
      GlazeSwitch(label: 'Wi-Fi', disabled: Readable.constant(true), onCheckedChange: (next, _) => seen.add(next)),
    );
    await tester.tap(find.text('Wi-Fi'));
    await tester.pump();
    await tab(tester);
    await tester.sendKeyEvent(LogicalKeyboardKey.space);
    await tester.pump();
    expect(seen, isEmpty);
    final flags = tester.getSemantics(find.byType(GlazePressable)).flagsCollection;
    expect(flags.isEnabled, Tristate.isFalse);
  });

  testWidgets('a disabled signal re-enables the switch', (tester) async {
    final off = signal(true);
    final seen = <bool>[];
    await pumpGlaze(tester, GlazeSwitch(label: 'Wi-Fi', disabled: off, onCheckedChange: (next, _) => seen.add(next)));
    await tester.tap(find.text('Wi-Fi'));
    off.value = false;
    await tester.pump();
    await tester.tap(find.text('Wi-Fi'));
    await tester.pump();
    expect(seen, [true]);
  });

  testWidgets('the thumb travels on a spring, and lands at once under reduced motion', (tester) async {
    for (final reduced in [false, true]) {
      final on = signal(false);
      await pumpGlaze(
        tester,
        GlazeSwitch(checked: on, onCheckedChange: (v, _) => on.value = v, semanticLabel: 'x'),
        reducedMotion: reduced,
      );
      on.value = true;
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 40));
      final mid = await thumbLeft(tester);
      await tester.pump(const Duration(milliseconds: 400));
      final end = await thumbLeft(tester);
      if (reduced) {
        expect(mid, end, reason: 'reduced motion lands at once');
      } else {
        expect(mid, lessThan(end), reason: 'mid-travel');
        expect(mid, greaterThan(4), reason: 'it left the off side');
      }
      // On: the thumb's outer edge at the track's inset.
      expect(end, closeTo((34 - 2 - 16) * 2, 1.5));
    }
  });

  testWidgets('semantics: a toggle with a checked state, label and enabled', (tester) async {
    final handle = tester.ensureSemantics();
    await pumpGlaze(
      tester,
      const GlazeSwitch(label: 'Wi-Fi', description: 'Join known networks', defaultChecked: true),
    );
    final node = tester.getSemantics(find.byType(GlazePressable));
    expect(node.label, 'Wi-Fi, Join known networks');
    expect(node.flagsCollection.isToggled, Tristate.isTrue);
    expect(node.flagsCollection.isEnabled, Tristate.isTrue);
    expect(node.getSemanticsData().hasAction(SemanticsAction.tap), isTrue);
    handle.dispose();
  });
}

/// The thumb's left edge in px from the track's left, read from the rendered
/// image (the thumb is the only pure white in the track). The harness draws at
/// 2x, so these are doubled logical px.
Future<double> thumbLeft(WidgetTester tester) async {
  final boundary = tester.renderObject<RenderRepaintBoundary>(find.byKey(const ValueKey('golden')));
  final track = tester.getRect(find.byType(GlazeSwitch));
  final data = await tester.runAsync(() async {
    final image = await boundary.toImage();
    final bytes = await image.toByteData();
    return (bytes!, image.width);
  });
  final (bytes, width) = data!;
  final y = track.center.dy.round();
  for (var x = track.left.floor(); x < track.right; x++) {
    final o = (y * width + x) * 4;
    if (bytes.getUint8(o) == 255 && bytes.getUint8(o + 1) == 255 && bytes.getUint8(o + 2) == 255) {
      return x - track.left;
    }
  }
  return -1;
}
