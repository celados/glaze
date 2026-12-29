import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';

import 'golden.dart';

void main() {
  for (final mode in modes) {
    testWidgets('statuses at 16 and 32 (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        Column(
          mainAxisSize: MainAxisSize.min,
          spacing: 12,
          children: [
            for (final size in [16.0, 32.0])
              Row(
                mainAxisSize: MainAxisSize.min,
                spacing: 12,
                children: [for (final s in GlazeStatusGlyphStatus.values) GlazeStatusGlyph(status: s, size: size)],
              ),
          ],
        ),
        mode: mode,
        size: const Size(200, 100),
      );
      await expectGolden(tester, 'status_glyph/statuses-${mode.name}');
    });
  }

  testWidgets('announces its status; decorative hides it', (tester) async {
    final handle = tester.ensureSemantics();
    await pumpGlaze(
      tester,
      const Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          GlazeStatusGlyph(status: GlazeStatusGlyphStatus.error),
          GlazeStatusGlyph(status: GlazeStatusGlyphStatus.info, semanticLabel: 'Heads up'),
          GlazeStatusGlyph(status: GlazeStatusGlyphStatus.success, decorative: true),
        ],
      ),
    );
    expect(find.bySemanticsLabel('Error'), findsOneWidget);
    expect(find.bySemanticsLabel('Heads up'), findsOneWidget);
    expect(find.bySemanticsLabel('Success'), findsNothing);
    handle.dispose();
  });
}
