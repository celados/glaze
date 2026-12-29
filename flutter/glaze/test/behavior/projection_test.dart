// Ported from vercel-labs/ui packages/core/test/gesture/projection.test.ts
// at b4dbe88209ecf4dc555225f630268095f510ad49 (Apache-2.0, see NOTICE).
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/src/behavior/projection.dart';

void main() {
  group('projection', () {
    test('1000pt/s projects 499pt at 0.998 and 99pt at 0.99', () {
      expect(projectDistance(1, 0.998), closeTo(499, 1e-5));
      expect(projectDistance(1, 0.99), closeTo(99, 1e-5));
    });

    int choose({required double extent, required double velocity, double rate = 0.998, bool skip = true}) =>
        chooseSnapTarget(
          extent: extent,
          velocity: velocity,
          candidates: const [0, 300, 600, 800],
          rate: rate,
          minFlingVelocity: 0.3,
          skipSnapPoints: skip,
        );

    test('a slow release goes to the nearest candidate', () {
      expect(choose(extent: 420, velocity: 0.1), 1);
      expect(choose(extent: 480, velocity: -0.1), 2);
    });

    test('a fling lands on the candidate nearest its projection, passing others', () {
      expect(choose(extent: 310, velocity: 1), 3);
    });

    test('a fling moves at least one candidate in its direction', () {
      expect(choose(extent: 320, velocity: 0.31, rate: 0.9), 2);
    });

    test('without skipping, a fling moves at most one candidate', () {
      expect(choose(extent: 310, velocity: 2, skip: false), 2);
    });

    test('a fling down from the smallest candidate projects to dismissal', () {
      expect(choose(extent: 290, velocity: -0.8), 0);
    });
  });
}
