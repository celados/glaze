import 'package:flutter/gestures.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';

import 'golden.dart';

const _view = [
  GlazeSegment(value: 'wall', label: '墙'),
  GlazeSegment(value: 'list', label: '列表'),
  GlazeSegment(value: 'map', label: '地图'),
];
const _range = [
  GlazeSegment(value: 'day', label: 'Day'),
  GlazeSegment(value: 'week', label: 'Week'),
  GlazeSegment(value: 'month', label: 'Month', disabled: true),
  GlazeSegment(value: 'year', label: 'Year'),
];

/// Tab: with nothing focused the harness has no Shortcuts on the focus path, so
/// the key still sets keyboard modality and traversal is asked directly.
Future<void> tab(WidgetTester tester) async {
  await tester.sendKeyEvent(LogicalKeyboardKey.tab);
  if (FocusManager.instance.primaryFocus == null) {
    FocusScope.of(tester.element(find.byType(Overlay).first)).nextFocus();
  }
  await tester.pump();
}

Finder at(String label) => find.text(label).last;

void main() {
  for (final mode in modes) {
    testWidgets('rest (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        GlazeSegmentedControl<String>(segments: _view, defaultValue: 'list'),
        mode: mode,
        size: const Size(240, 60),
      );
      await expectGolden(tester, 'segmented_control/rest-${mode.name}');
    });

    testWidgets('muted parent (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        ColoredBox(
          color: GlazeThemeData(mode: mode).colors.muted,
          child: const Padding(
            padding: EdgeInsets.all(8),
            child: GlazeSegmentedControl<String>(segments: _view, defaultValue: 'list'),
          ),
        ),
        mode: mode,
        size: const Size(240, 60),
      );
      await expectGolden(tester, 'segmented_control/muted-${mode.name}');
    });

    testWidgets('hover on an unselected item (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        GlazeSegmentedControl<String>(segments: _view, defaultValue: 'list'),
        mode: mode,
        size: const Size(240, 60),
      );
      final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
      await mouse.addPointer(location: tester.getCenter(at('墙')));
      addTearDown(mouse.removePointer);
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 300));
      await expectGolden(tester, 'segmented_control/hover-${mode.name}');
    });

    testWidgets('keyboard focus (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        GlazeSegmentedControl<String>(segments: _view, defaultValue: 'list'),
        mode: mode,
        size: const Size(240, 60),
      );
      GlazeModality.reset();
      await tab(tester);
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 300));
      await expectGolden(tester, 'segmented_control/focus-${mode.name}');
    });

    testWidgets('disabled item (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        GlazeSegmentedControl<String>(segments: _range, defaultValue: 'week'),
        mode: mode,
        size: const Size(300, 60),
      );
      await expectGolden(tester, 'segmented_control/disabled-item-${mode.name}');
    });

    testWidgets('disabled control (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        GlazeSegmentedControl<String>(segments: _view, defaultValue: 'list', disabled: Readable.constant(true)),
        mode: mode,
        size: const Size(240, 60),
      );
      await expectGolden(tester, 'segmented_control/disabled-${mode.name}');
    });

    testWidgets('with icons (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        GlazeSegmentedControl<String>(
          segments: [
            GlazeSegment(value: 'a', label: '拓扑', icon: iconCheck),
            GlazeSegment(value: 'b', label: '列表', icon: iconCircle),
          ],
          defaultValue: 'a',
        ),
        mode: mode,
        size: const Size(240, 60),
      );
      await expectGolden(tester, 'segmented_control/icons-${mode.name}');
    });

    testWidgets('compact (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        GlazeSegmentedControl<String>(segments: _view, defaultValue: 'wall', size: GlazeSizeName.compact),
        mode: mode,
        size: const Size(240, 60),
      );
      await expectGolden(tester, 'segmented_control/compact-${mode.name}');
    });
  }

  testWidgets('click selects and notifies; uncontrolled default works', (tester) async {
    final changes = <String>[];
    await pumpGlaze(
      tester,
      GlazeSegmentedControl<String>(
        segments: _range,
        defaultValue: 'day',
        onValueChange: (next, _) => changes.add(next!),
      ),
      size: const Size(300, 60),
    );
    await tester.tap(at('Week'));
    await tester.pump(const Duration(milliseconds: 300));
    expect(changes, ['week']);
    await tester.tap(at('Week'));
    expect(changes, ['week'], reason: 'checking the checked item is no change');
    await tester.tap(at('Month'));
    expect(changes, ['week'], reason: 'disabled item');
  });

  testWidgets('external write moves the selection; pill follows', (tester) async {
    final value = signal<String?>('day');
    final changes = <String>[];
    await pumpGlaze(
      tester,
      GlazeSegmentedControl<String>(
        segments: _range,
        value: value,
        onValueChange: (next, _) {
          changes.add(next!);
          value.value = next;
        },
      ),
      size: const Size(300, 60),
    );
    value.value = 'year';
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 400));
    expect(changes, isEmpty);
    // Arrow from the checked item continues from Year.
    await tester.tap(at('Year'));
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
    await tester.pump();
    expect(value.value, 'day');
  });

  testWidgets('arrows check and skip disabled, wrap; Home / End; no loop stops', (tester) async {
    final value = signal<String?>('day');
    await pumpGlaze(
      tester,
      GlazeSegmentedControl<String>(segments: _range, value: value, onValueChange: (n, _) => value.value = n),
      size: const Size(300, 60),
    );
    await tester.tap(at('Day'));
    await tester.pump();
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
    expect(value.value, 'week');
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
    expect(value.value, 'year', reason: 'Month is skipped');
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
    expect(value.value, 'day', reason: 'wraps');
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowLeft);
    expect(value.value, 'year');
    await tester.sendKeyEvent(LogicalKeyboardKey.home);
    expect(value.value, 'day');
    await tester.sendKeyEvent(LogicalKeyboardKey.end);
    expect(value.value, 'year');
  });

  testWidgets('loop: false stops at the ends', (tester) async {
    final value = signal<String?>('wall');
    await pumpGlaze(
      tester,
      GlazeSegmentedControl<String>(
        segments: _view,
        value: value,
        onValueChange: (n, _) => value.value = n,
        loop: false,
      ),
      size: const Size(240, 60),
    );
    await tester.tap(at('墙'));
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowLeft);
    expect(value.value, 'wall');
  });

  testWidgets('one tab stop: the checked item; Tab leaves the control', (tester) async {
    final value = signal<String?>('list');
    await pumpGlaze(
      tester,
      Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          GlazeSegmentedControl<String>(segments: _view, value: value, onValueChange: (n, _) => value.value = n),
          GlazeButton(label: 'After', onPressed: () {}),
        ],
      ),
      size: const Size(400, 60),
    );
    await tab(tester);
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
    expect(value.value, 'map', reason: 'Tab entered on the checked item and arrows moved');
    await tab(tester);
    await tester.sendKeyEvent(LogicalKeyboardKey.space);
    await tester.sendKeyUpEvent(LogicalKeyboardKey.space);
    expect(value.value, 'map', reason: 'Tab went on to the next widget, not the next segment');
  });

  testWidgets('Space checks the focused item; nothing checked: Tab enters on first enabled', (tester) async {
    final value = signal<String?>(null);
    await pumpGlaze(
      tester,
      GlazeSegmentedControl<String>(segments: _range, value: value, onValueChange: (n, _) => value.value = n),
      size: const Size(300, 60),
    );
    await tab(tester);
    await tester.sendKeyEvent(LogicalKeyboardKey.space);
    expect(value.value, 'day');
  });

  testWidgets('disabled control ignores clicks and keys', (tester) async {
    final value = signal<String?>('wall');
    final off = signal(true);
    await pumpGlaze(
      tester,
      GlazeSegmentedControl<String>(
        segments: _view,
        value: value,
        onValueChange: (n, _) => value.value = n,
        disabled: off,
      ),
      size: const Size(240, 60),
    );
    await tester.tap(at('列表'), warnIfMissed: false);
    expect(value.value, 'wall');
    off.value = false;
    await tester.pump();
    await tester.tap(at('列表'));
    expect(value.value, 'list');
  });

  for (final reduced in [false, true]) {
    testWidgets('the pill ${reduced ? 'lands at once under reduced motion' : 'travels on the spring'}', (tester) async {
      final value = signal<String?>('wall');
      await pumpGlaze(
        tester,
        MediaQuery(
          data: MediaQueryData(disableAnimations: reduced),
          child: GlazeSegmentedControl<String>(segments: _view, value: value, onValueChange: (n, _) => value.value = n),
        ),
        size: const Size(240, 60),
      );
      value.value = 'map';
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 100)); // past the 80ms label fades
      expect(tester.hasRunningAnimations, !reduced);
    });
  }
}
