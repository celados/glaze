import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/gestures.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/charts.dart';
import 'package:glaze/glaze.dart';

final _t0 = DateTime.utc(2026, 12, 1, 12, 0, 0);
DateTime _atMs(int ms) => _t0.add(Duration(milliseconds: ms));

Widget _wrapLive({
  required List<LiveLineSeries> series,
  Duration windowDuration = const Duration(seconds: 10),
  Duration delay = Duration.zero,
  double lerpSpeed = ChartMotion.liveLerpSpeed,
  bool exaggerate = false,
  bool area = true,
  ChartCurve curve = ChartCurve.monotone,
  double height = 130,
  double width = 300,
  bool paused = false,
  bool showHeadDot = true,
  bool reduce = false,
  ChartRelease release = ChartRelease.clear,
  bool holdToScrub = false,
  ChartPinController? pinController,
  ValueChanged<LiveLineChartDatum?>? onActiveChanged,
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
                width: width,
                child: GlazeLiveLineChart(
                  series: series,
                  windowDuration: windowDuration,
                  delay: delay,
                  lerpSpeed: lerpSpeed,
                  exaggerate: exaggerate,
                  area: area,
                  curve: curve,
                  height: height,
                  paused: paused,
                  showHeadDot: showHeadDot,
                  release: release,
                  holdToScrub: holdToScrub,
                  pinController: pinController,
                  onActiveChanged: onActiveChanged,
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
  final finder = find.descendant(of: find.byType(GlazeLiveLineChart), matching: find.byType(CustomPaint)).first;
  final canvas = TestRecordingCanvas();
  tester.widget<CustomPaint>(finder).painter!.paint(canvas, tester.getSize(finder));
  return [for (final call in canvas.invocations) call.invocation];
}

List<Invocation> _ruleCommands(WidgetTester tester) {
  final finder = find.descendant(of: find.byType(GlazeLiveLineChart), matching: find.byType(CustomPaint)).at(1);
  final canvas = TestRecordingCanvas();
  tester.widget<CustomPaint>(finder).painter!.paint(canvas, tester.getSize(finder));
  return [for (final call in canvas.invocations) call.invocation];
}

Path _strokePathFor(WidgetTester tester, Color color) {
  for (final cmd in _plotCommands(tester)) {
    if (cmd.memberName == #drawPath) {
      final paint = cmd.positionalArguments[1] as Paint;
      if (paint.style == PaintingStyle.stroke && paint.color.toARGB32() == color.toARGB32()) {
        return cmd.positionalArguments[0] as Path;
      }
    }
  }
  fail('No stroke path found for $color');
}

/// Finds the exact vertex with minimum `dy` (highest value peak) along [path]
/// using coarse scan + local ternary refinement.
Offset _peakPointOf(Path path) {
  var best = const Offset(0, double.infinity);
  for (final metric in path.computeMetrics()) {
    const steps = 400;
    var bestIdx = 0;
    for (var i = 0; i <= steps; i++) {
      final p = metric.getTangentForOffset(metric.length * i / steps)!.position;
      if (p.dy < best.dy) {
        best = p;
        bestIdx = i;
      }
    }
    var a = metric.length * (bestIdx > 0 ? bestIdx - 1 : 0) / steps;
    var b = metric.length * (bestIdx < steps ? bestIdx + 1 : steps) / steps;
    for (var k = 0; k < 28; k++) {
      final m1 = a + (b - a) / 3;
      final m2 = b - (b - a) / 3;
      final p1 = metric.getTangentForOffset(m1)!.position;
      final p2 = metric.getTangentForOffset(m2)!.position;
      if (p1.dy < best.dy) best = p1;
      if (p2.dy < best.dy) best = p2;
      if (p1.dy < p2.dy) {
        b = m2;
      } else {
        a = m1;
      }
    }
  }
  return best;
}

/// Evaluates `dy` along [path] at pixel [targetX] within `< 0.05 px`.
double _pathYAtX(Path path, double targetX) {
  double? bestY;
  var bestDx = double.infinity;
  for (final metric in path.computeMetrics()) {
    const steps = 300;
    var loIdx = 0;
    var hiIdx = steps;
    for (var i = 0; i <= steps; i++) {
      final p = metric.getTangentForOffset(metric.length * i / steps)!.position;
      final d = (p.dx - targetX).abs();
      if (d < bestDx) {
        bestDx = d;
        bestY = p.dy;
      }
      if (p.dx <= targetX) loIdx = i;
      if (p.dx >= targetX && hiIdx == steps) hiIdx = i;
    }
    var a = metric.length * (loIdx > 0 ? loIdx - 1 : 0) / steps;
    var b = metric.length * (hiIdx < steps ? hiIdx + 1 : steps) / steps;
    for (var k = 0; k < 28; k++) {
      final m = (a + b) / 2;
      final p = metric.getTangentForOffset(m)!.position;
      final d = (p.dx - targetX).abs();
      if (d < bestDx) {
        bestDx = d;
        bestY = p.dy;
      }
      if (p.dx < targetX) {
        a = m;
      } else {
        b = m;
      }
    }
  }
  expect(bestDx, lessThan(0.5), reason: 'targetX=$targetX not covered by path');
  return bestY!;
}

/// Evaluates the minimum distance from [dot] to any stroke [Path] of [color].
double? _curveDistanceAtDot(List<Invocation> plotCommands, Color color, Offset dot) {
  double? best;
  for (final cmd in plotCommands) {
    if (cmd.memberName == #drawPath) {
      final path = cmd.positionalArguments[0] as Path;
      final paint = cmd.positionalArguments[1] as Paint;
      if (paint.style != PaintingStyle.stroke || paint.color.toARGB32() != color.toARGB32()) continue;
      for (final metric in path.computeMetrics()) {
        final start = metric.getTangentForOffset(0)?.position;
        final end = metric.getTangentForOffset(metric.length)?.position;
        if (start == null || end == null) continue;
        if (dot.dx < start.dx - 0.5 || dot.dx > end.dx + 0.5) continue;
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
    }
  }
  return best;
}

({double? ruleX, Map<int, Offset> dots}) _extractRuleGeometry(WidgetTester tester) {
  final cmds = _ruleCommands(tester);
  double? ruleX;
  final dots = <int, Offset>{};
  for (final cmd in cmds) {
    if (cmd.memberName == #drawLine) {
      ruleX = (cmd.positionalArguments[0] as Offset).dx;
    } else if (cmd.memberName == #drawCircle) {
      final center = cmd.positionalArguments[0] as Offset;
      final radius = (cmd.positionalArguments[1] as num).toDouble();
      final paint = cmd.positionalArguments[2] as Paint;
      if (radius == 3.0) {
        dots[paint.color.toARGB32()] = center;
      }
    }
  }
  return (ruleX: ruleX, dots: dots);
}

void main() {
  const colorA = Color(0xff112233);
  const colorB = Color(0xff445566);

  testWidgets('continuous scroll: sample x moves monotonically in <= speed*dt steps while appending (and bursts)', (
    tester,
  ) async {
    // 300 px across 10,000 ms -> speed = 0.03 px/ms; at dt=16ms max step = 0.48 px.
    // (By contrast, a windowed GlazeLineChart jumps by 30 px on a single append.)
    const width = 300.0;
    const windowMs = 10000;
    const speedPxPerMs = width / windowMs;
    const dtMs = 16;
    const maxStepPx = speedPxPerMs * dtMs;

    // Seed with a distinct peak at t=5000ms (value=90, others=40) so we can track its exact x pixel.
    final samples = <LiveLineSample>[
      for (var t = 0; t <= 10000; t += 1000) (time: _atMs(t), value: t == 5000 ? 90.0 : 40.0),
    ];

    Widget build() => _wrapLive(
      width: width,
      windowDuration: const Duration(milliseconds: windowMs),
      curve: ChartCurve.linear,
      area: false,
      series: [(name: 'a', color: colorA, samples: List.of(samples))],
    );

    await tester.pumpWidget(build());
    // At rest on mount: no idle ticker frames.
    expect(tester.binding.transientCallbackCount, 0);

    var prevX = _peakPointOf(_strokePathFor(tester, colorA)).dx;
    expect(prevX, closeTo(150.0, 0.5));

    // Append 1 sample 1000ms ahead, then a 3-sample burst 350ms apart mid-scroll.
    samples.add((time: _atMs(11000), value: 45.0));
    await tester.pumpWidget(build());
    expect(tester.binding.transientCallbackCount, greaterThan(0));

    // Pump first tick (Ticker elapsed=0) then step frame-by-frame at 16ms.
    await tester.pump(const Duration(milliseconds: dtMs));
    var totalMoved = 0.0;
    var maxObservedStep = 0.0;
    for (var frame = 0; frame < 90; frame++) {
      if (frame == 30) {
        // Burst append of 3 samples at once while already scrolling.
        samples.addAll([
          (time: _atMs(11350), value: 55.0),
          (time: _atMs(11700), value: 35.0),
          (time: _atMs(12050), value: 50.0),
        ]);
        await tester.pumpWidget(build());
      }
      await tester.pump(const Duration(milliseconds: dtMs));
      final curX = _peakPointOf(_strokePathFor(tester, colorA)).dx;
      final step = prevX - curX;
      expect(step, greaterThanOrEqualTo(-1e-6), reason: 'frame $frame moved backward: $prevX -> $curX');
      expect(step, lessThanOrEqualTo(maxStepPx + 0.05), reason: 'frame $frame jumped $step px (limit $maxStepPx)');
      if (step > maxObservedStep) maxObservedStep = step;
      totalMoved += step;
      prevX = curX;
    }

    // Over 90 frames (1440 ms), the peak moved smoothly left by ~1440 * 0.03 = 43.2 px.
    expect(totalMoved, closeTo(90 * maxStepPx, 1.5));
    expect(maxObservedStep, closeTo(maxStepPx, 0.05));
    await tester.pumpAndSettle();
    expect(tester.binding.transientCallbackCount, 0);
  });

  testWidgets('head ease: new sample starts at previous sample y (never 0 or target) and follows 0.08/frame ease', (
    tester,
  ) async {
    // Domain stays constant [37, 63] because values span [40, 60] (pad = 15% of 20 = 3).
    // Height 130 -> 5 px per value unit: v=60 -> y=15, v=50 -> y=65, y=0 would be >= 130.
    const height = 130.0;
    const width = 300.0;
    final samples = <LiveLineSample>[
      (time: _atMs(0), value: 40),
      (time: _atMs(1000), value: 40),
      (time: _atMs(2000), value: 60),
    ];

    Widget build() => _wrapLive(
      width: width,
      height: height,
      windowDuration: const Duration(seconds: 10),
      curve: ChartCurve.linear,
      area: false,
      showHeadDot: false,
      series: [(name: 'a', color: colorA, samples: List.of(samples))],
    );

    double headY() {
      final metric = _strokePathFor(tester, colorA).computeMetrics().single;
      return metric.getTangentForOffset(metric.length)!.position.dy;
    }

    await tester.pumpWidget(build());
    expect(headY(), closeTo(15.0, 0.05));

    // Append new sample v=50 at t=3000ms.
    samples.add((time: _atMs(3000), value: 50));
    await tester.pumpWidget(build());

    // Frame 0 (before any dt>0 tick): first drawn y MUST equal previous sample's y (15.0),
    // never 0 (y=130.0) and never target (y=65.0).
    expect(headY(), closeTo(15.0, 0.05));

    // Prime Ticker's elapsed=0 callback.
    await tester.pump(const Duration(milliseconds: 16));
    expect(headY(), closeTo(15.0, 0.05));

    // Step 16ms frames and verify exact closed-form head ease:
    // v(t) = 50 + (60 - 50) * (1 - 0.08)^(t / (1000/60)), y(t) = (63 - v(t)) * 5.
    var elapsedMs = 0.0;
    for (final stepCount in [1, 2, 5, 10, 20]) {
      while (elapsedMs < stepCount * 16.0 - 0.5) {
        await tester.pump(const Duration(milliseconds: 16));
        elapsedMs += 16.0;
      }
      final expectedVal = 50.0 + 10.0 * math.pow(1.0 - ChartMotion.liveLerpSpeed, elapsedMs / ChartMotion.liveFrameMs);
      final expectedY = (63.0 - expectedVal) * 5.0;
      expect(headY(), closeTo(expectedY, 0.2), reason: 'at elapsed=$elapsedMs ms');
    }

    // Converges cleanly to target y=65.0 and stops ticking.
    await tester.pumpAndSettle();
    expect(headY(), closeTo(65.0, 0.1));
    expect(tester.binding.transientCallbackCount, 0);
  });

  testWidgets('y-domain glides smoothly on expansion and contraction (no single-frame jump)', (tester) async {
    const height = 160.0;
    const width = 300.0;
    const windowMs = 5000;
    const pxPerMs = width / windowMs; // 0.06 px/ms
    // Seed with [40, 60, 50]: domain = [37, 63].
    // Track sample at t=1000 (v=60): initially at y = 160 * (63 - 60) / 26 = 18.46 px.
    final samples = <LiveLineSample>[
      (time: _atMs(0), value: 40),
      (time: _atMs(1000), value: 60),
      (time: _atMs(2000), value: 50),
    ];

    Widget build() => _wrapLive(
      width: width,
      height: height,
      windowDuration: const Duration(milliseconds: windowMs),
      curve: ChartCurve.linear,
      area: false,
      showHeadDot: false,
      series: [(name: 'a', color: colorA, samples: List.of(samples))],
    );

    double yAtTime(int sampleMs, double viewportEndMs) {
      final x = width - (viewportEndMs - sampleMs) * pxPerMs;
      return _pathYAtX(_strokePathFor(tester, colorA), x);
    }

    await tester.pumpWidget(build());
    final beforeSpikeY = yAtTime(1000, 2000);
    expect(beforeSpikeY, closeTo(160.0 * 3 / 26, 0.2)); // ~18.46 px

    // 1. Expansion: append spike v=200 at t=3000ms.
    // New target domain: min=40, max=200, pad=24 -> [16, 224].
    // Settled y of v=60 in [16, 224]: 160 * (224 - 60) / 208 = 126.15 px (total move = 107.69 px).
    samples.add((time: _atMs(3000), value: 200));
    await tester.pumpWidget(build());

    // Frame 0: zero jump immediately on append!
    expect(yAtTime(1000, 2000), closeTo(beforeSpikeY, 0.2));

    // Prime Ticker (elapsed=0), then step 16ms frames.
    await tester.pump(const Duration(milliseconds: 16));
    var viewportEnd = 2000.0;
    var prevY = yAtTime(1000, viewportEnd);
    var maxSingleFrameDelta = 0.0;
    for (var frame = 0; frame < 40; frame++) {
      await tester.pump(const Duration(milliseconds: 16));
      viewportEnd = math.min(3000.0, viewportEnd + 16.0);
      final curY = yAtTime(1000, viewportEnd);
      final delta = (curY - prevY).abs();
      expect(curY, greaterThanOrEqualTo(prevY - 0.1), reason: 'frame $frame moved opposite to expansion glide');
      if (delta > maxSingleFrameDelta) maxSingleFrameDelta = delta;
      prevY = curY;
    }
    // Single-frame step is bounded well below the 107.7 px instant snap.
    expect(maxSingleFrameDelta, lessThan(45.0), reason: 'maxSingleFrameDelta=$maxSingleFrameDelta vs 107.7px snap');

    await tester.pumpAndSettle();
    expect(yAtTime(1000, 3000), closeTo(160.0 * (224 - 60) / 208, 0.2));

    // 2. Contraction: push calm samples (v=50, 60) until the spike at t=3000 scrolls past windowStart (t=8000+).
    samples.addAll([(time: _atMs(5000), value: 50), (time: _atMs(7000), value: 60), (time: _atMs(8000), value: 50)]);
    await tester.pumpWidget(build());
    await tester.pumpAndSettle();
    // At viewportEnd=8000, t=3000 (v=200) is still at x=0 (inclusive), so domain still includes 200.
    // Push t=9000 (v=50): once viewportEnd passes 8000, t=3000 exits windowStart and domain contracts
    // smoothly from [~27.5, ~222.5] toward [48.5, 61.5].
    final yOf60BeforeContract = yAtTime(7000, 8000);
    samples.add((time: _atMs(9000), value: 50));
    await tester.pumpWidget(build());
    await tester.pump(const Duration(milliseconds: 16));
    var contractViewport = 8000.0;
    var prevContractY = yOf60BeforeContract;
    var maxContractDelta = 0.0;
    for (var frame = 0; frame < 30; frame++) {
      await tester.pump(const Duration(milliseconds: 16));
      contractViewport = math.min(9000.0, contractViewport + 16.0);
      final curY = yAtTime(7000, contractViewport);
      final delta = (prevContractY - curY).abs();
      expect(curY, lessThanOrEqualTo(prevContractY + 0.1), reason: 'contraction frame $frame moved wrong way');
      if (delta > maxContractDelta) maxContractDelta = delta;
      prevContractY = curY;
    }
    expect(maxContractDelta, lessThan(20.0));
    await tester.pumpAndSettle();
    // Settled domain for [50, 60] (pad 1.5) is [48.5, 61.5] -> v=60 sits at y = 160 * 1.5 / 13 = 18.46 px!
    expect(yAtTime(7000, 9000), closeTo(160.0 * 1.5 / 13.0, 0.3));
  });

  testWidgets('samples leaving the window slide smoothly under the clipped left edge without popping', (tester) async {
    const width = 250.0;
    const height = 100.0;
    // 5s window -> 50 px/s.
    final samples = <LiveLineSample>[
      (time: _atMs(0), value: 80),
      (time: _atMs(1000), value: 20),
      (time: _atMs(3000), value: 50),
      (time: _atMs(5000), value: 50),
    ];

    Widget build() => _wrapLive(
      width: width,
      height: height,
      windowDuration: const Duration(seconds: 5),
      curve: ChartCurve.linear,
      area: false,
      showHeadDot: false,
      series: [(name: 'a', color: colorA, samples: List.of(samples))],
    );

    await tester.pumpWidget(build());
    // Append sample at t=5400ms so viewportEnd glides to 5400ms -> t=0 sits at x=-20px, t=1000 sits at x=+30px.
    samples.add((time: _atMs(5400), value: 50));
    await tester.pumpWidget(build());
    await tester.pumpAndSettle();

    final cmds = _plotCommands(tester);
    // Canvas clips strictly to plot bounds.
    final clipCmd = cmds.firstWhere((c) => c.memberName == #clipRect);
    expect(clipCmd.positionalArguments[0], const Rect.fromLTWH(0, 0, width, height));

    // Path still includes the overscan sample at x=-20px so the segment exits smoothly across x=0
    // instead of popping away at x=+30px.
    final path = _strokePathFor(tester, colorA);
    final metric = path.computeMetrics().single;
    final firstPos = metric.getTangentForOffset(0)!.position;
    expect(firstPos.dx, closeTo(-20.0, 0.5));
  });

  testWidgets('paused stops ticker with zero frames; reduced motion snaps with zero frames; dispose is clean', (
    tester,
  ) async {
    final samples = <LiveLineSample>[(time: _atMs(0), value: 30), (time: _atMs(1000), value: 50)];

    Widget build({bool paused = false, bool reduce = false}) =>
        _wrapLive(paused: paused, reduce: reduce, series: [(name: 'a', color: colorA, samples: List.of(samples))]);

    // 1. Paused on append -> zero ticker callbacks.
    await tester.pumpWidget(build(paused: true));
    expect(tester.binding.transientCallbackCount, 0);
    samples.add((time: _atMs(2000), value: 80));
    await tester.pumpWidget(build(paused: true));
    expect(tester.binding.transientCallbackCount, 0);

    // 2. Resume -> ticker starts; pause mid-scroll -> ticker stops immediately and holds position.
    await tester.pumpWidget(build(paused: false));
    expect(tester.binding.transientCallbackCount, greaterThan(0));
    await tester.pump(const Duration(milliseconds: 16));
    await tester.pump(const Duration(milliseconds: 160));
    final midPath = _strokePathFor(tester, colorA).computeMetrics().single;
    final midEnd = midPath.getTangentForOffset(midPath.length)!.position;

    await tester.pumpWidget(build(paused: true));
    expect(tester.binding.transientCallbackCount, 0);
    await tester.pump(const Duration(milliseconds: 500));
    final frozenPath = _strokePathFor(tester, colorA).computeMetrics().single;
    expect(frozenPath.getTangentForOffset(frozenPath.length)!.position, equals(midEnd));

    // 3. Reduced motion -> snaps immediately with zero ticker callbacks.
    samples.add((time: _atMs(3000), value: 20));
    await tester.pumpWidget(build(paused: false, reduce: true));
    expect(tester.binding.transientCallbackCount, 0);

    // 4. Dispose mid-animation -> no leaked ticker or error.
    samples.add((time: _atMs(4000), value: 90));
    await tester.pumpWidget(build(paused: false, reduce: false));
    expect(tester.binding.transientCallbackCount, greaterThan(0));
    await tester.pumpWidget(const SizedBox.shrink());
    expect(tester.binding.transientCallbackCount, 0);
  });

  testWidgets('hover reads accurate datum while scrolling, dots stay on curve, tooltip flips, touch has no tooltip', (
    tester,
  ) async {
    const width = 300.0;
    const height = 140.0;
    final events = <LiveLineChartDatum?>[];
    final samplesA = <LiveLineSample>[
      for (var i = 0; i <= 10; i++) (time: _atMs(i * 1000), value: 30.0 + (i % 4) * 15.0),
    ];
    final samplesB = <LiveLineSample>[
      for (var i = 0; i <= 10; i++) (time: _atMs(i * 1000), value: i == 5 ? null : 65.0 - (i % 3) * 10.0),
    ];

    Widget build({ChartRelease release = ChartRelease.clear, ChartPinController? pin}) => _wrapLive(
      width: width,
      height: height,
      windowDuration: const Duration(seconds: 10),
      curve: ChartCurve.monotone,
      release: release,
      pinController: pin,
      onActiveChanged: events.add,
      series: [
        (name: 'Primary', color: colorA, samples: List.of(samplesA)),
        (name: 'Fallback', color: colorB, samples: List.of(samplesB)),
      ],
    );

    await tester.pumpWidget(build());
    final chart = tester.getRect(find.byType(GlazeLiveLineChart));

    // Verify RepaintBoundary isolation: line layer and hover layer each have their own RepaintBoundary.
    expect(
      find.descendant(of: find.byType(GlazeLiveLineChart), matching: find.byType(RepaintBoundary)),
      findsNWidgets(2),
    );

    // Hover at center (dx=150 -> t=5000ms initially).
    final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
    await mouse.addPointer(location: chart.topLeft + const Offset(150, 70));
    await tester.pumpAndSettle();
    expect(events.last, isNotNull);
    expect(events.last!.time, _atMs(5000));
    expect(events.last!.values['Primary'], closeTo(45.0, 0.5));
    expect(events.last!.values['Fallback'], isNull); // null gap at t=5000
    expect(find.byType(GlazeChartTooltip), findsOneWidget);

    // Append new samples and scroll while mouse stays fixed at dx=150.
    samplesA.add((time: _atMs(11000), value: 75.0));
    samplesB.add((time: _atMs(11000), value: 55.0));
    await tester.pumpWidget(build());
    await tester.pump(const Duration(milliseconds: 16));

    var maxDotError = 0.0;
    var prevDatumTime = events.last!.time;
    for (var frame = 0; frame < 30; frame++) {
      await tester.pump(const Duration(milliseconds: 16));
      final plot = _plotCommands(tester);
      final rule = _extractRuleGeometry(tester);
      expect(rule.ruleX, closeTo(150.0, 0.5));
      for (final entry in rule.dots.entries) {
        final dist = _curveDistanceAtDot(plot, Color(entry.key), entry.value);
        expect(dist, isNotNull);
        if (dist! > maxDotError) maxDotError = dist;
      }
      expect(events.last!.time.millisecondsSinceEpoch, greaterThanOrEqualTo(prevDatumTime.millisecondsSinceEpoch));
      prevDatumTime = events.last!.time;
    }
    expect(maxDotError, lessThanOrEqualTo(0.5));
    // Over 30 frames (480ms), the datum time under dx=150 advanced by ~480ms.
    expect(prevDatumTime.difference(_atMs(5000)).inMilliseconds, closeTo(480, 40));

    // Move to bottom-right edge: desktop tooltip flips inside bounds.
    await mouse.moveTo(chart.bottomRight - const Offset(2, 2));
    await tester.pumpAndSettle();
    final tipBox = tester.getRect(find.byType(GlazeChartTooltip));
    expect(tipBox.right, lessThanOrEqualTo(chart.right));
    expect(tipBox.bottom, lessThanOrEqualTo(chart.bottom));

    // Click pins, mouse exit keeps tooltip, Escape releases.
    await mouse.down(chart.bottomRight - const Offset(10, 10));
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

    // Touch horizontal scrub: reports datum with NO floating tooltip; release pin + controller clear.
    final pinController = ChartPinController();
    await tester.pumpWidget(build(release: ChartRelease.pin, pin: pinController));
    await tester.pumpAndSettle();

    final finger = await tester.startGesture(chart.topLeft + const Offset(20, 60));
    await finger.moveTo(chart.topLeft + const Offset(120, 60));
    await tester.pumpAndSettle();
    expect(events.last, isNotNull);
    expect(events.last!.pinned, isFalse);
    expect(find.byType(GlazeChartTooltip), findsNothing);

    await finger.up();
    await tester.pumpAndSettle();
    expect(events.last!.pinned, isTrue);
    expect(find.byType(GlazeChartTooltip), findsNothing);

    pinController.clear();
    await tester.pumpAndSettle();
    expect(events.last, isNull);
  });

  testWidgets('paint cost stays cheap on large histories (binary-searched window + reused scratch buffers)', (
    tester,
  ) async {
    // 2 series x 1000 samples (only ~30 visible in 30s window).
    final sA = <LiveLineSample>[
      for (var i = 0; i < 1000; i++) (time: _atMs(i * 1000), value: 40 + 20 * math.sin(i * 0.2)),
    ];
    final sB = <LiveLineSample>[
      for (var i = 0; i < 1000; i++) (time: _atMs(i * 1000), value: 55 + 15 * math.cos(i * 0.15)),
    ];

    await tester.pumpWidget(
      _wrapLive(
        width: 480,
        height: 160,
        windowDuration: const Duration(seconds: 30),
        series: [(name: 'a', color: colorA, samples: sA), (name: 'b', color: colorB, samples: sB)],
      ),
    );

    final finder = find.descendant(of: find.byType(GlazeLiveLineChart), matching: find.byType(CustomPaint)).first;
    final painter = tester.widget<CustomPaint>(finder).painter!;
    final size = tester.getSize(finder);

    // Warm up JIT, then measure 200 paints into PictureRecorder.
    for (var i = 0; i < 20; i++) {
      final rec = ui.PictureRecorder();
      painter.paint(Canvas(rec), size);
      rec.endRecording().dispose();
    }
    const frames = 200;
    final sw = Stopwatch()..start();
    for (var i = 0; i < frames; i++) {
      final rec = ui.PictureRecorder();
      painter.paint(Canvas(rec), size);
      rec.endRecording().dispose();
    }
    sw.stop();
    final avgUs = sw.elapsedMicroseconds / frames;
    // Generous CI threshold: should be well under 2ms/frame (typically ~50-200us).
    expect(avgUs, lessThan(2000), reason: 'avg paint time ${avgUs.toStringAsFixed(1)} us/frame');
  });

  testWidgets('irregular spacing and positive delay scroll continuously without jumps', (tester) async {
    const width = 300.0;
    const windowMs = 10000;
    const speedPxPerMs = width / windowMs;
    const dtMs = 16;
    const maxStepPx = speedPxPerMs * dtMs;

    // Irregular intervals: 400ms, 1700ms, 600ms, 2300ms, with a peak at t=2100ms.
    final samples = <LiveLineSample>[
      (time: _atMs(0), value: 30),
      (time: _atMs(400), value: 35),
      (time: _atMs(2100), value: 95),
      (time: _atMs(2700), value: 40),
      (time: _atMs(5000), value: 45),
    ];

    Widget build() => _wrapLive(
      width: width,
      windowDuration: const Duration(milliseconds: windowMs),
      delay: const Duration(milliseconds: 500),
      curve: ChartCurve.linear,
      area: false,
      showHeadDot: false,
      series: [(name: 'a', color: colorA, samples: List.of(samples))],
    );

    await tester.pumpWidget(build());
    // With delay=500ms, viewportEnd starts at 5000 - 500 = 4500ms, so t=2100 sits at x = 300 - 2400*0.03 = 228px.
    var prevX = _peakPointOf(_strokePathFor(tester, colorA)).dx;
    expect(prevX, closeTo(228.0, 0.5));

    // Append irregular samples (+300ms, +1900ms) -> targetEnd moves 4500 -> 6700ms.
    samples.addAll([(time: _atMs(5300), value: 55), (time: _atMs(7200), value: 35)]);
    await tester.pumpWidget(build());
    await tester.pump(const Duration(milliseconds: dtMs));
    for (var frame = 0; frame < 60; frame++) {
      await tester.pump(const Duration(milliseconds: dtMs));
      final curX = _peakPointOf(_strokePathFor(tester, colorA)).dx;
      final step = prevX - curX;
      expect(step, greaterThanOrEqualTo(-1e-6));
      expect(step, lessThanOrEqualTo(maxStepPx + 0.05));
      prevX = curX;
    }
    await tester.pumpAndSettle();
    // Settled at viewportEnd=6700ms -> t=2100 sits at x = 300 - 4600*0.03 = 162px.
    expect(_peakPointOf(_strokePathFor(tester, colorA)).dx, closeTo(162.0, 0.5));
  });
}
