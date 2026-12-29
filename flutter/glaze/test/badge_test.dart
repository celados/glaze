import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';

import 'golden.dart';

Widget row(GlazeBadgeVariant v, {bool high = false}) => Wrap(
  spacing: 8,
  runSpacing: 8,
  children: [
    GlazeBadge(label: 'Neutral', variant: v),
    GlazeBadge(label: 'Danger', variant: v, status: GlazeStatus.danger, highContrast: high),
    GlazeBadge(label: 'Success', variant: v, status: GlazeStatus.success, highContrast: high),
    GlazeBadge(label: 'Warning', variant: v, status: GlazeStatus.warning, highContrast: high),
    GlazeBadge(label: 'Info', variant: v, status: GlazeStatus.info, highContrast: high),
  ],
);

void main() {
  for (final mode in modes) {
    for (final v in GlazeBadgeVariant.values) {
      testWidgets('${v.name} (${mode.name})', (tester) async {
        await pumpGlaze(tester, row(v), mode: mode, size: const Size(420, 80));
        await expectGolden(tester, 'badge/${v.name}-${mode.name}');
      });
    }

    testWidgets('high contrast (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        Column(
          mainAxisSize: MainAxisSize.min,
          spacing: 8,
          children: [row(GlazeBadgeVariant.solid, high: true), row(GlazeBadgeVariant.dot, high: true)],
        ),
        mode: mode,
        size: const Size(420, 100),
      );
      await expectGolden(tester, 'badge/high-contrast-${mode.name}');
    });

    testWidgets('compact (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        row(GlazeBadgeVariant.dot),
        theme: GlazeThemeData(mode: mode, size: GlazeSizeName.compact),
        size: const Size(420, 80),
      );
      await expectGolden(tester, 'badge/compact-${mode.name}');
    });
  }

  testWidgets('a live label updates its leaf and is announced', (tester) async {
    final count = signal('3');
    final handle = tester.ensureSemantics();
    await pumpGlaze(tester, GlazeBadge.live(label: count, status: GlazeStatus.info));
    expect(find.text('3'), findsOneWidget);
    count.value = '12';
    await tester.pump();
    expect(find.text('12'), findsOneWidget);
    expect(tester.getSemantics(find.text('12')).label, '12');
    handle.dispose();
  });

  testWidgets('height follows the density', (tester) async {
    await pumpGlaze(tester, const GlazeBadge(label: 'x'));
    expect(tester.getSize(find.byType(GlazeBadge)).height, 24);
    await pumpGlaze(
      tester,
      const GlazeBadge(label: 'x'),
      theme: GlazeThemeData(mode: GlazeMode.light, size: GlazeSizeName.compact),
    );
    expect(tester.getSize(find.byType(GlazeBadge)).height, 20);
  });
}
