// GlazeNumberTicker: settled first value, only changed places roll, a new
// place rolls in from 0, reduced motion switches at once, the roll moves
// composited transforms only, screen readers hear the whole text.
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/patterns.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import 'golden.dart';

/// Each place's vertical offset in numeral heights (0 = showing 0, 7 = 7).
List<double> _places(WidgetTester tester) {
  final transforms = tester.renderObjectList<RenderReactiveTransform>(find.byType(ReactiveTransform)).toList();
  return [for (final r in transforms) -r.matrix.getTranslation().y / (r.size.height / 10)];
}

void main() {
  late Signal<num> value;
  Widget ticker({String suffix = ' ms', String Function(num)? format}) => Center(
    child: GlazeNumberTicker(value: value, suffix: suffix, format: format),
  );

  setUp(() => value = signal<num>(42));

  testWidgets('the first value shows settled', (tester) async {
    await pumpGlaze(tester, ticker());
    expect(_places(tester).map((v) => v.round()), [4, 2]);
    expect(find.text(' ms'), findsOneWidget);
  });

  testWidgets('a change rolls only the places that changed, to the new digit', (tester) async {
    await pumpGlaze(tester, ticker());
    value.value = 47;
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 150));
    final mid = _places(tester);
    expect(mid[0], closeTo(4, 0.001), reason: 'the tens stay');
    expect(mid[1], inExclusiveRange(2, 7), reason: 'the ones roll');
    await tester.pumpAndSettle();
    expect(_places(tester).map((v) => v.round()), [4, 7]);
  });

  testWidgets('a place that appears rolls in from 0; the others keep their place', (tester) async {
    value.value = 999;
    await pumpGlaze(tester, ticker());
    value.value = 1000;
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 100));
    final mid = _places(tester);
    expect(mid.length, 4);
    expect(mid[0], inExclusiveRange(0, 1), reason: 'the new thousands roll in from 0');
    await tester.pumpAndSettle();
    expect(_places(tester).map((v) => v.round()), [1, 0, 0, 0]);
  });

  testWidgets('reduced motion switches at once', (tester) async {
    await pumpGlaze(tester, ticker(), reducedMotion: true);
    value.value = 58;
    await tester.pump();
    await tester.pump();
    expect(_places(tester).map((v) => v.round()), [5, 8]);
    expect(tester.hasRunningAnimations, isFalse);
  });

  testWidgets('non-digits stand still; a format rolls its decimals', (tester) async {
    value.value = 12.5;
    await pumpGlaze(tester, ticker(suffix: ' Mbps', format: (n) => n.toStringAsFixed(1)));
    expect(find.text('.'), findsOneWidget);
    value.value = 12.8;
    await tester.pumpAndSettle();
    expect(_places(tester).map((v) => v.round()), [1, 2, 8]);
  });

  testWidgets('screen readers hear the whole text once', (tester) async {
    final handle = tester.ensureSemantics();
    await pumpGlaze(tester, ticker());
    expect(find.bySemanticsLabel('42 ms'), findsOneWidget);
    handle.dispose();
  });

  testWidgets('the roll rebuilds nothing per frame', (tester) async {
    await pumpGlaze(tester, ticker());
    value.value = 47;
    await tester.pump(); // the change rebuilds the row once
    await tester.pump(); // the watch starts the roll
    var rebuilds = 0;
    debugOnRebuildDirtyWidget = (_, _) => rebuilds++;
    addTearDown(() => debugOnRebuildDirtyWidget = null);
    for (var i = 0; i < 20; i++) {
      await tester.pump(const Duration(milliseconds: 16));
    }
    expect(_places(tester)[1], inExclusiveRange(2, 7), reason: 'still rolling');
    expect(rebuilds, 0);
  });

  group('goldens', () {
    for (final mode in modes) {
      testWidgets('rolling ${mode.name}', (tester) async {
        await pumpGlaze(tester, ticker(), mode: mode, size: const Size(160, 60));
        value.value = 47;
        await tester.pump();
        await tester.pump(const Duration(milliseconds: 120));
        await expectGolden(tester, 'number_ticker/rolling-${mode.name}');
      });
    }
  });
}
