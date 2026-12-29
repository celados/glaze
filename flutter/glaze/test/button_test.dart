import 'package:flutter/foundation.dart' show listEquals;
import 'package:flutter/gestures.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';

import 'golden.dart';

Widget variants({Readable<bool>? disabled, Readable<bool>? loading}) => Column(
  mainAxisSize: MainAxisSize.min,
  spacing: 8,
  children: [
    for (final v in GlazeButtonVariant.values)
      GlazeButton(label: 'Button ${v.name}', variant: v, disabled: disabled, loading: loading, onPressed: () {}),
  ],
);

void main() {
  for (final mode in modes) {
    testWidgets('variants at rest (${mode.name})', (tester) async {
      await pumpGlaze(tester, variants(), mode: mode, size: const Size(240, 360));
      await expectGolden(tester, 'button/rest-${mode.name}');
    });

    testWidgets('disabled (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        variants(disabled: Readable.constant(true)),
        mode: mode,
        size: const Size(240, 360),
      );
      await expectGolden(tester, 'button/disabled-${mode.name}');
    });

    testWidgets('icons, icon-only and loading (${mode.name})', (tester) async {
      final loading = signal(true);
      await pumpGlaze(
        tester,
        Row(
          mainAxisSize: MainAxisSize.min,
          spacing: 8,
          children: [
            GlazeButton(label: 'Leading', leadingIcon: iconCheck, onPressed: () {}),
            GlazeButton(label: 'Trailing', trailingIcon: iconChevronDown, variant: GlazeButtonVariant.tertiary),
            GlazeButton.icon(icon: iconX, semanticLabel: 'Close'),
            GlazeButton(label: 'Saving', loading: loading),
          ],
        ),
        mode: mode,
        size: const Size(420, 80),
        reducedMotion: true, // the spinner at rest: no wall-clock phase
      );
      await expectGolden(tester, 'button/icons-${mode.name}');
    });

    for (final state in ['hover', 'pressed', 'focus']) {
      testWidgets('$state (${mode.name})', (tester) async {
        GlazeModality.reset();
        await pumpGlaze(
          tester,
          Row(
            mainAxisSize: MainAxisSize.min,
            spacing: 8,
            children: [
              for (final v in [
                GlazeButtonVariant.primary,
                GlazeButtonVariant.secondary,
                GlazeButtonVariant.tertiary,
                GlazeButtonVariant.ghost,
              ])
                GlazeButton(label: v.name, variant: v, onPressed: () {}),
            ],
          ),
          mode: mode,
          size: const Size(420, 80),
        );
        final target = find.text('primary');
        if (state == 'focus') {
          await tester.sendKeyEvent(LogicalKeyboardKey.tab);
        } else {
          final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
          await mouse.addPointer(location: tester.getCenter(target));
          await tester.pump();
          if (state == 'pressed') await mouse.down(tester.getCenter(target));
          addTearDown(mouse.removePointer);
        }
        await tester.pump();
        await tester.pump(const Duration(milliseconds: 300));
        await expectGolden(tester, 'button/$state-${mode.name}');
      });
    }
  }

  testWidgets('Enter activates on key down, Space on key up; disabled does not', (tester) async {
    var presses = 0;
    final disabled = signal(false);
    await pumpGlaze(tester, GlazeButton(label: 'Go', disabled: disabled, onPressed: () => presses++, autofocus: true));
    await tester.sendKeyDownEvent(LogicalKeyboardKey.enter);
    expect(presses, 1);
    await tester.sendKeyUpEvent(LogicalKeyboardKey.enter);
    await tester.sendKeyDownEvent(LogicalKeyboardKey.space);
    expect(presses, 1);
    await tester.sendKeyUpEvent(LogicalKeyboardKey.space);
    expect(presses, 2);
    await tester.tap(find.text('Go'));
    expect(presses, 3);
    disabled.value = true;
    await tester.pump();
    await tester.tap(find.text('Go'), warnIfMissed: false);
    expect(presses, 3);
  });

  testWidgets('alignment start: label at the start, trailing icon at the end', (tester) async {
    await pumpGlaze(
      tester,
      const SizedBox(
        width: 220,
        child: GlazeButton(
          label: 'Ethan',
          leadingIcon: iconUser,
          trailingIcon: iconChevronsUpDown,
          variant: GlazeButtonVariant.ghost,
          expand: true,
          alignment: GlazeButtonAlign.start,
        ),
      ),
      size: const Size(240, 60),
    );
    final button = tester.getRect(find.byType(GlazeButton));
    final label = tester.getRect(find.text('Ethan'));
    final icons = find.byType(GlazeIcon);
    final lead = tester.getRect(icons.first), trail = tester.getRect(icons.last);
    // The harness draws at 2x: compare in logical pixels.
    final k = button.width / 220;
    final t = GlazeThemeData.light().size;
    expect((lead.left - button.left) / k, t.buttonIconPx);
    expect((label.left - lead.right) / k, t.buttonGap);
    expect((button.right - trail.right) / k, t.buttonIconPx);
    expect(trail.left - label.right, greaterThan(100 * k));
  });

  for (final mode in modes) {
    testWidgets('expand + alignment start (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        const SizedBox(
          width: 220,
          child: GlazeButton(
            label: 'Ethan Huo',
            leadingIcon: iconUser,
            trailingIcon: iconChevronsUpDown,
            variant: GlazeButtonVariant.ghost,
            expand: true,
            alignment: GlazeButtonAlign.start,
          ),
        ),
        mode: mode,
        size: const Size(240, 60),
      );
      await expectGolden(tester, 'button/align-start-${mode.name}');
    });
  }

  for (final (leading, trailing) in [
    (null, null),
    (iconCheck, null),
    (null, iconChevronDown),
    (iconCheck, iconChevronDown),
  ]) {
    testWidgets('loading preserves the label and width (leading: ${leading != null}, trailing: ${trailing != null})', (
      tester,
    ) async {
      final busy = signal(false);
      await pumpGlaze(tester, GlazeButton(label: 'Save', loading: busy, leadingIcon: leading, trailingIcon: trailing));
      final button = find.byType(GlazeButton);
      final width = tester.getSize(button).width;
      busy.value = true;
      await tester.pump();
      final label = find.text('Save');
      expect(tester.widget<Text>(label).style!.color!.a, greaterThan(0));
      final spinner = tester.getRect(find.byType(GlazeSpinner));
      final text = tester.getRect(label);
      if (trailing != null && leading == null) {
        expect(spinner.left, greaterThanOrEqualTo(text.right));
      } else {
        expect(spinner.right, lessThanOrEqualTo(text.left));
      }
      expect(tester.getSize(button).width, width);
      busy.value = false;
      await tester.pumpAndSettle();
      expect(find.byType(GlazeSpinner), findsNothing);
      expect(tester.getSize(button).width, width);
    });
  }

  testWidgets('loading ignores presses', (tester) async {
    var presses = 0;
    await pumpGlaze(tester, GlazeButton(label: 'Go', loading: Readable.constant(true), onPressed: () => presses++));
    await tester.tap(find.text('Go'), warnIfMissed: false);
    expect(presses, 0);
  });

  testWidgets('rebuild with another readable: active follows the new one', (tester) async {
    final a = signal(true), b = signal(false);
    final swap = await pumpGlazeSwap<Readable<bool>>(
      tester,
      a,
      (active) => GlazeButton(label: 'Go', variant: GlazeButtonVariant.ghost, active: active, onPressed: () {}),
      reducedMotion: true,
    );
    final lit = await pixelsOf(tester);
    await swap(b);
    final rest = await pixelsOf(tester);
    expect(listEquals(lit, rest), isFalse, reason: 'b is inactive: the active look leaves with the swap');
    b.value = true;
    await settle(tester);
    expect(listEquals(await pixelsOf(tester), lit), isTrue);
    a.value = false;
    await settle(tester);
    expect(listEquals(await pixelsOf(tester), lit), isTrue, reason: 'the old readable no longer drives the button');
    b.value = false;
    await settle(tester);
    expect(listEquals(await pixelsOf(tester), rest), isTrue);
  });

  testWidgets('rebuild with another readable: loading follows the new one', (tester) async {
    final a = signal(true), b = signal(false);
    var presses = 0;
    final swap = await pumpGlazeSwap<Readable<bool>>(
      tester,
      a,
      (loading) => GlazeButton(label: 'Go', loading: loading, onPressed: () => presses++),
      reducedMotion: true,
    );
    await tester.tap(find.text('Go'), warnIfMissed: false);
    expect(presses, 0, reason: 'a is loading');
    await swap(b);
    await tester.tap(find.text('Go'));
    expect(presses, 1, reason: 'b is not');
    b.value = true;
    await settle(tester);
    await tester.tap(find.text('Go'), warnIfMissed: false);
    expect(presses, 1);
    a.value = false;
    await settle(tester);
    await tester.tap(find.text('Go'), warnIfMissed: false);
    expect(presses, 1, reason: 'the old readable no longer drives the button');
  });

  testWidgets('leadingBuilder sits in the icon slot and gets the label color', (tester) async {
    Color? seen;
    await pumpGlaze(
      tester,
      GlazeButton(
        label: 'Sign in',
        variant: GlazeButtonVariant.ink,
        expand: true,
        leadingBuilder: (context, color) {
          seen = color;
          return const SizedBox.expand(key: Key('mark'));
        },
        onPressed: () {},
      ),
      size: const Size(240, 80),
    );
    final t = GlazeTheme.of(tester.element(find.byType(GlazeButton)));
    expect(seen, t.colors.background, reason: 'ink text is the page color');
    expect(tester.getSize(find.byKey(const Key('mark'))), Size.square(t.size.icon));
  });
}
