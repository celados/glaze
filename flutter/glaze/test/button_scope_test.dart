import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import 'golden.dart';

List<GlazeButtonVariant> _variants(WidgetTester tester) => [
  for (final e in tester.elementList(find.byType(GlazeButton))) GlazeButton.effectiveVariantOf(e),
];

void main() {
  testWidgets('demotePrimary draws primary as secondary; the other variants stay', (tester) async {
    final demote = signal(true);
    await pumpGlaze(
      tester,
      Reactive(
        builder: (context) => GlazeButtonScope(
          demotePrimary: demote.value,
          child: Row(
            mainAxisSize: MainAxisSize.min,
            spacing: 8,
            children: [
              GlazeButton(label: 'Approve', onPressed: () {}),
              GlazeButton(label: 'Delete', variant: GlazeButtonVariant.destructive, onPressed: () {}),
              GlazeButton(label: 'More', variant: GlazeButtonVariant.ghost, onPressed: () {}),
            ],
          ),
        ),
      ),
      size: const Size(360, 80),
    );
    expect(_variants(tester), [GlazeButtonVariant.secondary, GlazeButtonVariant.destructive, GlazeButtonVariant.ghost]);
    final demoted = await pixelsOf(tester);

    demote.value = false;
    await settle(tester);
    expect(_variants(tester), [GlazeButtonVariant.primary, GlazeButtonVariant.destructive, GlazeButtonVariant.ghost]);
    expect(await pixelsOf(tester), isNot(demoted), reason: 'the paint follows the scope');
  });

  testWidgets('a nested scope replaces the outer one', (tester) async {
    await pumpGlaze(
      tester,
      GlazeButtonScope(
        demotePrimary: true,
        child: Row(
          mainAxisSize: MainAxisSize.min,
          spacing: 8,
          children: [
            GlazeButton(label: 'Page', onPressed: () {}),
            GlazeButtonScope(
              child: GlazeButton(label: 'Inspector', onPressed: () {}),
            ),
          ],
        ),
      ),
    );
    expect(_variants(tester), [GlazeButtonVariant.secondary, GlazeButtonVariant.primary]);
  });

  testWidgets('without a scope the variant is the declared one', (tester) async {
    await pumpGlaze(tester, GlazeButton(label: 'Go', onPressed: () {}));
    expect(_variants(tester), [GlazeButtonVariant.primary]);
  });
}
