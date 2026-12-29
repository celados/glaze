// Ported from vercel-labs/ui packages/core/src/foundation/motion/machine.ts
// at b4dbe88209ecf4dc555225f630268095f510ad49 (Apache-2.0, see NOTICE).
// Not ported: the `scrolling` phase, `contentScroll` and the `rest` event
// (the scroll-snap driver). In Flutter the content's ScrollPosition splits
// each delta with `handoff` and feeds the sheet's share here as moves.

import 'physics.dart';
import 'projection.dart';
import 'rubber_band.dart';
import 'spring.dart';

// The sheet's gesture state machine: a reducer, `next(state, event, config)`
// returns the next state and a list of effects, which a driver executes. No
// Flutter, no timers. Extents are px from the attached edge, times are ms on
// the input clock, and the finger's `y` is its position along the sheet's
// axis, growing toward the attached edge (down for a bottom sheet). `x` is
// across the axis.

/// A resolved snap point as the machine knows it.
typedef SheetSnap = ({String id, double extent});

final class SheetConfig {
  const SheetConfig({
    required this.snapPoints,
    required this.dimension,
    required this.dismissible,
    required this.physics,
    this.expandOnScroll = true,
  });

  /// Resting extents, ascending, in px. 0 (dismissed) is implied.
  final List<SheetSnap> snapPoints;

  /// The rubber band's dimension: the container's size on the axis, in px.
  final double dimension;

  /// Whether a swipe can close the sheet.
  final bool dismissible;

  /// Whether dragging up on scrollable content first expands the sheet.
  final bool expandOnScroll;
  final SheetPhysics physics;
}

enum SheetPointer { touch, mouse, pen }

/// Why a sheet moved to a snap point.
enum SheetSnapReason { swipe, contentResize, imperative }

sealed class SheetEvent {
  const SheetEvent();
}

final class SheetDown extends SheetEvent {
  const SheetDown({required this.time, required this.x, required this.y, required this.pointer});
  final double time, x, y;
  final SheetPointer pointer;
}

final class SheetMove extends SheetEvent {
  const SheetMove({required this.time, required this.x, required this.y});
  final double time, x, y;
}

/// [velocity] is the finger's, along y, in px/ms.
final class SheetUp extends SheetEvent {
  const SheetUp({required this.time, required this.velocity});
  final double time, velocity;
}

final class SheetSettled extends SheetEvent {
  const SheetSettled();
}

/// Settle on a snap point, like a handle press, a controller or new geometry.
final class SheetSnapTo extends SheetEvent {
  const SheetSnapTo({required this.time, required this.id, required this.reason});
  final double time;
  final String id;
  final SheetSnapReason reason;
}

final class SheetClose extends SheetEvent {
  const SheetClose({required this.time});
  final double time;
}

/// A refused dismissal: a small push toward closing that springs back.
final class SheetNudge extends SheetEvent {
  const SheetNudge({required this.time});
  final double time;
}

sealed class SheetEffect {
  const SheetEffect();
}

/// Cancel any animation and show this extent.
final class MoveEffect extends SheetEffect {
  const MoveEffect(this.extent);
  final double extent;
  @override
  bool operator ==(Object other) => other is MoveEffect && other.extent == extent;
  @override
  int get hashCode => extent.hashCode;
  @override
  String toString() => 'move($extent)';
}

final class SettleEffect extends SheetEffect {
  const SettleEffect({
    required this.from,
    required this.to,
    required this.velocity,
    required this.response,
    required this.dampingRatio,
  });
  final double from, to, velocity, response, dampingRatio;
  @override
  String toString() => 'settle($from → $to, v $velocity, ζ $dampingRatio)';
}

final class SnapEffect extends SheetEffect {
  const SnapEffect(this.id, this.reason);
  final String id;
  final SheetSnapReason reason;
  @override
  bool operator ==(Object other) => other is SnapEffect && other.id == id && other.reason == reason;
  @override
  int get hashCode => Object.hash(id, reason);
  @override
  String toString() => 'snap($id, $reason)';
}

final class DismissEffect extends SheetEffect {
  const DismissEffect(this.reason);
  final SheetSnapReason reason;
  @override
  bool operator ==(Object other) => other is DismissEffect && other.reason == reason;
  @override
  int get hashCode => reason.hashCode;
  @override
  String toString() => 'dismiss($reason)';
}

final class AttemptDismissEffect extends SheetEffect {
  const AttemptDismissEffect();
  @override
  bool operator ==(Object other) => other is AttemptDismissEffect;
  @override
  int get hashCode => 0;
  @override
  String toString() => 'attempt-dismiss';
}

/// `restingIndex` is the snap point the sheet last rested on, -1 when closed.
sealed class SheetState {
  const SheetState(this.extent, this.restingIndex);
  final double extent;
  final int restingIndex;
}

final class SheetIdle extends SheetState {
  const SheetIdle(super.extent, super.restingIndex);
  @override
  String toString() => 'idle($extent, $restingIndex)';
}

final class SheetPending extends SheetState {
  const SheetPending(
    super.extent,
    super.restingIndex, {
    required this.originX,
    required this.originY,
    required this.slop,
  });
  final double originX, originY, slop;
}

final class SheetDragging extends SheetState {
  const SheetDragging(
    super.extent,
    super.restingIndex, {
    required this.anchorY,
    required this.anchorExtent,
    required this.lastY,
  });

  /// The finger's y when [anchorExtent] was shown 1:1.
  final double anchorY;

  /// The unconstrained extent at [anchorY], before the rubber band.
  final double anchorExtent;
  final double lastY;

  SheetDragging copyWith({double? extent, double? lastY}) => SheetDragging(
    extent ?? this.extent,
    restingIndex,
    anchorY: anchorY,
    anchorExtent: anchorExtent,
    lastY: lastY ?? this.lastY,
  );
  @override
  String toString() => 'dragging($extent)';
}

final class SheetSettling extends SheetState {
  const SheetSettling(
    super.extent,
    super.restingIndex, {
    required this.targetIndex,
    required this.from,
    required this.to,
    required this.velocity,
    required this.response,
    required this.dampingRatio,
    required this.startTime,
  });

  /// The snap point it settles on, -1 for dismissal.
  final int targetIndex;
  final double from, to, velocity, response, dampingRatio, startTime;
  @override
  String toString() => 'settling($from → $to)';
}

typedef SheetStep = ({SheetState state, List<SheetEffect> effects});

const _none = <SheetEffect>[];

// The velocity, in px/ms toward closing, that a refused dismissal starts with.
// With the iOS spring it dips about 20px and comes back.
const _nudgeVelocity = 1.0;

SheetState initialState(double extent, int restingIndex) => SheetIdle(extent, restingIndex);

SheetStep next(SheetState state, SheetEvent event, SheetConfig config) => switch (event) {
  SheetDown() => _onDown(state, event, config),
  SheetMove() => _onMove(state, event, config),
  SheetUp() => _onUp(state, event, config),
  SheetSettled() => _onSettled(state),
  SheetSnapTo() => _onSnapTo(state, event, config),
  SheetNudge() => _onNudge(state, event, config),
  SheetClose() => _settleTo(
    state,
    config,
    targetIndex: -1,
    motion: currentMotion(state, event.time),
    time: event.time,
    reason: SheetSnapReason.imperative,
    outcome: const DismissEffect(SheetSnapReason.imperative),
  ),
};

/// The extent and velocity (px/ms) of a settling sheet at [time], or its
/// resting extent.
({double extent, double velocity}) currentMotion(SheetState state, double time) {
  if (state is! SheetSettling) return (extent: state.extent, velocity: 0);
  final solver = solveSpring(state.response, state.dampingRatio, state.from - state.to, state.velocity);
  // A settle can be scheduled to start a little later. Until then it's where it starts.
  final elapsed = time - state.startTime < 0 ? 0.0 : time - state.startTime;
  return (extent: state.to + solver.position(elapsed), velocity: solver.velocity(elapsed));
}

SheetStep _onDown(SheetState state, SheetDown event, SheetConfig config) {
  final slop = event.pointer == SheetPointer.mouse ? config.physics.mouseSlop : config.physics.touchSlop;
  if (state is SheetIdle && state.restingIndex >= 0) {
    return (
      state: SheetPending(state.extent, state.restingIndex, originX: event.x, originY: event.y, slop: slop),
      effects: _none,
    );
  }
  if (state is! SheetSettling) return (state: state, effects: _none);
  // A touch during a settle catches the sheet where the spring is now and
  // drags from there with no slop.
  final extent = currentMotion(state, event.time).extent;
  return (
    state: SheetDragging(
      extent,
      state.restingIndex,
      anchorY: event.y,
      anchorExtent: _unconstrainExtent(extent, config),
      lastY: event.y,
    ),
    effects: [MoveEffect(extent)],
  );
}

SheetStep _onMove(SheetState state, SheetMove event, SheetConfig config) => switch (state) {
  SheetPending() => _leavePending(state, event, config),
  SheetDragging() => _drag(state, event, config),
  _ => (state: state, effects: _none),
};

SheetStep _leavePending(SheetPending state, SheetMove event, SheetConfig config) {
  final dx = event.x - state.originX;
  final dy = event.y - state.originY;
  if ((dx.abs() > dy.abs() ? dx.abs() : dy.abs()) < state.slop) return (state: state, effects: _none);
  // Off-axis moves belong to the page, so a horizontal carousel keeps working.
  if (dx.abs() > dy.abs()) return (state: initialState(state.extent, state.restingIndex), effects: _none);
  // Anchor where the finger crossed the slop, not where this sample landed,
  // so the sheet trails the finger by exactly the slop at any input rate.
  final dragging = startDragging(state, state.originY + dy.sign * state.slop).copyWith(lastY: event.y);
  final extent = _constrainExtent(dragging.anchorExtent + (dragging.anchorY - event.y), config);
  return (state: dragging.copyWith(extent: extent), effects: [MoveEffect(extent)]);
}

SheetDragging startDragging(SheetState state, double y) =>
    SheetDragging(state.extent, state.restingIndex, anchorY: y, anchorExtent: state.extent, lastY: y);

SheetStep _drag(SheetDragging state, SheetMove event, SheetConfig config) {
  final fingerExtent = state.anchorExtent + (state.anchorY - event.y);
  final extent = _constrainExtent(fingerExtent, config);
  return (state: state.copyWith(extent: extent, lastY: event.y), effects: [MoveEffect(extent)]);
}

SheetStep _onUp(SheetState state, SheetUp event, SheetConfig config) {
  if (state is SheetPending) return (state: initialState(state.extent, state.restingIndex), effects: _none);
  if (state is! SheetDragging) return (state: state, effects: _none);
  final velocity = -event.velocity * _bandSlope(state.extent, config);
  final candidates = [0.0, ...snapExtents(config)];
  final physics = config.physics;
  int choose(double extent, double velocity) => chooseSnapTarget(
    extent: extent,
    velocity: velocity,
    candidates: candidates,
    rate: physics.projectionRate,
    minFlingVelocity: physics.minFlingVelocity,
    skipSnapPoints: physics.skipSnapPoints,
  );
  final candidate = choose(state.extent, velocity);
  final motion = (extent: state.extent, velocity: velocity);
  if (config.dismissible) {
    if (candidate > 0) {
      return _settleTo(
        state,
        config,
        targetIndex: candidate - 1,
        motion: motion,
        time: event.time,
        reason: SheetSnapReason.swipe,
      );
    }
    return _settleTo(
      state,
      config,
      targetIndex: -1,
      motion: motion,
      time: event.time,
      reason: SheetSnapReason.swipe,
      outcome: const DismissEffect(SheetSnapReason.swipe),
    );
  }
  // The band hides how far the finger went, so a refused dismissal is judged
  // by the finger: released where it would have dismissed, it's an attempt.
  final fingerExtent = state.anchorExtent + (state.anchorY - state.lastY);
  final wouldDismiss = choose(fingerExtent, -event.velocity) == 0;
  final index = candidate - 1 > 0 ? candidate - 1 : 0;
  return _settleTo(
    state,
    config,
    targetIndex: wouldDismiss ? 0 : index,
    motion: motion,
    time: event.time,
    reason: SheetSnapReason.swipe,
    outcome: wouldDismiss ? const AttemptDismissEffect() : null,
  );
}

SheetStep _onSettled(SheetState state) {
  if (state is! SheetSettling) return (state: state, effects: _none);
  return (state: initialState(state.to, state.targetIndex), effects: _none);
}

SheetStep _onSnapTo(SheetState state, SheetSnapTo event, SheetConfig config) {
  final index = config.snapPoints.indexWhere((p) => p.id == event.id);
  if (index == -1 || state is SheetDragging) return (state: state, effects: _none);
  return _settleTo(
    state,
    config,
    targetIndex: index,
    motion: currentMotion(state, event.time),
    time: event.time,
    reason: event.reason,
  );
}

SheetStep _onNudge(SheetState state, SheetNudge event, SheetConfig config) {
  if (state is! SheetIdle || state.restingIndex < 0) return (state: state, effects: _none);
  return _settleTo(
    state,
    config,
    targetIndex: state.restingIndex,
    motion: (extent: state.extent, velocity: -_nudgeVelocity),
    time: event.time,
    reason: SheetSnapReason.imperative,
  );
}

SheetStep _settleTo(
  SheetState state,
  SheetConfig config, {
  required int targetIndex,
  required ({double extent, double velocity}) motion,
  required double time,
  required SheetSnapReason reason,
  SheetEffect? outcome,
}) {
  final physics = config.physics;
  final to = targetIndex < 0 ? 0.0 : config.snapPoints[targetIndex].extent;
  final hasMomentum = motion.velocity.abs() >= physics.minFlingVelocity;
  final dampingRatio = hasMomentum ? physics.momentumDampingRatio : physics.dampingRatio;
  final settling = SheetSettling(
    motion.extent,
    state.restingIndex,
    targetIndex: targetIndex,
    from: motion.extent,
    to: to,
    velocity: motion.velocity,
    response: physics.response,
    dampingRatio: dampingRatio,
    startTime: time,
  );
  final effects = <SheetEffect>[
    SettleEffect(
      from: motion.extent,
      to: to,
      velocity: motion.velocity,
      response: physics.response,
      dampingRatio: dampingRatio,
    ),
    if (targetIndex >= 0 && targetIndex != state.restingIndex) SnapEffect(config.snapPoints[targetIndex].id, reason),
    ?outcome,
  ];
  return (state: settling, effects: effects);
}

// The extent a finger at `fingerExtent` shows: 1:1 between the smallest and
// largest snap points, rubber-banded past the largest, and past the smallest
// when the sheet can't be dismissed.
double _constrainExtent(double fingerExtent, SheetConfig config) {
  final largest = largestExtent(config);
  final (:coefficient, :dimension) = _band(config);
  if (fingerExtent > largest) return largest + rubberBand(fingerExtent - largest, dimension, coefficient);
  if (config.dismissible) return fingerExtent < 0 ? 0 : fingerExtent;
  final smallest = config.snapPoints.first.extent;
  if (fingerExtent < smallest) return smallest - rubberBand(smallest - fingerExtent, dimension, coefficient);
  return fingerExtent;
}

double _unconstrainExtent(double extent, SheetConfig config) {
  final largest = largestExtent(config);
  final (:coefficient, :dimension) = _band(config);
  if (extent > largest) return largest + rubberBandInverse(extent - largest, dimension, coefficient);
  final smallest = config.snapPoints.first.extent;
  if (!config.dismissible && extent < smallest) {
    return smallest - rubberBandInverse(smallest - extent, dimension, coefficient);
  }
  return extent;
}

({double coefficient, double dimension}) _band(SheetConfig config) =>
    (coefficient: config.physics.rubberBand, dimension: config.physics.rubberBandDimension ?? config.dimension);

// Inside the band, the shown extent moves slower than the finger, so the
// spring starts with the finger's velocity scaled by the band's slope there.
double _bandSlope(double extent, SheetConfig config) {
  final (:coefficient, :dimension) = _band(config);
  final largest = largestExtent(config);
  final smallest = config.snapPoints.first.extent;
  final overshoot = extent > largest
      ? extent - largest
      : !config.dismissible && extent < smallest
      ? smallest - extent
      : 0.0;
  if (overshoot <= 0) return 1;
  return rubberBandSlope(rubberBandInverse(overshoot, dimension, coefficient), dimension, coefficient);
}

double largestExtent(SheetConfig config) => config.snapPoints.last.extent;

List<double> snapExtents(SheetConfig config) => [for (final p in config.snapPoints) p.extent];
