import 'package:flutter/gestures.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/charts.dart';
import 'package:glaze/glaze.dart';
import 'package:rill_flutter/rill_flutter.dart';

Widget _scene({
  required List<RankedBarEntry> entries,
  String atLeastLabel = 'at least',
  String incompleteLabel = 'Incomplete data',
  int? limit,
  bool reduce = false,
  ChartRelease release = ChartRelease.clear,
  ChartPinController? pinController,
  ValueChanged<RankedBarDatum?>? onActiveChanged,
}) => MediaQuery(
  data: MediaQueryData(disableAnimations: reduce),
  child: Directionality(
    textDirection: TextDirection.ltr,
    child: GlazeTheme(
      data: GlazeThemeData.light(),
      child: TapRegionSurface(
        child: Stack(
          children: [
            const Positioned.fill(child: ColoredBox(color: Color(0x00000000))),
            Center(
              child: SizedBox(
                width: 280,
                child: GlazeRankedBars(
                  entries: entries,
                  atLeastLabel: atLeastLabel,
                  incompleteLabel: incompleteLabel,
                  limit: limit,
                  release: release,
                  pinController: pinController,
                  onActiveChanged: onActiveChanged,
                  formatValue: (v) => '${v.toStringAsFixed(0)} MB',
                ),
              ),
            ),
          ],
        ),
      ),
    ),
  ),
);

List<RankedBarTrackPainter> _trackPainters(WidgetTester tester) {
  final finders = find.descendant(of: find.byType(GlazeRankedBars), matching: find.byType(ReactivePaint));
  return [
    for (final element in finders.evaluate())
      if ((element.widget as ReactivePaint).painter case final RankedBarTrackPainter p) p,
  ];
}

List<Invocation> _paintCalls(WidgetTester tester, int rowIndex) {
  final finders = find.descendant(of: find.byType(GlazeRankedBars), matching: find.byType(ReactivePaint));
  var seen = 0;
  for (final element in finders.evaluate()) {
    final rp = element.widget as ReactivePaint;
    if (rp.painter is! RankedBarTrackPainter) continue;
    if (seen == rowIndex) {
      final cpFinder = find.descendant(of: find.byWidget(rp), matching: find.byType(CustomPaint));
      final canvas = TestRecordingCanvas();
      tester.widget<CustomPaint>(cpFinder).painter!.paint(canvas, tester.getSize(cpFinder));
      return [for (final c in canvas.invocations) c.invocation];
    }
    seen++;
  }
  throw StateError('No RankedBarTrackPainter at index $rowIndex');
}

void main() {
  test('computeRankedBars sorts by lowerBound, keeps missing last, and computes hatch extents', () {
    final model = computeRankedBars(
      const [
        RankedBarEntry(id: 'missing1', label: 'NoEstimateA'),
        RankedBarEntry(id: 'bounded', label: 'Bounded', lowerBound: 300, upperBound: 500),
        RankedBarEntry(id: 'zero', label: 'ExactZero', lowerBound: 0, upperBound: 0),
        RankedBarEntry(id: 'atLeast', label: 'Unbounded', lowerBound: 300),
        RankedBarEntry(id: 'nan', label: 'NaNEntry', lowerBound: double.nan),
        RankedBarEntry(id: 'exact', label: 'ExactTop', lowerBound: 400, upperBound: 400),
        RankedBarEntry(id: 'zeroHatched', label: 'ZeroToTwo', lowerBound: 0, upperBound: 200),
      ],
      atLeastLabel: '至少',
      incompleteLabel: '数据不全',
      formatValue: (v) => '${v.toStringAsFixed(0)} MB',
    );

    // Order: ExactTop(400), Bounded(300), Unbounded(300) [stable tie], ExactZero(0),
    // ZeroToTwo(0) [stable tie], NoEstimateA(null), NaNEntry(NaN -> null).
    expect(model.rows.map((r) => r.entry.id).toList(), [
      'exact',
      'bounded',
      'atLeast',
      'zero',
      'zeroHatched',
      'missing1',
      'nan',
    ]);
    // Shared zero domain spans to the largest upper bound (500).
    expect(model.domainMax, closeTo(500, 1e-9));

    // Exact: solid to 400/500 = 0.8, no hatch, plain value text.
    final exact = model.rows[0];
    expect(exact.coverage, RankedBarCoverage.exact);
    expect(exact.solidFraction, closeTo(0.8, 1e-9));
    expect(exact.hasHatch, isFalse);
    expect(exact.valueText, '400 MB');

    // Bounded: solid to 300/500 = 0.6, hatch [0.6, 1.0], labelled with caller's atLeastLabel.
    final bounded = model.rows[1];
    expect(bounded.coverage, RankedBarCoverage.bounded);
    expect(bounded.solidFraction, closeTo(0.6, 1e-9));
    expect(bounded.hatchStartFraction, closeTo(0.6, 1e-9));
    expect(bounded.hatchEndFraction, closeTo(1.0, 1e-9));
    expect(bounded.solidRect(200, 8), const Rect.fromLTWH(0, 0, 120, 8));
    expect(bounded.hatchRect(200, 8), const Rect.fromLTWH(120, 0, 80, 8));
    expect(bounded.valueText, '至少 300 MB');

    // Unbounded partial: solid to 0.6, no hatch, atLeast label.
    final atLeast = model.rows[2];
    expect(atLeast.coverage, RankedBarCoverage.atLeast);
    expect(atLeast.solidFraction, closeTo(0.6, 1e-9));
    expect(atLeast.hasHatch, isFalse);
    expect(atLeast.valueText, '至少 300 MB');

    // Exact zero has an estimate (0.0) and ranks ahead of incomplete entries.
    final zero = model.rows[3];
    expect(zero.coverage, RankedBarCoverage.exact);
    expect(zero.hasEstimate, isTrue);
    expect(zero.solidFraction, 0);

    // Zero lower bound with positive upper bound draws hatch from 0 to 200/500 = 0.4.
    final zeroHatched = model.rows[4];
    expect(zeroHatched.coverage, RankedBarCoverage.bounded);
    expect(zeroHatched.solidFraction, 0);
    expect(zeroHatched.hatchStartFraction, 0);
    expect(zeroHatched.hatchEndFraction, closeTo(0.4, 1e-9));

    // Missing / NaN entries have no estimate and null solidFraction (never 0).
    for (final incomplete in [model.rows[5], model.rows[6]]) {
      expect(incomplete.coverage, RankedBarCoverage.incomplete);
      expect(incomplete.hasEstimate, isFalse);
      expect(incomplete.solidFraction, isNull);
      expect(incomplete.hatchStartFraction, isNull);
      expect(incomplete.hatchEndFraction, isNull);
      expect(incomplete.solidRect(200, 8), isNull);
      expect(incomplete.hatchRect(200, 8), isNull);
      expect(incomplete.valueText, '数据不全');
    }

    // All-zero known entries map 0 to 0.0 (not midpoint 0.5).
    final allZero = computeRankedBars(
      const [RankedBarEntry(id: 'z', label: 'Z', lowerBound: 0, upperBound: 0)],
      atLeastLabel: 'at least',
      incompleteLabel: 'Incomplete',
    );
    expect(allZero.rows.single.solidFraction, 0);

    // Limit slices after sorting and defensive upperBound < lowerBound produces no negative hatch.
    final capped = computeRankedBars(
      const [
        RankedBarEntry(id: 'a', label: 'A', lowerBound: 10, upperBound: 10),
        RankedBarEntry(id: 'b', label: 'B', lowerBound: 50, upperBound: 20),
        RankedBarEntry(id: 'c', label: 'C'),
      ],
      atLeastLabel: 'at least',
      incompleteLabel: 'No data',
      limit: 2,
    );
    expect(capped.rows.map((r) => r.entry.id).toList(), ['b', 'a']);
    expect(capped.rows.first.hasHatch, isFalse);
    expect(capped.rows.first.solidFraction, closeTo(1.0, 1e-9));
  });

  testWidgets('partial-coverage inputs match painter model and canvas commands', (tester) async {
    const entries = [
      RankedBarEntry(id: 'missing', label: 'Missing'),
      RankedBarEntry(id: 'bounded', label: 'Bounded', lowerBound: 200, upperBound: 400),
      RankedBarEntry(id: 'atLeast', label: 'AtLeast', lowerBound: 100, partialCount: 2),
      RankedBarEntry(id: 'exact', label: 'Exact', lowerBound: 300, upperBound: 300),
    ];
    await tester.pumpWidget(_scene(entries: entries, atLeastLabel: 'at least', incompleteLabel: 'Incomplete'));
    await tester.pumpAndSettle();

    final painters = _trackPainters(tester);
    expect(painters, hasLength(4));
    expect(painters.map((p) => p.row.entry.id).toList(), ['exact', 'bounded', 'atLeast', 'missing']);

    // Caller-supplied strings render verbatim; no hard-coded copy.
    expect(find.text('300 MB'), findsOneWidget);
    expect(find.text('at least 200 MB'), findsOneWidget);
    expect(find.text('at least 100 MB'), findsOneWidget);
    expect(find.text('Incomplete'), findsOneWidget);

    // Assert painter's computed model and settled rendered fractions.
    expect(painters[0].row.coverage, RankedBarCoverage.exact);
    expect(painters[0].renderedSolidFraction, closeTo(0.75, 1e-3));
    expect(painters[0].renderedHatchEndFraction, isNull);

    expect(painters[1].row.coverage, RankedBarCoverage.bounded);
    expect(painters[1].renderedSolidFraction, closeTo(0.5, 1e-3));
    expect(painters[1].renderedHatchEndFraction, closeTo(1.0, 1e-3));

    expect(painters[2].row.coverage, RankedBarCoverage.atLeast);
    expect(painters[2].renderedSolidFraction, closeTo(0.25, 1e-3));
    expect(painters[2].renderedHatchEndFraction, isNull);

    expect(painters[3].row.coverage, RankedBarCoverage.incomplete);
    expect(painters[3].renderedSolidFraction, isNull);
    expect(painters[3].renderedHatchEndFraction, isNull);

    // Verify draw commands: bounded draws diagonal hatch lines; incomplete draws only the track.
    final exactCalls = _paintCalls(tester, 0);
    final boundedCalls = _paintCalls(tester, 1);
    final incompleteCalls = _paintCalls(tester, 3);
    expect(exactCalls.where((c) => c.memberName == #drawLine), isEmpty);
    expect(boundedCalls.where((c) => c.memberName == #drawLine), isNotEmpty);
    // Incomplete draws only the background track RRect (1 call), no solid bar, no hatch lines.
    expect(incompleteCalls.where((c) => c.memberName == #drawRRect), hasLength(1));
    expect(incompleteCalls.where((c) => c.memberName == #drawLine), isEmpty);
  });

  testWidgets('entrance and update springs settle and retarget by entry id; reduced motion snaps', (tester) async {
    await tester.pumpWidget(
      _scene(
        entries: const [
          RankedBarEntry(id: 'a', label: 'A', lowerBound: 100, upperBound: 200),
          RankedBarEntry(id: 'b', label: 'B', lowerBound: 200, upperBound: 200),
        ],
      ),
    );
    expect(tester.binding.transientCallbackCount, greaterThan(0));
    expect(_trackPainters(tester)[1].renderedSolidFraction, closeTo(0, 1e-3));
    await tester.pumpAndSettle();
    expect(_trackPainters(tester)[1].renderedSolidFraction, closeTo(0.5, 1e-3));
    expect(_trackPainters(tester)[1].renderedHatchEndFraction, closeTo(1.0, 1e-3));

    // Update entry 'a' lowerBound from 100 -> 200; springs smoothly from 0.5 -> 1.0.
    await tester.pumpWidget(
      _scene(
        entries: const [
          RankedBarEntry(id: 'a', label: 'A', lowerBound: 200, upperBound: 200),
          RankedBarEntry(id: 'b', label: 'B', lowerBound: 200, upperBound: 200),
        ],
      ),
    );
    expect(tester.binding.transientCallbackCount, greaterThan(0));
    await tester.pump(const Duration(milliseconds: 60));
    final midSolid = _trackPainters(tester).firstWhere((p) => p.row.entry.id == 'a').renderedSolidFraction!;
    expect(midSolid, inExclusiveRange(0.5, 1.0));
    await tester.pumpAndSettle();
    expect(_trackPainters(tester).firstWhere((p) => p.row.entry.id == 'a').renderedSolidFraction, closeTo(1.0, 1e-3));

    // Reduced motion snaps with zero transient callbacks.
    await tester.pumpWidget(
      _scene(
        reduce: true,
        entries: const [
          RankedBarEntry(id: 'a', label: 'A', lowerBound: 50, upperBound: 200),
          RankedBarEntry(id: 'b', label: 'B', lowerBound: 200, upperBound: 200),
        ],
      ),
    );
    expect(tester.binding.transientCallbackCount, 0);
    expect(_trackPainters(tester).firstWhere((p) => p.row.entry.id == 'a').renderedSolidFraction, closeTo(0.25, 1e-3));
  });

  testWidgets('desktop hover/pin shows tooltip while touch pin reports readout without tooltip', (tester) async {
    final events = <RankedBarDatum?>[];
    final controller = ChartPinController();
    await tester.pumpWidget(
      _scene(
        release: ChartRelease.pin,
        pinController: controller,
        onActiveChanged: events.add,
        entries: const [
          RankedBarEntry(id: 'top', label: 'Safari', lowerBound: 300, upperBound: 300),
          RankedBarEntry(id: 'mid', label: 'curl', lowerBound: 150),
        ],
      ),
    );
    await tester.pumpAndSettle();

    // Desktop hover shows tooltip, click pins, Esc unpins.
    final rowRect = tester.getRect(find.text('curl'));
    final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
    await mouse.addPointer(location: rowRect.center);
    await tester.pumpAndSettle();
    expect(events.last!.row.entry.id, 'mid');
    expect(events.last!.pinned, isFalse);
    expect(find.byType(GlazeChartTooltip), findsOneWidget);
    expect(find.descendant(of: find.byType(GlazeChartTooltip), matching: find.text('curl')), findsOneWidget);
    expect(find.descendant(of: find.byType(GlazeChartTooltip), matching: find.text('at least 150 MB')), findsOneWidget);

    await mouse.down(rowRect.center);
    await mouse.up();
    await tester.pumpAndSettle();
    expect(events.last!.pinned, isTrue);
    await mouse.removePointer();
    await tester.pumpAndSettle();
    expect(find.byType(GlazeChartTooltip), findsOneWidget);

    await tester.sendKeyDownEvent(LogicalKeyboardKey.escape);
    await tester.sendKeyUpEvent(LogicalKeyboardKey.escape);
    await tester.pumpAndSettle();
    expect(events.last, isNull);
    expect(find.byType(GlazeChartTooltip), findsNothing);

    // Touch tap pins and notifies readout with no floating tooltip.
    await tester.tapAt(rowRect.center);
    await tester.pumpAndSettle();
    expect(events.last!.row.entry.id, 'mid');
    expect(events.last!.pinned, isTrue);
    expect(find.byType(GlazeChartTooltip), findsNothing);

    // Tapping outside releases the pin.
    await tester.tapAt(const Offset(5, 5));
    await tester.pumpAndSettle();
    expect(events.last, isNull);

    // Pin again, then clear via ChartPinController.
    await tester.tapAt(rowRect.center);
    await tester.pumpAndSettle();
    expect(events.last!.pinned, isTrue);

    controller.clear();
    await tester.pumpAndSettle();
    expect(events.last, isNull);
  });

  testWidgets('floating tooltip tracks continuously across scripted hover sweep without freezing', (tester) async {
    await tester.pumpWidget(
      _scene(
        entries: const [
          RankedBarEntry(id: 'a', label: 'Safari', lowerBound: 300, upperBound: 300),
          RankedBarEntry(id: 'b', label: 'Docker', lowerBound: 200, upperBound: 260),
        ],
      ),
    );
    await tester.pumpAndSettle();

    final rowRect = tester.getRect(find.text('Safari'));
    final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
    await mouse.addPointer(location: Offset(rowRect.left + 8, rowRect.center.dy));
    await tester.pump();
    final initialTipLeft = tester.getRect(find.byType(GlazeChartTooltip)).left;

    // Sweep pointer steadily across the row at 4 px per 16 ms frame.
    for (double x = rowRect.left + 12; x <= rowRect.left + 140; x += 4) {
      await mouse.moveTo(Offset(x, rowRect.center.dy));
      await tester.pump(const Duration(milliseconds: 16));
    }
    final movedTipLeft = tester.getRect(find.byType(GlazeChartTooltip)).left;
    // Previously follow() restarted the AnimationController on every hover event and froze the tooltip.
    expect(movedTipLeft, greaterThan(initialTipLeft + 40));

    await mouse.removePointer();
    await tester.pumpAndSettle();
  });
}
