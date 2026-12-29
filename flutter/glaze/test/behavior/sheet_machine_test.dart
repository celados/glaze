// Ported from vercel-labs/ui packages/core/test/gesture/machine.test.ts
// at b4dbe88209ecf4dc555225f630268095f510ad49 (Apache-2.0, see NOTICE).
// The three content-scroll cases (scroll / fling-scroll effects) are not ported:
// in Flutter the hand-off splits each delta in the raw sheet's ScrollPosition
// (test/sheet_handoff_test.dart) and the decision is in handoff_test.dart.
// The scroll-snap driver's `rest` event is not ported.
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/src/behavior/physics.dart';
import 'package:glaze/src/behavior/rubber_band.dart';
import 'package:glaze/src/behavior/sheet_machine.dart';

// Defaults that follow UIScrollView's projection and band.
final iosPhysics = SheetPhysics.ios.copyWith(
  projectionRate: 0.998,
  minFlingVelocity: 0.3,
  response: 0.5,
  momentumDampingRatio: 0.85,
  rubberBand: 0.55,
  rubberBandDimension: () => null,
);

final config = SheetConfig(
  snapPoints: const [(id: 'medium', extent: 400), (id: 'large', extent: 800)],
  dimension: 874,
  dismissible: true,
  physics: iosPhysics,
);

({SheetState state, List<SheetEffect> effects}) run(List<SheetEvent> events, {SheetState? from, SheetConfig? config}) {
  var state = from ?? initialState(400, 0);
  final effects = <SheetEffect>[];
  for (final event in events) {
    final result = next(state, event, config ?? _config);
    state = result.state;
    effects.addAll(result.effects);
  }
  return (state: state, effects: effects);
}

final _config = config;

SheetEvent down(double y, [double time = 0]) => SheetDown(time: time, x: 100, y: y, pointer: SheetPointer.touch);
SheetEvent move(double y, double time) => SheetMove(time: time, x: 100, y: y);
SheetEvent up(double time, double velocity) => SheetUp(time: time, velocity: velocity);
List<SheetEffect> notMoves(List<SheetEffect> e) => e.where((x) => x is! MoveEffect).toList();

void main() {
  group('sheet machine', () {
    test("a tap doesn't move the sheet", () {
      final r = run([down(500), move(503, 8), up(16, 0)]);
      expect(r.effects, isEmpty);
      expect(r.state, isA<SheetIdle>().having((s) => s.extent, 'extent', 400).having((s) => s.restingIndex, 'i', 0));
    });

    test('past the slop the sheet follows the finger less the slop, whatever the input rate', () {
      expect(run([down(500), move(490, 8), move(450, 16)]).effects, const [MoveEffect(402), MoveEffect(442)]);
      expect(run([down(500), move(470, 8)]).effects, const [MoveEffect(422)]);
    });

    test('a horizontal move leaves the gesture to the page', () {
      final r = run([down(500), const SheetMove(time: 8, x: 130, y: 499)]);
      expect(r.state, isA<SheetIdle>());
      expect(r.effects, isEmpty);
    });

    test('a slow release settles on the nearest snap point', () {
      final e = notMoves(run([down(500), move(490, 8), move(350, 200), up(210, -0.05)]).effects);
      expect(e, hasLength(1));
      expect(
        e.single,
        isA<SettleEffect>()
            .having((s) => s.from, 'from', 542)
            .having((s) => s.to, 'to', 400)
            .having((s) => s.dampingRatio, 'damping', 1),
      );
    });

    test('a flick up from medium snaps to large with some bounce', () {
      final e = notMoves(run([down(500), move(490, 8), move(440, 40), up(48, -1.5)]).effects);
      expect(
        e[0],
        isA<SettleEffect>()
            .having((s) => s.to, 'to', 800)
            .having((s) => s.velocity, 'velocity', 1.5)
            .having((s) => s.dampingRatio, 'damping', iosPhysics.momentumDampingRatio),
      );
      expect(e[1], const SnapEffect('large', SheetSnapReason.swipe));
      expect(e, hasLength(2));
    });

    test('a flick down from the smallest snap point dismisses', () {
      final e = notMoves(run([down(500), move(510, 8), move(560, 40), up(48, 1.2)]).effects);
      expect(e[0], isA<SettleEffect>().having((s) => s.to, 'to', 0));
      expect(e[1], const DismissEffect(SheetSnapReason.swipe));
    });

    test('past the largest snap point the sheet rubber-bands', () {
      final r = run([down(200), move(190, 8), move(90, 40)], from: initialState(800, 1));
      expect(r.effects.last, MoveEffect(800 + rubberBand(102, 874)));
    });

    test("a sheet that can't be dismissed resists, settles back and reports the attempt", () {
      final strict = SheetConfig(
        snapPoints: config.snapPoints,
        dimension: 874,
        dismissible: false,
        physics: iosPhysics,
      );
      final e = run([down(500), move(510, 8), move(800, 200), up(210, 1.5)], config: strict).effects;
      expect(e[1], MoveEffect(400 - rubberBand(292, 874)));
      expect(e[e.length - 2], isA<SettleEffect>().having((s) => s.to, 'to', 400));
      expect(e.last, const AttemptDismissEffect());
    });

    test('a touch during a settle catches the sheet where the spring is', () {
      final settling = run([down(500), move(490, 8), move(440, 40), up(48, -1.5)]).state;
      final r = run([down(300, 148)], from: settling);
      expect(r.state, isA<SheetDragging>());
      final caught = (r.effects.first as MoveEffect).extent;
      expect(caught, greaterThan(470));
      expect(caught, lessThan(800));
    });

    test('a programmatic snap settles with the imperative reason', () {
      final e = run([const SheetSnapTo(time: 0, id: 'large', reason: SheetSnapReason.imperative)]).effects;
      expect(e[0], isA<SettleEffect>().having((s) => s.from, 'from', 400).having((s) => s.to, 'to', 800));
      expect(e[1], const SnapEffect('large', SheetSnapReason.imperative));
    });

    test('a snap carries the reason that asked for it', () {
      final e = run([const SheetSnapTo(time: 0, id: 'large', reason: SheetSnapReason.contentResize)]).effects;
      expect(e.last, const SnapEffect('large', SheetSnapReason.contentResize));
    });

    test('a refused dismissal dips toward closing and springs back to where it rested', () {
      final r = run([const SheetNudge(time: 0)]);
      expect(r.effects, hasLength(1));
      expect(
        r.effects.single,
        isA<SettleEffect>()
            .having((s) => s.from, 'from', 400)
            .having((s) => s.to, 'to', 400)
            .having((s) => s.velocity, 'v', -1),
      );
      expect(r.state, isA<SheetSettling>().having((s) => s.targetIndex, 'target', 0));
    });

    test('a closed sheet ignores a nudge', () {
      expect(run([const SheetNudge(time: 0)], from: initialState(0, -1)).effects, isEmpty);
    });

    test('with the iOS preset, the band past the largest snap point stops near 23px', () {
      final ios = SheetConfig(
        snapPoints: config.snapPoints,
        dimension: 874,
        dismissible: true,
        physics: SheetPhysics.ios,
      );
      final r = run([down(200), move(190, 8), move(-2000, 400)], from: initialState(800, 1), config: ios);
      final shown = (r.effects.last as MoveEffect).extent - 800;
      expect(shown, greaterThan(20));
      expect(shown, lessThan(24));
    });
  });
}
