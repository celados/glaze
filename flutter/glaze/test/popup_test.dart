import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:glaze/raw.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import 'golden.dart';

void main() {
  testWidgets('follows its signal; Escape and an outside press ask the owner', (tester) async {
    final open = signal(false);
    final asked = <PopupDismissal>[];
    await pumpGlaze(
      tester,
      RawPopup(
        open: open,
        onDismiss: (how) => asked.add(how),
        anchor: (context, o) => GlazeButton(label: 'Anchor', onPressed: () => open.value = !open.peek()),
        content: (context, o) =>
            const Focus(autofocus: true, child: SizedBox(width: 100, height: 40, child: Text('Panel'))),
      ),
      size: const Size(320, 240),
    );
    expect(find.text('Panel'), findsNothing);
    await tester.tap(find.text('Anchor'));
    await tester.pumpAndSettle();
    expect(open.value, isTrue);
    expect(find.text('Panel'), findsOneWidget);
    // Below the anchor, 4px away.
    expect(tester.getTopLeft(find.text('Panel')).dy, greaterThan(tester.getBottomLeft(find.text('Anchor')).dy));

    await tester.sendKeyEvent(LogicalKeyboardKey.escape);
    await tester.pumpAndSettle();
    expect(asked, [PopupDismissal.escapeKey]);
    expect(open.value, isTrue, reason: 'the popup never writes its signal');
    open.value = false;
    await tester.pumpAndSettle();
    expect(find.text('Panel'), findsNothing);

    open.value = true;
    await tester.pumpAndSettle();
    expect(find.text('Panel'), findsOneWidget);
    await tester.tapAt(const Offset(5, 5));
    await tester.pumpAndSettle();
    expect(asked, [PopupDismissal.escapeKey, PopupDismissal.outsidePress]);
    open.value = false;
    await tester.pumpAndSettle();
    expect(find.text('Panel'), findsNothing);
  });

  testWidgets('presence moves the composite layer: the content builds once while it enters', (tester) async {
    final open = signal(false);
    var builds = 0;
    await pumpGlaze(
      tester,
      RawPopup(
        open: open,
        onDismiss: (_) => open.value = false,
        anchor: (context, o) => const SizedBox(width: 80, height: 32, child: Text('Anchor')),
        content: (context, o) {
          builds++;
          return const SizedBox(width: 100, height: 40, child: Text('Panel'));
        },
      ),
      size: const Size(320, 240),
    );
    open.value = true;
    await tester.pump();
    await tester.pump();
    final first = builds;
    for (var i = 0; i < 10; i++) {
      await tester.pump(const Duration(milliseconds: 16));
    }
    await tester.pumpAndSettle();
    expect(builds - first, lessThanOrEqualTo(1), reason: 'at most one rebuild (the placement after the first frame)');
    expect(tester.renderObject<RenderReactiveOpacity>(find.byType(ReactiveOpacity)).opacity, 1);
  });
}
