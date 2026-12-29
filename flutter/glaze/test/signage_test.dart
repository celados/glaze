import 'dart:math' as math;

import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';

import 'golden.dart';

double _luminance(Color c) {
  double ch(double v) => v <= 0.04045 ? v / 12.92 : math.pow((v + 0.055) / 1.055, 2.4).toDouble();
  return 0.2126 * ch(c.r) + 0.7152 * ch(c.g) + 0.0722 * ch(c.b);
}

double _contrast(Color a, Color b) {
  final (hi, lo) = (math.max(_luminance(a), _luminance(b)), math.min(_luminance(a), _luminance(b)));
  return (hi + 0.05) / (lo + 0.05);
}

void main() {
  group('the signage brand', () {
    for (final mode in GlazeMode.values) {
      test('${mode.name}: yellow on labelled fills, ink controls, neutral highlights', () {
        final t = GlazeThemeData(mode: mode, brand: GlazeBrandName.signage);
        final yellow = GlazeThemeData(mode: mode, brand: GlazeBrandName.yellow).brand;
        expect(t.brand.primary, yellow.primary);
        expect(t.brand.primaryHover, yellow.primaryHover);
        expect(t.brand.primaryForeground, yellow.primaryForeground);
        expect(t.brand.controlOn, t.colors.foreground);
        expect(t.brand.focusRing, t.colors.foreground);
        expect(t.brand.controlOnForeground, t.colors.background);
        expect(t.brand.soft, t.colors.hover);
        expect(t.brand.softActive, t.colors.active);
        expect(t.brand.controlOn, isNot(t.brand.primary));
        // The thumb on the on track, and the hover track, stay legible.
        expect(_contrast(t.brand.controlOnForeground, t.brand.controlOn), greaterThanOrEqualTo(3));
        expect(_contrast(t.brand.controlOnForeground, t.brand.controlOnHover), greaterThanOrEqualTo(3));
      });
    }

    test('the stock brands keep a white glyph on their control fill', () {
      for (final brand in [GlazeBrandName.orange, GlazeBrandName.blue, GlazeBrandName.standard]) {
        expect(GlazeThemeData(brand: brand).brand.controlOnForeground, const Color(0xFFFFFFFF));
      }
    });
  });

  group('controls read the control and soft roles', () {
    for (final mode in modes) {
      testWidgets('golden: switch, radio, tabs and a primary button (${mode.name})', (tester) async {
        await pumpGlaze(
          tester,
          Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: 16,
              children: [
                const Row(
                  spacing: 16,
                  children: [
                    GlazeSwitch(semanticLabel: 'off'),
                    GlazeSwitch(defaultChecked: true, semanticLabel: 'on'),
                  ],
                ),
                const GlazeRadioGroup<String>(
                  items: [
                    GlazeRadio(value: 'a', label: 'Daily'),
                    GlazeRadio(value: 'b', label: 'Weekly'),
                  ],
                  defaultValue: 'b',
                ),
                GlazeTabs<String>(
                  variant: GlazeTabsVariant.underline,
                  defaultValue: 'sync',
                  items: const [
                    GlazeTab(value: 'general', label: 'General'),
                    GlazeTab(value: 'sync', label: 'Sync'),
                  ],
                  panel: (context, value) => const SizedBox.shrink(),
                ),
                GlazeButton(label: 'Approve', onPressed: () {}),
              ],
            ),
          ),
          theme: GlazeThemeData(mode: mode, brand: GlazeBrandName.signage),
          size: const Size(320, 260),
        );
        await settle(tester);
        await expectGolden(tester, 'signage/controls-${mode.name}');
      });
    }

    for (final mode in modes) {
      testWidgets('a disabled primary turns neutral, not a faded yellow (${mode.name})', (tester) async {
        final theme = GlazeThemeData(mode: mode, brand: GlazeBrandName.signage);
        final off = signal(true);
        await pumpGlaze(
          tester,
          Padding(
            padding: const EdgeInsets.all(16),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              spacing: 16,
              children: [
                GlazeButton(label: 'Approve', disabled: off, onPressed: () {}),
                GlazeButton(label: 'Later', variant: GlazeButtonVariant.secondary, disabled: off, onPressed: () {}),
              ],
            ),
          ),
          theme: theme,
          size: const Size(280, 72),
        );
        await settle(tester);
        Color? ink(String label) => tester.widget<Text>(find.text(label)).style?.color;
        // Full opacity, muted label; the secondary beside it still halves.
        expect(find.ancestor(of: find.text('Approve'), matching: find.byType(Opacity)), findsNothing);
        expect(ink('Approve'), theme.colors.mutedForeground);
        await expectGolden(tester, 'signage/disabled-primary-${mode.name}');
        off.value = false;
        await settle(tester);
        expect(ink('Approve'), theme.brand.primaryForeground);
      });
    }

    for (final (name, field) in [
      ('input', const GlazeInput(width: 200, defaultValue: 'proxy', semanticLabel: 'Name')),
      ('textarea', const GlazeTextarea(defaultValue: 'proxy', semanticLabel: 'Notes')),
    ]) {
      testWidgets('the $name selection is the soft-active role, not the brand fill', (tester) async {
        final theme = GlazeThemeData(brand: GlazeBrandName.signage);
        await pumpGlaze(
          tester,
          SizedBox(width: 240, child: field),
          theme: theme,
          size: const Size(320, 160),
        );
        final editable = tester.widget<EditableText>(find.byType(EditableText));
        expect(editable.selectionColor, theme.brand.softActive);
      });
    }
  });
}
