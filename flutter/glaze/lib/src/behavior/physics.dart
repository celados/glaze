// Ported from vercel-labs/ui packages/core/src/foundation/motion/physics.ts
// at b4dbe88209ecf4dc555225f630268095f510ad49 (Apache-2.0, see NOTICE).
// Not ported: `dim` (the browser theme color).

/// The numbers behind a sheet's motion. Units are UI SDK's: seconds for the
/// response, px, ms and px/ms. Flutter's px/s converts once where a release
/// enters the machine.
final class SheetPhysics {
  const SheetPhysics({
    required this.response,
    required this.dampingRatio,
    required this.momentumDampingRatio,
    required this.projectionRate,
    required this.minFlingVelocity,
    required this.skipSnapPoints,
    required this.rubberBand,
    required this.rubberBandDimension,
    required this.touchSlop,
    required this.mouseSlop,
    required this.velocityHorizon,
  });

  /// Spring period in seconds, for releases without momentum and programmatic moves.
  final double response;

  /// Damping ratio for releases without momentum. 1 never overshoots.
  final double dampingRatio;

  /// Damping ratio once a release carries momentum, which lets it overshoot a little.
  final double momentumDampingRatio;

  /// Per-millisecond deceleration used to project where a fling would stop.
  final double projectionRate;

  /// Below this speed, in px/ms, a release settles on the nearest snap point.
  final double minFlingVelocity;

  /// Whether a fast fling can pass over snap points.
  final bool skipSnapPoints;

  /// The rubber band's coefficient, past the largest snap point or a refused dismissal.
  final double rubberBand;

  /// The most the rubber band can stretch, in px, or null for the container's size.
  final double? rubberBandDimension;

  /// Travel, in px, before a touch or pen drag moves the sheet.
  final double touchSlop;

  /// Travel, in px, before a mouse drag moves the sheet.
  final double mouseSlop;

  /// How far back, in ms, the release velocity looks at input samples.
  final double velocityHorizon;

  /// Fitted to iOS 26.5 system sheets recorded frame by frame in the simulator.
  static const ios = SheetPhysics(
    response: 0.34,
    dampingRatio: 1,
    momentumDampingRatio: 0.88,
    projectionRate: 0.99,
    minFlingVelocity: 0.5,
    skipSnapPoints: true,
    // UIKit's sheet band stops near 23pt: d 24, c 1.9 fit the recording.
    rubberBand: 1.9,
    rubberBandDimension: 24,
    touchSlop: 8,
    mouseSlop: 4,
    velocityHorizon: 70,
  );

  SheetPhysics copyWith({
    double? response,
    double? dampingRatio,
    double? momentumDampingRatio,
    double? projectionRate,
    double? minFlingVelocity,
    bool? skipSnapPoints,
    double? rubberBand,
    double? Function()? rubberBandDimension,
    double? touchSlop,
    double? mouseSlop,
    double? velocityHorizon,
  }) => SheetPhysics(
    response: response ?? this.response,
    dampingRatio: dampingRatio ?? this.dampingRatio,
    momentumDampingRatio: momentumDampingRatio ?? this.momentumDampingRatio,
    projectionRate: projectionRate ?? this.projectionRate,
    minFlingVelocity: minFlingVelocity ?? this.minFlingVelocity,
    skipSnapPoints: skipSnapPoints ?? this.skipSnapPoints,
    rubberBand: rubberBand ?? this.rubberBand,
    rubberBandDimension: rubberBandDimension != null ? rubberBandDimension() : this.rubberBandDimension,
    touchSlop: touchSlop ?? this.touchSlop,
    mouseSlop: mouseSlop ?? this.mouseSlop,
    velocityHorizon: velocityHorizon ?? this.velocityHorizon,
  );
}
