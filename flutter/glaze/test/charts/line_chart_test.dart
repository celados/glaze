import 'package:flutter/gestures.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/charts.dart';
import 'package:glaze/glaze.dart';

Widget _scene({
  bool reduce = false,
  double middle = 20,
  ChartRelease release = ChartRelease.clear,
  bool holdToScrub = false,
  ChartPinController? pinController,
  ValueChanged<LineChartDatum?>? onActiveChanged,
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
                width: 240,
                child: GlazeLineChart(
                  x: const [1, 2, 4],
                  area: true,
                  logarithmic: true,
                  breakBefore: const {2},
                  release: release,
                  holdToScrub: holdToScrub,
                  pinController: pinController,
                  onActiveChanged: onActiveChanged,
                  series: [
                    (name: 'rtt', color: const Color(0xff123456), values: [10, middle, 40]),
                    (name: 'site', color: const Color(0xff654321), values: [25, null, 30]),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    ),
  ),
);

List<Invocation> _plotCommands(WidgetTester tester) {
  final finder = find.descendant(of: find.byType(GlazeLineChart), matching: find.byType(CustomPaint)).first;
  final canvas = TestRecordingCanvas();
  tester.widget<CustomPaint>(finder).painter!.paint(canvas, tester.getSize(finder));
  return [for (final call in canvas.invocations) call.invocation];
}

List<Invocation> _ruleCommands(WidgetTester tester) {
  final finder = find.descendant(of: find.byType(GlazeLineChart), matching: find.byType(CustomPaint)).at(1);
  final canvas = TestRecordingCanvas();
  tester.widget<CustomPaint>(finder).painter!.paint(canvas, tester.getSize(finder));
  return [for (final call in canvas.invocations) call.invocation];
}

/// Evaluates the minimum vertical distance from [dot] to any drawn stroke [Path]
/// or single-point circle belonging to [color] in [_Lines] paint commands.
/// Returns `null` if no stroke path or point of [color] covers [dot.dx].
double? _curveDistanceAtDot(List<Invocation> plotCommands, Color color, Offset dot) {
  double? best;
  for (final cmd in plotCommands) {
    if (cmd.memberName == #drawPath) {
      final path = cmd.positionalArguments[0] as Path;
      final paint = cmd.positionalArguments[1] as Paint;
      if (paint.style != PaintingStyle.stroke || paint.color != color) continue;
      for (final metric in path.computeMetrics()) {
        final start = metric.getTangentForOffset(0)?.position;
        final end = metric.getTangentForOffset(metric.length)?.position;
        if (start == null || end == null) continue;
        if (dot.dx < start.dx - 0.5 || dot.dx > end.dx + 0.5) continue;
        // Coarse scan + local refinement along arc length so step verticals & Catmull-Rom are exact.
        const steps = 256;
        var loIdx = 0;
        var hiIdx = steps;
        for (var i = 0; i <= steps; i++) {
          final pos = metric.getTangentForOffset(metric.length * i / steps)!.position;
          final d = (pos - dot).distance;
          if (best == null || d < best) best = d;
          if (pos.dx <= dot.dx) loIdx = i;
          if (pos.dx >= dot.dx && hiIdx == steps) hiIdx = i;
        }
        // Refine bracket around dot.dx.
        var a = metric.length * (loIdx > 0 ? loIdx - 1 : 0) / steps;
        var b = metric.length * (hiIdx < steps ? hiIdx + 1 : steps) / steps;
        for (var k = 0; k < 24; k++) {
          final m1 = a + (b - a) / 3;
          final m2 = b - (b - a) / 3;
          final p1 = metric.getTangentForOffset(m1)!.position;
          final p2 = metric.getTangentForOffset(m2)!.position;
          final d1 = (p1 - dot).distance;
          final d2 = (p2 - dot).distance;
          if (best == null || d1 < best) best = d1;
          if (d2 < best) best = d2;
          if (d1 < d2) {
            b = m2;
          } else {
            a = m1;
          }
        }
      }
    } else if (cmd.memberName == #drawCircle) {
      final center = cmd.positionalArguments[0] as Offset;
      final paint = cmd.positionalArguments[2] as Paint;
      if (paint.color != color) continue;
      if ((center.dx - dot.dx).abs() <= 0.5) {
        final d = (center - dot).distance;
        if (best == null || d < best) best = d;
      }
    }
  }
  return best;
}

({double? ruleX, Map<Color, Offset> dots}) _extractRuleGeometry(WidgetTester tester) {
  final cmds = _ruleCommands(tester);
  double? ruleX;
  final dots = <Color, Offset>{};
  for (final cmd in cmds) {
    if (cmd.memberName == #drawLine) {
      final p1 = cmd.positionalArguments[0] as Offset;
      ruleX = p1.dx;
    } else if (cmd.memberName == #drawCircle) {
      final center = cmd.positionalArguments[0] as Offset;
      final radius = (cmd.positionalArguments[1] as num).toDouble();
      final paint = cmd.positionalArguments[2] as Paint;
      // Series indicator inner dots have radius 3.0 (ring is 4.5, pin marker is 2.5).
      if (radius == 3.0) {
        dots[paint.color] = center;
      }
    }
  }
  return (ruleX: ruleX, dots: dots);
}

void main() {
  testWidgets('plot honors seams and nulls; geometry retargets from its displayed height', (tester) async {
    await tester.pumpWidget(_scene());
    double middleY() {
      final commands = _plotCommands(tester);
      final paths = commands.where((c) => c.memberName == #drawPath).toList();
      // Only the first two RTT points connect; area closes within the same run.
      expect(paths, hasLength(2));
      expect(commands.where((c) => c.memberName == #drawCircle), hasLength(3));
      final stroke = paths.last.positionalArguments.first as Path;
      final metric = stroke.computeMetrics().single;
      final end = metric.getTangentForOffset(metric.length)!.position;
      expect(end.dx, closeTo(80, .01));
      return end.dy;
    }

    expect(middleY(), closeTo(160, .01));
    await tester.pumpAndSettle();
    expect(middleY(), closeTo(80, .01));
    await tester.pumpWidget(_scene(middle: 40));
    await tester.pump(const Duration(milliseconds: 75));
    final moving = middleY();
    expect(moving, inExclusiveRange(0, 80));
    await tester.pumpWidget(_scene(middle: 10));
    expect(middleY(), closeTo(moving, .02));
    await tester.pumpAndSettle();
    expect(middleY(), closeTo(160, .01));
  });

  testWidgets('entrance and updates settle; desktop hover flips tooltip, click pins, Esc / re-click unpins', (
    tester,
  ) async {
    final events = <LineChartDatum?>[];
    await tester.pumpWidget(_scene(onActiveChanged: events.add));
    expect(tester.binding.transientCallbackCount, greaterThan(0));
    await tester.pumpAndSettle();
    await tester.pumpWidget(_scene(middle: 33, onActiveChanged: events.add));
    expect(tester.binding.transientCallbackCount, greaterThan(0));
    await tester.pumpAndSettle();

    final chart = tester.getRect(find.byType(GlazeLineChart));
    final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
    await mouse.addPointer(location: chart.topLeft + const Offset(80, 10));
    await tester.pumpAndSettle();
    expect(events.last, isNotNull);
    expect(events.last!.index, 1);
    expect(events.last!.values, {'rtt': 33.0, 'site': null});
    expect(events.last!.pinned, isFalse);
    expect(find.text('2.0'), findsOneWidget);
    expect(find.text('33.0'), findsOneWidget);
    expect(find.text('—'), findsOneWidget);

    // Moving to bottom-right flips tooltip inside bounds.
    await mouse.moveTo(chart.bottomRight - const Offset(1, 1));
    await tester.pump();
    expect(tester.binding.transientCallbackCount, greaterThan(0));
    await tester.pumpAndSettle();
    final tipBox = tester.getRect(find.byType(GlazeChartTooltip));
    expect(tipBox.right, lessThan(chart.right - 8));
    expect(tipBox.bottom, lessThan(chart.bottom - 8));
    expect(find.text('4.0'), findsOneWidget);
    expect(find.text('40.0'), findsOneWidget);
    expect(find.text('30.0'), findsOneWidget);

    // Clicking pins the sample so mouse exit keeps the tooltip visible.
    await mouse.down(chart.bottomRight - const Offset(4, 10));
    await mouse.up();
    await tester.pumpAndSettle();
    expect(events.last!.pinned, isTrue);
    await mouse.removePointer();
    await tester.pumpAndSettle();
    expect(find.byType(GlazeChartTooltip), findsOneWidget);

    // Escape releases the pin.
    await tester.sendKeyDownEvent(LogicalKeyboardKey.escape);
    await tester.sendKeyUpEvent(LogicalKeyboardKey.escape);
    await tester.pumpAndSettle();
    expect(events.last, isNull);
    expect(find.byType(GlazeChartTooltip), findsNothing);
  });

  testWidgets('touch horizontal drag reads immediately with no floating tooltip; release clear vs pin', (tester) async {
    final clearEvents = <LineChartDatum?>[];
    await tester.pumpWidget(_scene(release: ChartRelease.clear, onActiveChanged: clearEvents.add));
    await tester.pumpAndSettle();
    final chart = tester.getRect(find.byType(GlazeLineChart));

    final finger = await tester.startGesture(chart.topLeft + const Offset(10, 40));
    await finger.moveTo(chart.topLeft + const Offset(80, 40));
    await tester.pumpAndSettle();
    expect(clearEvents.last, isNotNull);
    expect(clearEvents.last!.index, 1);
    expect(clearEvents.last!.pinned, isFalse);
    expect(find.byType(GlazeChartTooltip), findsNothing);

    await finger.up();
    await tester.pumpAndSettle();
    expect(clearEvents.last, isNull);

    // release: pin locks on lift; outside tap or controller clears.
    final pinEvents = <LineChartDatum?>[];
    final controller = ChartPinController();
    await tester.pumpWidget(
      _scene(release: ChartRelease.pin, pinController: controller, onActiveChanged: pinEvents.add),
    );
    await tester.pumpAndSettle();

    final finger2 = await tester.startGesture(chart.topLeft + const Offset(10, 40));
    await finger2.moveTo(chart.topLeft + const Offset(80, 40));
    await tester.pumpAndSettle();
    expect(pinEvents.last!.index, 1);
    expect(pinEvents.last!.pinned, isFalse);
    expect(find.byType(GlazeChartTooltip), findsNothing);

    await finger2.up();
    await tester.pumpAndSettle();
    expect(pinEvents.last!.index, 1);
    expect(pinEvents.last!.pinned, isTrue);
    expect(find.byType(GlazeChartTooltip), findsNothing);

    // Tap outside releases pin.
    await tester.tapAt(const Offset(5, 5));
    await tester.pumpAndSettle();
    expect(pinEvents.last, isNull);

    // Touch tap pins, then ChartPinController.clear() releases.
    await tester.tapAt(chart.topLeft + const Offset(80, 40));
    await tester.pumpAndSettle();
    expect(pinEvents.last!.index, 1);
    expect(pinEvents.last!.pinned, isTrue);

    controller.clear();
    await tester.pumpAndSettle();
    expect(pinEvents.last, isNull);
  });

  testWidgets('reduced motion snaps updates and holdToScrub follows only after hold', (tester) async {
    final events = <LineChartDatum?>[];
    await tester.pumpWidget(_scene(reduce: true, holdToScrub: true, onActiveChanged: events.add));
    expect(tester.binding.transientCallbackCount, 0);
    await tester.pumpWidget(_scene(reduce: true, middle: 28, holdToScrub: true, onActiveChanged: events.add));
    expect(tester.binding.transientCallbackCount, 0);

    final chart = tester.getRect(find.byType(GlazeLineChart));
    final finger = await tester.startGesture(chart.topLeft + const Offset(1, 10));
    await tester.pump();
    expect(events, isEmpty);
    await tester.pump(kLongPressTimeout + const Duration(milliseconds: 1));
    await finger.moveTo(chart.topLeft + const Offset(80, 10));
    await tester.pump();
    expect(events.last!.index, 1);
    expect(events.last!.values['rtt'], 28.0);
    expect(find.byType(GlazeChartTooltip), findsNothing);
    expect(tester.binding.transientCallbackCount, 0);
    await finger.up();
    await tester.pump();
    expect(events.last, isNull);
  });

  testWidgets('crosshair tracks pointer and dots stay on curve across steady sweep, fast reversal, and gaps', (
    tester,
  ) async {
    const colorA = Color(0xff112233);
    const colorB = Color(0xff445566);
    // 8 columns across 280 px -> 40 px column spacing.
    // Series A: steep peaks/valleys continuous across 0..4 and 5..7, seam breakBefore index 5 (between x=160 and x=200).
    // Series B: null gap at index 3 (x=120 px) and breakBefore seam at index 5 (single point at x=160).
    Widget buildChart(ChartCurve curve) => MediaQuery(
      data: const MediaQueryData(),
      child: Directionality(
        textDirection: TextDirection.ltr,
        child: GlazeTheme(
          data: GlazeThemeData.light(),
          child: Center(
            child: SizedBox(
              width: 280,
              child: GlazeLineChart(
                x: const [0, 1, 2, 3, 4, 5, 6, 7],
                curve: curve,
                height: 120,
                breakBefore: const {5},
                series: const [
                  (name: 'a', color: colorA, values: [20, 90, 15, 85, 30, 95, 10, 75]),
                  (name: 'b', color: colorB, values: [50, 70, 40, null, 65, 25, 80, 45]),
                ],
              ),
            ),
          ),
        ),
      ),
    );

    for (final curve in ChartCurve.values) {
      await tester.pumpWidget(buildChart(curve));
      await tester.pumpAndSettle();

      final chart = tester.getRect(find.byType(GlazeLineChart));
      final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
      await mouse.addPointer(location: chart.topLeft + const Offset(1, 60));
      await tester.pump();

      var maxDotError = 0.0;
      var maxSteadyLag = 0.0;
      var maxOuterOvershoot = 0.0;
      var maxReversalOvershoot = 0.0;
      var maxStopOvershoot = 0.0;
      var gapDotViolations = 0;
      var checkedGapFrames = 0;

      // 1. Steady sweep with high-rate sub-frame pointer events (4 events per 16 ms = 250 Hz,
      //    4 px per 16 ms = 250 px/s) across [4, 276].
      // Spring constant justification: ChartMotion.crosshair has mass=1, stiffness=300, damping=30.
      // Steady-state ramp lag of m*x'' + c*x' + k*x = k*v*t is (c/k)*v = (30/300)*250 = 25.0 px,
      // plus at most one frame step (4 px) -> theoretical bound <= 30 px.
      const steadyBound = 30.0;
      for (double px = 4; px <= 276; px += 4) {
        // Deliver 4 sub-frame mouse moves (simulating 250 Hz mouse polling on 60 Hz display).
        for (var sub = 1; sub <= 4; sub++) {
          final subX = px - 4 + sub;
          await mouse.moveTo(chart.topLeft + Offset(subX, 60));
        }
        await tester.pump(const Duration(milliseconds: 16));
        final plot = _plotCommands(tester);
        final rule = _extractRuleGeometry(tester);
        expect(rule.ruleX, isNotNull);
        final dx = rule.ruleX!;
        final lag = (px - dx).abs();
        if (lag > maxSteadyLag) maxSteadyLag = lag;

        for (final entry in rule.dots.entries) {
          expect(entry.value.dx, closeTo(dx, 1e-6));
          final dist = _curveDistanceAtDot(plot, entry.key, entry.value);
          if (dist == null) {
            gapDotViolations++;
          } else if (dist > maxDotError) {
            maxDotError = dist;
          }
        }

        // Gap checks:
        // Series A breaks between index 4 (x=160) and index 5 (x=200).
        if (dx > 160.5 && dx < 199.5) {
          checkedGapFrames++;
          if (rule.dots.containsKey(colorA)) gapDotViolations++;
        }
        // Series B has null at index 3 (gap strictly between x=80 and x=160) and breakBefore at index 5 (160..200).
        if ((dx > 80.5 && dx < 159.5) || (dx > 160.5 && dx < 199.5)) {
          checkedGapFrames++;
          if (rule.dots.containsKey(colorB)) gapDotViolations++;
        }
      }

      // 2. Fast back-and-forth across the full chart [1, 279] and interior columns [40, 240]
      //    at 20 px / 16 ms (1250 px/s).
      await mouse.moveTo(chart.topLeft + const Offset(40, 60));
      await tester.pumpAndSettle();
      const minColX = 40.0;
      const maxColX = 240.0;

      // 2a. Continuous fast reversals between interior columns [40, 240]: zero overshoot past reversal columns.
      final reversalPath = <double>[
        for (double px = 60; px <= 240; px += 20) px,
        for (double px = 220; px >= 40; px -= 20) px,
        for (double px = 60; px <= 240; px += 20) px,
        for (double px = 220; px >= 40; px -= 20) px,
      ];
      for (final px in reversalPath) {
        await mouse.moveTo(chart.topLeft + Offset(px, 60));
        await tester.pump(const Duration(milliseconds: 16));
        final plot = _plotCommands(tester);
        final rule = _extractRuleGeometry(tester);
        final dx = rule.ruleX!;
        if (dx > maxColX && dx - maxColX > maxReversalOvershoot) maxReversalOvershoot = dx - maxColX;
        if (dx < minColX && minColX - dx > maxReversalOvershoot) maxReversalOvershoot = minColX - dx;
        for (final entry in rule.dots.entries) {
          final dist = _curveDistanceAtDot(plot, entry.key, entry.value);
          if (dist == null) {
            gapDotViolations++;
          } else if (dist > maxDotError) {
            maxDotError = dist;
          }
        }
      }

      // 2b. Fast sweep to outer sample columns [1, 279] with settle pauses: never exceeds [0, 280],
      //     and interior dead-stop overshoot stays within ChartMotion.crosshair's natural 0.43% settle (< 1 px).
      final settlePath = <double>[
        for (double px = 60; px <= 240; px += 20) px,
        for (var i = 0; i < 25; i++) 240,
        for (double px = 220; px >= 40; px -= 20) px,
        for (var i = 0; i < 25; i++) 40,
      ];
      for (final px in settlePath) {
        await mouse.moveTo(chart.topLeft + Offset(px, 60));
        await tester.pump(const Duration(milliseconds: 16));
        final plot = _plotCommands(tester);
        final rule = _extractRuleGeometry(tester);
        final dx = rule.ruleX!;
        if (dx > maxColX && dx - maxColX > maxStopOvershoot) maxStopOvershoot = dx - maxColX;
        if (dx < minColX && minColX - dx > maxStopOvershoot) maxStopOvershoot = minColX - dx;
        for (final entry in rule.dots.entries) {
          final dist = _curveDistanceAtDot(plot, entry.key, entry.value);
          if (dist == null) {
            gapDotViolations++;
          } else if (dist > maxDotError) {
            maxDotError = dist;
          }
        }
      }

      final edgePath = <double>[
        for (double px = 60; px <= 279; px += 25) px,
        for (var i = 0; i < 20; i++) 279,
        for (double px = 260; px >= 1; px -= 25) px,
        for (var i = 0; i < 20; i++) 1,
      ];
      for (final px in edgePath) {
        await mouse.moveTo(chart.topLeft + Offset(px, 60));
        await tester.pump(const Duration(milliseconds: 16));
        final rule = _extractRuleGeometry(tester);
        final dx = rule.ruleX!;
        if (dx < 0 && -dx > maxOuterOvershoot) maxOuterOvershoot = -dx;
        if (dx > 280 && dx - 280 > maxOuterOvershoot) maxOuterOvershoot = dx - 280;
      }

      await mouse.removePointer();
      await tester.pumpAndSettle();

      final summary =
          '${curve.name}: maxDotError=$maxDotError, maxSteadyLag=$maxSteadyLag, '
          'maxReversalOvershoot=$maxReversalOvershoot, maxStopOvershoot=$maxStopOvershoot, '
          'maxOuterOvershoot=$maxOuterOvershoot, gapDotViolations=$gapDotViolations, '
          'checkedGapFrames=$checkedGapFrames';
      expect(checkedGapFrames, greaterThan(0), reason: summary);
      expect(maxDotError, lessThanOrEqualTo(0.5), reason: summary);
      expect(maxSteadyLag, lessThanOrEqualTo(steadyBound), reason: summary);
      expect(maxReversalOvershoot, 0.0, reason: summary);
      expect(maxStopOvershoot, lessThanOrEqualTo(1.0), reason: summary);
      expect(maxOuterOvershoot, 0.0, reason: summary);
      expect(gapDotViolations, 0, reason: summary);
    }
  });

  testWidgets('dots remain on curve during mid-flight data-update animation', (tester) async {
    await tester.pumpWidget(_scene(middle: 20));
    await tester.pumpAndSettle();

    final chart = tester.getRect(find.byType(GlazeLineChart));
    final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
    // Hover midway between x=1 (px 0) and x=2 (px 80) at px=40.
    await mouse.addPointer(location: chart.topLeft + const Offset(40, 80));
    await tester.pumpAndSettle();

    await tester.pumpWidget(_scene(middle: 40));
    var maxError = 0.0;
    for (var frame = 0; frame < 15; frame++) {
      await tester.pump(const Duration(milliseconds: 16));
      final plot = _plotCommands(tester);
      final rule = _extractRuleGeometry(tester);
      expect(rule.dots, isNotEmpty);
      for (final entry in rule.dots.entries) {
        final dist = _curveDistanceAtDot(plot, entry.key, entry.value);
        expect(dist, isNotNull);
        if (dist! > maxError) maxError = dist;
      }
    }
    expect(maxError, lessThanOrEqualTo(0.5));
    await mouse.removePointer();
    await tester.pumpAndSettle();
  });

  testWidgets('data updates never animate new keys from y=0 (append, replace x, fill gap, add series)', (tester) async {
    const colorA = Color(0xff112233);
    const colorB = Color(0xff445566);
    const height = 120.0;
    const width = 240.0;

    Widget buildLinear({
      required List<double> x,
      required List<LineSeries> series,
      ChartCurve curve = ChartCurve.linear,
    }) => MediaQuery(
      data: const MediaQueryData(),
      child: Directionality(
        textDirection: TextDirection.ltr,
        child: GlazeTheme(
          data: GlazeThemeData.light(),
          child: Center(
            child: SizedBox(
              width: width,
              child: GlazeLineChart(x: x, series: series, curve: curve, height: height),
            ),
          ),
        ),
      ),
    );

    Path strokePathFor(Color color) {
      final cmds = _plotCommands(tester);
      for (final cmd in cmds) {
        if (cmd.memberName == #drawPath) {
          final paint = cmd.positionalArguments[1] as Paint;
          if (paint.style == PaintingStyle.stroke && paint.color.toARGB32() == color.toARGB32()) {
            return cmd.positionalArguments[0] as Path;
          }
        }
      }
      fail('No stroke path found for $color');
    }

    double pathYAtX(Path path, double targetX) {
      double? bestY;
      var bestDx = double.infinity;
      for (final metric in path.computeMetrics()) {
        const steps = 400;
        for (var i = 0; i <= steps; i++) {
          final p = metric.getTangentForOffset(metric.length * i / steps)!.position;
          final d = (p.dx - targetX).abs();
          if (d < bestDx) {
            bestDx = d;
            bestY = p.dy;
          }
        }
      }
      expect(bestDx, lessThan(1.0));
      return bestY!;
    }

    // 1. Sliding window append: x=[0,1,2,3] -> [1,2,3,4], values [40,60,50,80] -> [60,50,80,70].
    // With max=80, height=120: value 80 is at y=0, value 0 is at y=120.
    // On t=0 right after appending x=4 (value 70), the rightmost point MUST start at the previous
    // rightmost y (0.0 for value 80), NOT at y=120 (value 0).
    await tester.pumpWidget(
      buildLinear(
        x: const [0, 1, 2, 3],
        series: const [
          (name: 'a', color: colorA, values: [40, 60, 50, 80]),
        ],
      ),
    );
    await tester.pumpAndSettle();
    final beforeEnd = strokePathFor(colorA).computeMetrics().single;
    final prevEndPos = beforeEnd.getTangentForOffset(beforeEnd.length)!.position;
    expect(prevEndPos.dx, closeTo(width, 0.01));
    expect(prevEndPos.dy, closeTo(0.0, 0.01));

    await tester.pumpWidget(
      buildLinear(
        x: const [1, 2, 3, 4],
        series: const [
          (name: 'a', color: colorA, values: [60, 50, 80, 70]),
        ],
      ),
    );
    final afterAppend = strokePathFor(colorA).computeMetrics().single;
    final appendedStartPos = afterAppend.getTangentForOffset(afterAppend.length)!.position;
    expect(appendedStartPos.dx, closeTo(width, 0.01));
    // Old buggy code started new keys at dy=1 (y=120.0); fixed code starts at previous rightmost y (0.0).
    expect(appendedStartPos.dy, closeTo(prevEndPos.dy, 0.01));
    await tester.pumpAndSettle();
    // Converges to value 70 -> y = 120 * (1 - 70/80) = 15.0.
    final settledAppend = strokePathFor(colorA).computeMetrics().single;
    expect(settledAppend.getTangentForOffset(settledAppend.length)!.position.dy, closeTo(15.0, 0.05));

    // 2. Replaced x / inserted interior points: x=[0, 2, 4] values [40, 80, 40] -> x=[0, 1, 2, 3, 4] values [40, 20, 80, 20, 40].
    // Previous linear curve at dx=0.25 (px=60) and dx=0.75 (px=180) has value 60 -> y = 120 * (1 - 60/80) = 30.0.
    await tester.pumpWidget(
      buildLinear(
        x: const [0, 2, 4],
        series: const [
          (name: 'a', color: colorA, values: [40, 80, 40]),
        ],
      ),
    );
    await tester.pumpAndSettle();
    final prevMidLeft = pathYAtX(strokePathFor(colorA), 60);
    expect(prevMidLeft, closeTo(30.0, 0.5));

    await tester.pumpWidget(
      buildLinear(
        x: const [0, 1, 2, 3, 4],
        series: const [
          (name: 'a', color: colorA, values: [40, 20, 80, 20, 40]),
        ],
      ),
    );
    // At t=0, newly inserted x=1 (px=60) and x=3 (px=180) start on previous curve (y=30), never y=120.
    expect(pathYAtX(strokePathFor(colorA), 60), closeTo(30.0, 0.5));
    expect(pathYAtX(strokePathFor(colorA), 180), closeTo(30.0, 0.5));
    await tester.pumpAndSettle();

    // 3. Filling a null gap: [40, null, 80] -> [40, 80, 80].
    // Previous endpoints are at value 40 (y=60) and 80 (y=0); linear neighbor interpolation at midpoint is y=30, never y=120.
    await tester.pumpWidget(
      buildLinear(
        x: const [0, 1, 2],
        series: const [
          (name: 'a', color: colorA, values: [40, null, 80]),
        ],
      ),
    );
    await tester.pumpAndSettle();
    await tester.pumpWidget(
      buildLinear(
        x: const [0, 1, 2],
        series: const [
          (name: 'a', color: colorA, values: [40, 80, 80]),
        ],
      ),
    );
    expect(pathYAtX(strokePathFor(colorA), 120), closeTo(30.0, 0.5));
    await tester.pumpAndSettle();

    // 4. Adding a brand-new series 'b' alongside settled series 'a' ([40, 80, 80]):
    // 'b' starts from the previous frame's curve ([60, 0, 0]), never from y=120 (y=0).
    await tester.pumpWidget(
      buildLinear(
        x: const [0, 1, 2],
        series: const [
          (name: 'a', color: colorA, values: [40, 80, 80]),
          (name: 'b', color: colorB, values: [60, 60, 60]),
        ],
      ),
    );
    final bPathAtStart = strokePathFor(colorB);
    expect(pathYAtX(bPathAtStart, 0), closeTo(60.0, 0.5));
    expect(pathYAtX(bPathAtStart, 120), closeTo(0.0, 0.5));
    expect(pathYAtX(bPathAtStart, 240), closeTo(0.0, 0.5));
    await tester.pumpAndSettle();
    final bPathSettled = strokePathFor(colorB);
    expect(pathYAtX(bPathSettled, 120), closeTo(30.0, 0.5));
  });
}
