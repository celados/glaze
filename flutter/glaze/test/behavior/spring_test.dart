// Ported from vercel-labs/ui packages/core/test/gesture/spring.test.ts
// at b4dbe88209ecf4dc555225f630268095f510ad49 (Apache-2.0, see NOTICE).
// The two springLinearEasing cases are not ported (CSS only).
import 'dart:math' as math;

import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/src/behavior/spring.dart';

void main() {
  group('spring', () {
    for (final dampingRatio in [0.6, 1.0, 1.4]) {
      test('with damping $dampingRatio it starts at its displacement and velocity', () {
        final solver = solveSpring(0.4, dampingRatio, 200, -3);
        expect(solver.position(0), closeTo(200, 1e-9));
        expect(solver.velocity(0), closeTo(-3, 1e-9));
      });

      test('with damping $dampingRatio its velocity is the derivative of its position', () {
        final solver = solveSpring(0.4, dampingRatio, 200, -3);
        for (final t in [10.0, 120.0, 333.0]) {
          final numeric = (solver.position(t + 0.001) - solver.position(t - 0.001)) / 0.002;
          expect(solver.velocity(t), closeTo(numeric, 1e-5));
        }
      });
    }

    test('a 500px critically damped move with response 0.5 settles in about 0.735s', () {
      expect(settleTime(solveSpring(0.5, 1, 500, 0)), greaterThan(700));
      expect(settleTime(solveSpring(0.5, 1, 500, 0)), lessThan(760));
    });

    test("an underdamped spring overshoots and a critically damped one doesn't", () {
      double minimum(SpringSolution s) => [for (var t = 0; t < 1000; t++) s.position(t.toDouble())].reduce(math.min);
      expect(minimum(solveSpring(0.5, 0.7, 500, 0)), lessThan(-1));
      expect(minimum(solveSpring(0.5, 1, 500, 0)), greaterThanOrEqualTo(0));
    });
  });
}
