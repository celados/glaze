import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';

import 'golden.dart';

void main() {
  for (final mode in modes) {
    testWidgets('every state at 8 and 16px (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        Column(
          mainAxisSize: MainAxisSize.min,
          spacing: 12,
          children: [
            for (final size in [8.0, 16.0])
              Row(
                mainAxisSize: MainAxisSize.min,
                spacing: 12,
                children: [for (final s in GlazeDotStatus.values) GlazeStatusDot(status: signal(s), size: size)],
              ),
          ],
        ),
        mode: mode,
        size: const Size(200, 60),
      );
      await expectGolden(tester, 'status_dot/states-${mode.name}');
    });
  }

  testWidgets('a live status repaints and relabels', (tester) async {
    final status = signal(GlazeDotStatus.online);
    await pumpGlaze(tester, GlazeStatusDot(status: status, semanticLabel: (s) => s.name));
    expect(find.bySemanticsLabel('online'), findsOneWidget);
    status.value = GlazeDotStatus.attention;
    await tester.pump();
    expect(find.bySemanticsLabel('attention'), findsOneWidget);
  });
}
