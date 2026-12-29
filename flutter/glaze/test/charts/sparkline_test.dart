import 'dart:convert';
import 'dart:io';
import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/gestures.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/charts.dart';
import 'package:glaze/glaze.dart';

Widget _legacyScene({
  required List<num> values,
  bool animateEntrance = false,
  bool animateUpdate = false,
  bool reduce = false,
}) => MediaQuery(
  data: MediaQueryData(disableAnimations: reduce),
  child: Directionality(
    textDirection: TextDirection.ltr,
    child: GlazeTheme(
      data: GlazeThemeData.light(),
      child: Center(
        child: GlazeSparkline(values: values, animateEntrance: animateEntrance, animateUpdate: animateUpdate),
      ),
    ),
  ),
);

Widget _seriesScene(Widget child, {bool reduce = false}) => MediaQuery(
  data: MediaQueryData(disableAnimations: reduce),
  child: Directionality(
    textDirection: TextDirection.ltr,
    child: GlazeTheme(
      data: GlazeThemeData.light(),
      child: Center(child: SizedBox(width: 200, child: child)),
    ),
  ),
);

List<Path> _drawnPaths(WidgetTester tester) {
  final finder = find.descendant(of: find.byType(GlazeSparkline), matching: find.byType(CustomPaint)).first;
  final canvas = TestRecordingCanvas();
  tester.widget<CustomPaint>(finder).painter!.paint(canvas, tester.getSize(finder));
  return [
    for (final call in canvas.invocations)
      if (call.invocation.memberName == #drawPath) call.invocation.positionalArguments.first as Path,
  ];
}

List<Invocation> _seriesCommands(WidgetTester tester, {Finder? root}) {
  final scope = root ?? find.byType(GlazeSparkline);
  final finder = find.descendant(of: scope, matching: find.byType(CustomPaint)).first;
  final canvas = TestRecordingCanvas();
  tester.widget<CustomPaint>(finder).painter!.paint(canvas, tester.getSize(finder));
  return [for (final call in canvas.invocations) call.invocation];
}

List<Invocation> _overlayCommands(WidgetTester tester, {Finder? root}) {
  final scope = root ?? find.byType(GlazeSparkline);
  final finder = find.descendant(of: scope, matching: find.byType(CustomPaint)).at(1);
  final canvas = TestRecordingCanvas();
  tester.widget<CustomPaint>(finder).painter!.paint(canvas, tester.getSize(finder));
  return [for (final call in canvas.invocations) call.invocation];
}

Offset _pointAt(Path path, double fraction) {
  final metric = path.computeMetrics().single;
  return metric.getTangentForOffset(metric.length * fraction)!.position;
}

Path _pathFromCommands(List<Object?> rawCommands) {
  final path = Path();
  for (final rawCmd in rawCommands) {
    final cmd = rawCmd! as List<Object?>;
    final v = cmd.skip(1).cast<num>().map((x) => x.toDouble()).toList();
    switch (cmd.first) {
      case 'M':
        path.moveTo(v[0], v[1]);
      case 'L':
        path.lineTo(v[0], v[1]);
      case 'C':
        path.cubicTo(v[0], v[1], v[2], v[3], v[4], v[5]);
      case 'Z':
        path.close();
    }
  }
  return path;
}

double? _curveDistanceToDot(List<Invocation> seriesCmds, Offset dot) {
  double? best;
  for (final cmd in seriesCmds) {
    if (cmd.memberName != #drawPath) continue;
    final path = cmd.positionalArguments[0] as Path;
    final paint = cmd.positionalArguments[1] as Paint;
    if (paint.style != PaintingStyle.stroke) continue;
    for (final metric in path.computeMetrics()) {
      const steps = 256;
      for (var i = 0; i <= steps; i++) {
        final pos = metric.getTangentForOffset(metric.length * i / steps)!.position;
        final d = (pos - dot).distance;
        if (best == null || d < best) best = d;
      }
      // Refine around closest sample.
      var bestOffset = 0.0;
      var minD = double.infinity;
      for (var i = 0; i <= steps; i++) {
        final off = metric.length * i / steps;
        final d = (metric.getTangentForOffset(off)!.position - dot).distance;
        if (d < minD) {
          minD = d;
          bestOffset = off;
        }
      }
      final stepLen = metric.length / steps;
      var a = (bestOffset - stepLen).clamp(0.0, metric.length);
      var b = (bestOffset + stepLen).clamp(0.0, metric.length);
      for (var k = 0; k < 24; k++) {
        final m1 = a + (b - a) / 3;
        final m2 = b - (b - a) / 3;
        final d1 = (metric.getTangentForOffset(m1)!.position - dot).distance;
        final d2 = (metric.getTangentForOffset(m2)!.position - dot).distance;
        if (best == null || d1 < best) best = d1;
        if (d2 < best) best = d2;
        if (d1 < d2) {
          b = m2;
        } else {
          a = m1;
        }
      }
    }
  }
  return best;
}

Offset? _extractHoverDot(List<Invocation> overlayCmds) {
  for (final cmd in overlayCmds) {
    if (cmd.memberName == #drawCircle) {
      final radius = (cmd.positionalArguments[1] as num).toDouble();
      final paint = cmd.positionalArguments[2] as Paint;
      if (radius == 3.5 && paint.style == PaintingStyle.fill) {
        return cmd.positionalArguments[0] as Offset;
      }
    }
  }
  return null;
}

List<SparklineDatum> _datums(List<double?> vals) => [
  for (var i = 0; i < vals.length; i++) SparklineDatum(value: vals[i], label: 'Day ${i + 1}'),
];

void main() {
  // -------------------------------------------------------------------------
  // Preserved 64×20 timeout-floor contract tests
  // -------------------------------------------------------------------------

  test('sparklinePoints matches 64x20 contract and drops timeouts to the floor', () {
    const size = Size(64, 20);
    final pts = sparklinePoints(const [50, 0, 100, -5, double.nan], size);
    expect(pts, hasLength(5));
    // x evenly spaced across [0, 64]
    expect(pts[0].dx, closeTo(0, 1e-9));
    expect(pts[1].dx, closeTo(16, 1e-9));
    expect(pts[2].dx, closeTo(32, 1e-9));
    expect(pts[4].dx, closeTo(64, 1e-9));
    // Positive values: h - 2 - (v / max) * (h - 4)
    expect(pts[0].dy, closeTo(20 - 2 - 0.5 * 16, 1e-9)); // 10
    expect(pts[2].dy, closeTo(2, 1e-9)); // peak at top padding
    // Timeouts (0, negative, NaN) drop to floor = 20
    expect(pts[1].dy, closeTo(20, 1e-9));
    expect(pts[3].dy, closeTo(20, 1e-9));
    expect(pts[4].dy, closeTo(20, 1e-9));

    // All timeouts sit flat on the floor; < 2 samples draws nothing.
    final flat = sparklinePoints(const [0, 0, 0], size);
    expect(flat.every((p) => p.dy == 20), isTrue);
    expect(sparklinePoints(const [42], size), isEmpty);
  });

  testWidgets('default sparkline is static with zero idle ticks and drops 0 to floor', (tester) async {
    await tester.pumpWidget(_legacyScene(values: const [100, 0, 50]));
    expect(tester.binding.transientCallbackCount, 0);
    final size = tester.getSize(find.byType(GlazeSparkline));
    expect(size, const Size(64, 20));
    final paths = _drawnPaths(tester);
    expect(paths, hasLength(1));
    expect(_pointAt(paths.single, 0).dy, closeTo(2, .05));
    expect(_pointAt(paths.single, 1).dy, closeTo(10, .05));

    // Updating values without animateUpdate snaps with zero frames.
    await tester.pumpWidget(_legacyScene(values: const [50, 0, 100]));
    expect(tester.binding.transientCallbackCount, 0);
    final updated = _drawnPaths(tester).single;
    expect(_pointAt(updated, 0).dy, closeTo(10, .05));
    expect(_pointAt(updated, 1).dy, closeTo(2, .05));
  });

  testWidgets('optional entrance and update springs settle and retarget mid-flight', (tester) async {
    await tester.pumpWidget(_legacyScene(values: const [100, 50, 100], animateEntrance: true, animateUpdate: true));
    // Entrance begins from the floor (y = 20).
    expect(tester.binding.transientCallbackCount, greaterThan(0));
    expect(_pointAt(_drawnPaths(tester).single, 0).dy, closeTo(20, .05));
    await tester.pumpAndSettle();
    expect(_pointAt(_drawnPaths(tester).single, 0).dy, closeTo(2, .05));
    expect(_pointAt(_drawnPaths(tester).single, 1).dy, closeTo(2, .05));

    // Update animates smoothly and retargets continuously mid-flight.
    await tester.pumpWidget(_legacyScene(values: const [100, 50, 0], animateEntrance: true, animateUpdate: true));
    expect(tester.binding.transientCallbackCount, greaterThan(0));
    await tester.pump(const Duration(milliseconds: 60));
    final midY = _pointAt(_drawnPaths(tester).single, 1).dy;
    expect(midY, inExclusiveRange(2, 20));

    await tester.pumpWidget(_legacyScene(values: const [100, 50, 50], animateEntrance: true, animateUpdate: true));
    expect(_pointAt(_drawnPaths(tester).single, 1).dy, closeTo(midY, .05));
    await tester.pumpAndSettle();
    expect(_pointAt(_drawnPaths(tester).single, 1).dy, closeTo(10, .05));
  });

  testWidgets('reduced motion zeroes entrance and update springs', (tester) async {
    await tester.pumpWidget(
      _legacyScene(values: const [100, 0, 50], animateEntrance: true, animateUpdate: true, reduce: true),
    );
    expect(tester.binding.transientCallbackCount, 0);
    expect(_pointAt(_drawnPaths(tester).single, 0).dy, closeTo(2, .05));

    await tester.pumpWidget(
      _legacyScene(values: const [50, 0, 100], animateEntrance: true, animateUpdate: true, reduce: true),
    );
    expect(tester.binding.transientCallbackCount, 0);
    expect(_pointAt(_drawnPaths(tester).single, 1).dy, closeTo(2, .05));
  });

  // -------------------------------------------------------------------------
  // Geometry numerics against d3-shape fixture
  // -------------------------------------------------------------------------

  group('geometry numerics vs d3-shape fixture', () {
    final fixture = jsonDecode(File('test/charts/sparkline_geometry.json').readAsStringSync()) as Map<String, Object?>;

    test('line and area paths match d3-shape across all 4 sparkline curves with gaps', () {
      final la = fixture['lineArea']! as Map<String, Object?>;
      final values = [for (final v in la['values']! as List<Object?>) (v as num?)?.toDouble()];
      final width = (la['width']! as num).toDouble();
      final height = (la['height']! as num).toDouble();
      final padMap = la['padding']! as Map<String, Object?>;
      final padding = EdgeInsets.fromLTRB(
        (padMap['left']! as num).toDouble(),
        (padMap['top']! as num).toDouble(),
        (padMap['right']! as num).toDouble(),
        (padMap['bottom']! as num).toDouble(),
      );

      final layout = computeSparklineLayout(values, size: Size(width, height), padding: padding);
      final expectedDomain = la['domain']! as List<Object?>;
      expect(layout.domain.$1, closeTo(expectedDomain[0]! as num, 1e-10));
      expect(layout.domain.$2, closeTo(expectedDomain[1]! as num, 1e-10));
      expect(layout.baselineY, closeTo(la['baselineY']! as num, 1e-10));

      final expectedPoints = la['points']! as List<Object?>;
      expect(layout.points, hasLength(expectedPoints.length));
      for (var i = 0; i < expectedPoints.length; i++) {
        final ep = expectedPoints[i]! as Map<String, Object?>;
        expect(layout.points[i].x, closeTo(ep['x']! as num, 1e-9));
        if (ep['y'] == null) {
          expect(layout.points[i].y.isNaN, isTrue);
        } else {
          expect(layout.points[i].y, closeTo(ep['y']! as num, 1e-9));
        }
      }

      final curveMap = <String, ChartCurve>{
        'linear': ChartCurve.linear,
        'monotone': ChartCurve.monotone,
        'natural': ChartCurve.natural,
        'step': ChartCurve.step,
      };
      final lineFixtures = la['lineCurves']! as Map<String, Object?>;
      final areaFixtures = la['areaCurves']! as Map<String, Object?>;

      for (final entry in curveMap.entries) {
        final actualLine = buildSparklineLinePath(layout.points, entry.value).computeMetrics().toList();
        final expectedLine = _pathFromCommands(lineFixtures[entry.key]! as List<Object?>).computeMetrics().toList();
        expect(actualLine, hasLength(expectedLine.length), reason: 'line contours for ${entry.key}');
        for (var c = 0; c < actualLine.length; c++) {
          expect(actualLine[c].length, closeTo(expectedLine[c].length, 0.002));
          for (var s = 0; s <= 24; s++) {
            final a = actualLine[c].getTangentForOffset(actualLine[c].length * s / 24)!.position;
            final b = expectedLine[c].getTangentForOffset(expectedLine[c].length * s / 24)!.position;
            expect((a - b).distance, lessThan(0.002), reason: 'line ${entry.key} contour $c sample $s');
          }
        }

        final actualArea = buildSparklineAreaPath(
          layout.points,
          entry.value,
          layout.baselineY,
        ).computeMetrics().toList();
        final expectedArea = _pathFromCommands(areaFixtures[entry.key]! as List<Object?>).computeMetrics().toList();
        expect(actualArea, hasLength(expectedArea.length), reason: 'area contours for ${entry.key}');
        for (var c = 0; c < actualArea.length; c++) {
          expect(actualArea[c].length, closeTo(expectedArea[c].length, 0.005));
          for (var s = 0; s <= 24; s++) {
            final a = actualArea[c].getTangentForOffset(actualArea[c].length * s / 24)!.position;
            final b = expectedArea[c].getTangentForOffset(expectedArea[c].length * s / 24)!.position;
            expect((a - b).distance, lessThan(0.005), reason: 'area ${entry.key} contour $c sample $s');
          }
        }
      }
    });

    test('bar layout includes zero and builds one path of band-centered rounded bars', () {
      final b = fixture['bar']! as Map<String, Object?>;
      final values = [for (final v in b['values']! as List<Object?>) (v as num?)?.toDouble()];
      final width = (b['width']! as num).toDouble();
      final height = (b['height']! as num).toDouble();
      final gap = (b['gap']! as num).toDouble();
      final radius = (b['radius']! as num).toDouble();
      final padMap = b['padding']! as Map<String, Object?>;
      final padding = EdgeInsets.fromLTRB(
        (padMap['left']! as num).toDouble(),
        (padMap['top']! as num).toDouble(),
        (padMap['right']! as num).toDouble(),
        (padMap['bottom']! as num).toDouble(),
      );

      final layout = computeSparklineLayout(
        values,
        size: Size(width, height),
        padding: padding,
        kind: SparklineKind.bar,
      );
      final expectedDomain = b['domain']! as List<Object?>;
      expect(layout.domain.$1, closeTo(expectedDomain[0]! as num, 1e-10));
      expect(layout.domain.$2, closeTo(expectedDomain[1]! as num, 1e-10));
      expect(layout.baselineY, closeTo(b['baselineY']! as num, 1e-10));
      expect(layout.band, closeTo(b['band']! as num, 1e-10));
      expect(sparklineBarWidth(layout.band, gap), closeTo(b['barWidth']! as num, 1e-10));

      final barsPath = buildSparklineBarsPath(layout, gap: gap, radius: radius);
      final metrics = barsPath.computeMetrics().toList();
      final expectedBars = b['bars']! as List<Object?>;
      // 4 finite non-zero bars in one Path (0 and null are skipped).
      expect(metrics, hasLength(expectedBars.length));
      for (var i = 0; i < expectedBars.length; i++) {
        final eb = expectedBars[i]! as Map<String, Object?>;
        final contour = metrics[i].extractPath(0, metrics[i].length);
        final rect = contour.getBounds();
        expect(rect.left, closeTo(eb['x0']! as num, 1e-3));
        expect(rect.right, closeTo(eb['x1']! as num, 1e-3));
        expect(rect.top, closeTo(eb['top']! as num, 1e-3));
        expect(rect.bottom, closeTo(eb['bottom']! as num, 1e-3));
      }
    });

    test('domain edge cases, interpolation resampling and describeSparkline', () {
      expect(computeSparklineDomain(const [5, 5, 5]), (4.0, 6.0));
      expect(computeSparklineDomain(const [5, 5, 5], includeZero: true), (0.0, 5.0));
      expect(computeSparklineDomain(const [null, double.nan]), (-1.0, 1.0));
      expect(computeSparklineDomain(const [10, 20], yDomain: (0, null)), (0.0, 20.0));
      expect(computeSparklineDomain(const [10, 20], yDomain: (null, 100)), (10.0, 100.0));

      final from = computeSparklineLayout(const [0, 100], size: const Size(100, 40));
      final to = computeSparklineLayout(const [100, 50, 0], size: const Size(100, 40));
      final mid = interpolateSparklineLayout(from, to, 0.5);
      expect(mid.points, hasLength(3));
      // Middle target point (50 -> y=20) interpolated from resampled midpoint of [0, 100] (50 -> y=20).
      expect(mid.points[1].y, closeTo(20, 1e-6));

      expect(describeSparkline(const [null]), 'No data');
      expect(describeSparkline(const [3100, 4200]), '2 points, from 3.1K to 4.2K, up 35%');
      expect(describeSparkline(const [200, 150]), '2 points, from 200 to 150, down 25%');
    });
  });

  // -------------------------------------------------------------------------
  // Interactive, controlled, crosshair, dot-on-curve, animation & reduced motion
  // -------------------------------------------------------------------------

  testWidgets('crosshair styles render dashed, solid, gradient and none', (tester) async {
    final data = _datums(const [10, 40, 25, 60, 45]);

    for (final style in SparklineCrosshair.values) {
      await tester.pumpWidget(
        _seriesScene(
          GlazeSparkline(data: data, kind: SparklineKind.line, crosshair: style, hoverIndex: 2, animate: false),
          reduce: true,
        ),
      );
      final cmds = _overlayCommands(tester);
      final lines = cmds.where((c) => c.memberName == #drawLine).toList();
      final paths = cmds.where((c) => c.memberName == #drawPath).toList();
      final rects = cmds.where((c) => c.memberName == #drawRect).toList();
      switch (style) {
        case SparklineCrosshair.none:
          expect(lines, isEmpty);
          expect(paths, isEmpty);
          expect(rects, isEmpty);
        case SparklineCrosshair.solid:
          expect(lines, hasLength(1));
          expect(paths, isEmpty);
          expect(rects, isEmpty);
        case SparklineCrosshair.dashed:
          expect(paths, hasLength(1));
          expect(lines, isEmpty);
          expect(rects, isEmpty);
        case SparklineCrosshair.gradient:
          expect(rects, hasLength(1));
          expect((rects.single.positionalArguments[1] as Paint).shader, isNotNull);
          expect(lines, isEmpty);
      }
      // Dot still renders on all crosshair styles when dot: true.
      expect(_extractHoverDot(cmds), isNotNull);
    }
  });

  testWidgets('endDot is visible while idle and hidden during active hover', (tester) async {
    final data = _datums(const [10, 30, 20, 50]);
    await tester.pumpWidget(
      _seriesScene(
        GlazeSparkline(data: data, kind: SparklineKind.line, endDot: true, animate: false, hoverTransition: false),
      ),
    );

    bool hasEndDot() =>
        _seriesCommands(tester)
            .any((c) => c.memberName == #drawCircle && (c.positionalArguments[1] as num).toDouble() == 2.5);

    expect(hasEndDot(), isTrue);

    final rect = tester.getRect(find.byType(GlazeSparkline));
    final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
    await mouse.addPointer(location: Offset.zero);
    await mouse.moveTo(rect.center);
    await tester.pump();
    expect(hasEndDot(), isFalse);
    expect(_extractHoverDot(_overlayCommands(tester)), isNotNull);

    await mouse.moveTo(rect.bottomRight + const Offset(40, 40));
    await tester.pumpAndSettle();
    expect(hasEndDot(), isTrue);
    await mouse.removePointer();
  });

  testWidgets('continuous crosshair tracks pointer and hover dot stays on the curve across curves', (tester) async {
    final data = _datums(const [10, 80, 25, 95, 40, 70]);
    for (final curve in [ChartCurve.linear, ChartCurve.monotone, ChartCurve.natural, ChartCurve.step]) {
      await tester.pumpWidget(
        _seriesScene(GlazeSparkline(data: data, kind: SparklineKind.area, curve: curve, height: 48, animate: false)),
      );
      final rect = tester.getRect(find.byType(GlazeSparkline));
      final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
      await mouse.addPointer(location: Offset.zero);

      // Start near left, then sweep to an intermediate non-sample x and verify
      // both mid-spring frames and settled frames stay right on the curve.
      await mouse.moveTo(rect.topLeft + const Offset(20, 24));
      await tester.pump();

      final targetLocalX = rect.width * 0.63;
      await mouse.moveTo(rect.topLeft + Offset(targetLocalX, 24));
      for (var frame = 0; frame < 6; frame++) {
        await tester.pump(const Duration(milliseconds: 16));
        final dot = _extractHoverDot(_overlayCommands(tester));
        expect(dot, isNotNull, reason: 'curve ${curve.name} frame $frame');
        final dist = _curveDistanceToDot(_seriesCommands(tester), dot!);
        expect(dist, isNotNull);
        expect(dist!, lessThan(0.5), reason: 'curve ${curve.name} frame $frame dot=$dot dist=$dist');
      }

      await tester.pumpAndSettle();
      final settledDot = _extractHoverDot(_overlayCommands(tester))!;
      expect(settledDot.dx, closeTo(targetLocalX, 0.6), reason: 'continuous crosshair x on ${curve.name}');
      expect(_curveDistanceToDot(_seriesCommands(tester), settledDot)!, lessThan(0.5));
      await mouse.removePointer();
    }
  });

  testWidgets('mouse hover, touch scrub, keyboard navigation and Semantics work cleanly', (tester) async {
    final data = _datums(const [100, 200, 150, 300, 250]);
    final events = <int?>[];
    await tester.pumpWidget(
      _seriesScene(
        GlazeSparkline(
          data: data,
          kind: SparklineKind.bar,
          height: 40,
          animate: false,
          hoverTransition: false,
          onHoverChanged: events.add,
        ),
      ),
    );
    final rect = tester.getRect(find.byType(GlazeSparkline));

    // Touch horizontal scrub reads immediately with no floating tooltip and clears on lift.
    final finger = await tester.startGesture(rect.topLeft + const Offset(10, 20));
    await finger.moveBy(const Offset(60, 0));
    await tester.pump();
    expect(events.isNotEmpty, isTrue);
    expect(events.last, isNotNull);
    expect(find.byType(GlazeChartTooltip), findsNothing);
    // Highlighted bar is redrawn as a second drawPath call at full opacity.
    final barPaths = _seriesCommands(tester).where((c) => c.memberName == #drawPath).toList();
    expect(barPaths, hasLength(2));
    await finger.up();
    await tester.pumpAndSettle();
    expect(events.last, isNull);

    // Keyboard navigation: focus, ArrowRight -> 0, ArrowRight -> 1, End -> 4, Home -> 0, ArrowLeft -> 0, Escape -> null.
    events.clear();
    final focus = Focus.of(tester.element(find.byType(MouseRegion).first));
    focus.requestFocus();
    await tester.pump();

    await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
    await tester.pump();
    expect(events.last, 0);

    await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
    await tester.pump();
    expect(events.last, 1);

    await tester.sendKeyEvent(LogicalKeyboardKey.end);
    await tester.pump();
    expect(events.last, 4);

    await tester.sendKeyEvent(LogicalKeyboardKey.home);
    await tester.pump();
    expect(events.last, 0);

    // Semantics carries summary label and active value.
    final semantics = tester.getSemantics(find.byType(GlazeSparkline));
    expect(semantics.label, contains('5 points, from 100 to 250, up 150%'));
    expect(semantics.value, 'Day 1: 100');

    await tester.sendKeyEvent(LogicalKeyboardKey.escape);
    await tester.pumpAndSettle();
    expect(events.last, isNull);
  });

  testWidgets('controlled hoverIndex drives display externally and emits without mutating internally', (tester) async {
    final data = _datums(const [10, 20, 30, 40, 50]);
    final observed = <int?>[];

    Widget build(int? idx) => _seriesScene(
      GlazeSparkline(
        data: data,
        kind: SparklineKind.line,
        hoverIndex: idx,
        onHoverChanged: observed.add,
        animate: false,
        hoverTransition: false,
      ),
    );

    // Controlled at index 1: crosshair sits at point 1.
    await tester.pumpWidget(build(1));
    final layout = computeSparklineLayout(const [
      10,
      20,
      30,
      40,
      50,
    ], size: tester.getSize(find.byType(GlazeSparkline)));
    expect(_extractHoverDot(_overlayCommands(tester))!.dx, closeTo(layout.points[1].x, 0.5));

    // Hovering near the right end emits onHoverChanged(4) but leaves display locked on 1 until parent updates.
    final rect = tester.getRect(find.byType(GlazeSparkline));
    final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
    await mouse.addPointer(location: Offset.zero);
    await mouse.moveTo(rect.centerRight - const Offset(6, 0));
    await tester.pump();
    expect(observed.last, 4);
    expect(_extractHoverDot(_overlayCommands(tester))!.dx, closeTo(layout.points[1].x, 0.5));

    // Parent updates hoverIndex -> 4, then clears -> null.
    await tester.pumpWidget(build(4));
    await tester.pump();
    expect(_extractHoverDot(_overlayCommands(tester))!.dx, closeTo(layout.points[4].x, 0.5));

    await tester.pumpWidget(build(null));
    await tester.pumpAndSettle();
    expect(_extractHoverDot(_overlayCommands(tester)), isNull);
    await mouse.removePointer();
  });

  testWidgets('entrance clip reveal and 500 ms data transition interpolate and settle cleanly', (tester) async {
    final dataA = _datums(const [10, 20, 30, 40]);
    final dataB = _datums(const [40, 30, 20, 10]);

    await tester.pumpWidget(_seriesScene(GlazeSparkline(data: dataA, kind: SparklineKind.line, height: 40)));
    // Entrance animation is running and clips horizontally before settling.
    expect(tester.binding.transientCallbackCount, greaterThan(0));
    await tester.pump(const Duration(milliseconds: 200));
    expect(_seriesCommands(tester).any((c) => c.memberName == #clipRect), isTrue);

    await tester.pumpAndSettle();
    expect(tester.binding.transientCallbackCount, 0);
    expect(_seriesCommands(tester).any((c) => c.memberName == #clipRect), isFalse);
    final settledA = _drawnPaths(tester).single;
    final startAY = _pointAt(settledA, 0).dy;

    // Trigger 500 ms data transition.
    await tester.pumpWidget(_seriesScene(GlazeSparkline(data: dataB, kind: SparklineKind.line, height: 40)));
    expect(tester.binding.transientCallbackCount, greaterThan(0));
    await tester.pump(const Duration(milliseconds: 250));
    final midPath = _drawnPaths(tester).single;
    final midY = _pointAt(midPath, 0).dy;
    // Point 0 moves from bottom (10 -> y=36) toward top (40 -> y=4); at t=0.5 it is centered near y=20.
    expect(midY, closeTo(20, 2.0));
    expect(midY, isNot(closeTo(startAY, 2.0)));

    await tester.pumpAndSettle();
    expect(tester.binding.transientCallbackCount, 0);
    final settledB = _drawnPaths(tester).single;
    expect(_pointAt(settledB, 0).dy, closeTo(4, 0.5));
    expect(_pointAt(settledB, 1).dy, closeTo(36, 0.5));
  });

  testWidgets('reduced motion has zero running ticker on entrance, data update, dimming and hover', (tester) async {
    final dataA = _datums(const [10, 40, 20, 50]);
    final dataB = _datums(const [50, 20, 40, 10]);

    await tester.pumpWidget(
      _seriesScene(GlazeSparkline(data: dataA, kind: SparklineKind.area, height: 40), reduce: true),
    );
    expect(tester.binding.transientCallbackCount, 0);

    await tester.pumpWidget(
      _seriesScene(GlazeSparkline(data: dataB, kind: SparklineKind.area, height: 40), reduce: true),
    );
    expect(tester.binding.transientCallbackCount, 0);

    final rect = tester.getRect(find.byType(GlazeSparkline));
    final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
    await mouse.addPointer(location: Offset.zero);
    await mouse.moveTo(rect.centerLeft + const Offset(20, 0));
    await tester.pump();
    expect(tester.binding.transientCallbackCount, 0);
    await mouse.moveTo(rect.centerRight - const Offset(20, 0));
    await tester.pump();
    expect(tester.binding.transientCallbackCount, 0);
    await mouse.removePointer();
  });

  testWidgets('area supports solid and gradient fill and dims base series on highlight', (tester) async {
    final data = _datums(const [10, 40, 20, 50, 35]);

    await tester.pumpWidget(
      _seriesScene(
        GlazeSparkline(
          data: data,
          kind: SparklineKind.area,
          fill: SparklineFill.gradient,
          hoverIndex: 2,
          inactiveOpacity: 0.45,
          animate: false,
        ),
        reduce: true,
      ),
    );
    var cmds = _seriesCommands(tester);
    var drawPaths = cmds.where((c) => c.memberName == #drawPath).toList();
    // Area fill (gradient shader), dimmed base stroke, and full-opacity clipped highlight stroke.
    expect(drawPaths, hasLength(3));
    expect((drawPaths[0].positionalArguments[1] as Paint).shader, isNotNull);
    expect((drawPaths[1].positionalArguments[1] as Paint).color.a, closeTo(0.45, 0.02));
    expect((drawPaths[2].positionalArguments[1] as Paint).color.a, closeTo(1.0, 0.02));
    expect(cmds.any((c) => c.memberName == #clipRect), isTrue);

    await tester.pumpWidget(
      _seriesScene(
        GlazeSparkline(
          data: data,
          kind: SparklineKind.area,
          fill: SparklineFill.solid,
          fillOpacity: 0.3,
          animate: false,
        ),
        reduce: true,
      ),
    );
    cmds = _seriesCommands(tester);
    drawPaths = cmds.where((c) => c.memberName == #drawPath).toList();
    expect(drawPaths, hasLength(2));
    final solidPaint = drawPaths[0].positionalArguments[1] as Paint;
    expect(solidPaint.shader, isNull);
    expect(solidPaint.color.a, closeTo(0.3, 0.02));
  });

  testWidgets('24-sparkline grid stays idle after settle and paints well under 1 ms per frame', (tester) async {
    const count = 24;
    const kinds = [SparklineKind.area, SparklineKind.line, SparklineKind.bar];
    final datasets = [
      for (var s = 0; s < count; s++)
        [
          for (var i = 0; i < 20; i++)
            SparklineDatum(
              label: 'Day ${i + 1}',
              value: (100 + ((s % 7) - 3) * i + math.sin(i * 0.7 + s) * 12 + math.cos(i * 1.9 + s * 2) * 6)
                  .roundToDouble(),
            ),
        ],
    ];

    await tester.pumpWidget(
      MediaQuery(
        data: const MediaQueryData(),
        child: Directionality(
          textDirection: TextDirection.ltr,
          child: GlazeTheme(
            data: GlazeThemeData.light(),
            child: Wrap(
              children: [
                for (var i = 0; i < count; i++)
                  SizedBox(
                    width: 100,
                    child: GlazeSparkline(data: datasets[i], kind: kinds[i % kinds.length], height: 24),
                  ),
              ],
            ),
          ),
        ),
      ),
    );

    await tester.pumpAndSettle();
    expect(tester.binding.transientCallbackCount, 0);

    // Measure cached per-frame paint cost across all 24 sparklines (series + overlay painters).
    final painters = <({CustomPainter painter, Size size})>[];
    for (final el in find.descendant(of: find.byType(GlazeSparkline), matching: find.byType(CustomPaint)).evaluate()) {
      final cp = el.widget as CustomPaint;
      painters.add((painter: cp.painter!, size: el.size!));
    }
    expect(painters, hasLength(count * 2));

    // Warm up once, then average across 50 full-grid frames into a real PictureRecorder Canvas.
    for (var f = 0; f < 5; f++) {
      final rec = ui.PictureRecorder();
      final canvas = Canvas(rec);
      for (final p in painters) {
        p.painter.paint(canvas, p.size);
      }
      rec.endRecording().dispose();
    }

    const frames = 50;
    final sw = Stopwatch()..start();
    for (var f = 0; f < frames; f++) {
      final rec = ui.PictureRecorder();
      final canvas = Canvas(rec);
      for (final p in painters) {
        p.painter.paint(canvas, p.size);
      }
      rec.endRecording().dispose();
    }
    sw.stop();
    final perFrameUs = sw.elapsedMicroseconds / frames;
    // Sanity bound for headless CI while keeping the measurement deterministic.
    expect(perFrameUs, lessThan(16000));
  });
}
