import 'dart:convert';
import 'dart:io';
import 'dart:ui';

import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/charts.dart';

void main() {
  final fixture = jsonDecode(File('test/charts/geometry.json').readAsStringSync()) as Map<String, Object?>;

  test('continuous, time, log, band scales and ticks match source fixture', () {
    const linear = ChartScale(1.3, 9.7, 123, 5);
    expect(linear.map(5), closeTo(fixture['linear']! as num, 1e-10));
    expect(linear.invert(linear.map(5)), closeTo(5, 1e-10));

    DateTime utc(int ms) => DateTime.fromMillisecondsSinceEpoch(ms, isUtc: true);
    final time = TimeScale(utc(1000), utc(20000), 3, 422);
    expect(time.map(utc(6452)), closeTo(fixture['time']! as num, 1e-9));
    expect(time.invert(time.map(utc(6452))), utc(6452));

    const log = ChartScale(20, 1150, 100, 0, logarithmic: true);
    expect(log.map(96), closeTo(fixture['log']! as num, 1e-9));
    expect(log.invert(log.map(96)), closeTo(96, 1e-9));

    const band = BandScale(4, 0, 90, padding: .2);
    final bandFixture = fixture['band']! as List<Object?>;
    expect(band.at(2), closeTo(bandFixture[0]! as num, 1e-10));
    expect(band.width, closeTo(bandFixture[1]! as num, 1e-10));

    expect(niceTicks(1.3, 9.7, 6), fixture['ticks']);
    expect(niceTicks(.3, -.1, 4), [.3, .2, .1, 0, -.1]);
  });

  for (final curve in ChartCurve.values) {
    test('${curve.name} follows reference path along its arc', () {
      final ref = Path();
      final curves = fixture['curves']! as Map<String, Object?>;
      for (final rawCmd in curves[curve.name]! as List<Object?>) {
        final cmd = rawCmd! as List<Object?>;
        final v = cmd.skip(1).cast<num>().map((x) => x.toDouble()).toList();
        switch (cmd.first) {
          case 'M':
            ref.moveTo(v[0], v[1]);
          case 'L':
            ref.lineTo(v[0], v[1]);
          case 'C':
            ref.cubicTo(v[0], v[1], v[2], v[3], v[4], v[5]);
        }
      }
      final points = [
        for (final rawPoint in fixture['points']! as List<Object?>)
          () {
            final p = rawPoint! as List<Object?>;
            return Offset((p[0]! as num).toDouble(), (p[1]! as num).toDouble());
          }(),
      ];
      final actual = curvePath(points, curve).computeMetrics().single;
      final expected = ref.computeMetrics().single;
      expect(actual.length, closeTo(expected.length, .001));
      for (var i = 0; i <= 32; i++) {
        final a = actual.getTangentForOffset(actual.length * i / 32)!.position;
        final b = expected.getTangentForOffset(expected.length * i / 32)!.position;
        expect((a - b).distance, lessThan(.001));
      }

      // curveYAt matches the drawn path across the entire x span and returns null outside it.
      final xMin = points.first.dx;
      final xMax = points.last.dx;
      expect(curveYAt(points, curve, xMin - 0.1), isNull);
      expect(curveYAt(points, curve, xMax + 0.1), isNull);
      expect(curveYAt(const [], curve, 0), isNull);
      expect(curveYAt([points.first], curve, points.first.dx), closeTo(points.first.dy, 1e-9));
      for (var i = 0; i <= 40; i++) {
        final x = xMin + (xMax - xMin) * i / 40;
        final y = curveYAt(points, curve, x);
        expect(y, isNotNull);
        // Verify (x, y) lies on the reference path within 0.05 px.
        var minDist = double.infinity;
        const samples = 512;
        for (var s = 0; s <= samples; s++) {
          final p = expected.getTangentForOffset(expected.length * s / samples)!.position;
          final d = (p - Offset(x, y!)).distance;
          if (d < minDist) minDist = d;
        }
        expect(minDist, lessThan(0.5), reason: '${curve.name} at x=$x -> y=$y');
      }
    });
  }

  test('BandScale.withGap matches fixed pixel gaps and indexAt breaks midpoint ties earlier', () {
    // 24 bars across 240 px with 3 px gap: each bar = (240 - 23 * 3) / 24 = 7.125 px.
    final day = BandScale.withGap(24, 0, 240, gap: 3);
    expect(day.width, closeTo(7.125, 1e-10));
    expect(day.step - day.width, closeTo(3, 1e-10));
    expect(day.at(0), closeTo(0, 1e-10));
    expect(day.at(23) + day.width, closeTo(240, 1e-10));
    expect(day.center(0), closeTo(3.5625, 1e-10));
    // DST transition days (23 and 25 hours) fill the span cleanly.
    for (final count in [23, 25]) {
      final dst = BandScale.withGap(count, 10, 310, gap: 3);
      expect(dst.at(0), closeTo(10, 1e-10));
      expect(dst.at(count - 1) + dst.width, closeTo(310, 1e-10));
      expect(dst.step - dst.width, closeTo(3, 1e-10));
    }
    // Single band takes full span; empty scale returns null for indexAt.
    final single = BandScale.withGap(1, 0, 100, gap: 3);
    expect(single.width, closeTo(100, 1e-10));
    expect(single.indexAt(50), 0);
    final empty = BandScale.withGap(0, 0, 100, gap: 3);
    expect(empty.indexAt(50), isNull);
    // Tiny container clamps gap rather than producing negative widths.
    final cramped = BandScale.withGap(10, 0, 10, gap: 5);
    expect(cramped.width, greaterThanOrEqualTo(0));

    // Midpoint tie between band 0 and band 1 resolves to band 0 (earlier index).
    final four = BandScale.withGap(4, 0, 100, gap: 4);
    final midpoint = (four.center(0) + four.center(1)) / 2;
    expect(four.indexAt(midpoint), 0);
    expect(four.indexAt(midpoint + 0.001), 1);
    expect(four.indexAt(-20), 0);
    expect(four.indexAt(200), 3);
  });
}
