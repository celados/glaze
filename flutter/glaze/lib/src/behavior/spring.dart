// Ported from vercel-labs/ui packages/core/src/foundation/motion/spring.ts
// at b4dbe88209ecf4dc555225f630268095f510ad49 (Apache-2.0, see NOTICE).
// Not ported: springLinearEasing (a CSS `linear()` string for WAAPI).

import 'dart:math' as math;

/// A damped spring from [displacement] px away from its target with an initial
/// velocity in px/ms, parameterized like SwiftUI: `response` is the period of
/// the undamped oscillation in seconds, `dampingRatio` 1 for no bounce, below
/// 1 to bounce. [position] and [velocity] at `t` ms allocate nothing, so a
/// frame loop samples it freely.
///
/// Unlike `GlazeSpring` (time-defined, no velocity, for state transitions),
/// this one carries the release velocity of a fling.
sealed class SpringSolution {
  /// Displacement from the target at [t] ms.
  double position(double t);

  /// px/ms at [t] ms.
  double velocity(double t);
}

/// Solves x'' = −ω²x − 2ζωx' for a start [displacement] (position − target)
/// and [velocity] (px/ms).
SpringSolution solveSpring(double response, double dampingRatio, double displacement, double velocity) {
  final omega = (2 * math.pi) / (response * 1000);
  if ((dampingRatio - 1).abs() < 1e-6) return _Critical(omega, displacement, velocity);
  if (dampingRatio < 1) return _Under(omega, dampingRatio, displacement, velocity);
  return _Over(omega, dampingRatio, displacement, velocity);
}

final class _Under extends SpringSolution {
  _Under(double omega, double zeta, this.x0, double v0)
    : decay = zeta * omega,
      damped = omega * math.sqrt(1 - zeta * zeta) {
    b = (v0 + decay * x0) / damped;
  }
  final double x0, decay, damped;
  late final double b;

  @override
  double position(double t) => math.exp(-decay * t) * (x0 * math.cos(damped * t) + b * math.sin(damped * t));

  @override
  double velocity(double t) {
    final cos = math.cos(damped * t), sin = math.sin(damped * t);
    return math.exp(-decay * t) * ((b * damped - decay * x0) * cos - (x0 * damped + decay * b) * sin);
  }
}

final class _Critical extends SpringSolution {
  _Critical(this.omega, this.x0, double v0) : b = v0 + omega * x0;
  final double omega, x0, b;

  @override
  double position(double t) => math.exp(-omega * t) * (x0 + b * t);

  @override
  double velocity(double t) => math.exp(-omega * t) * (b - omega * (x0 + b * t));
}

final class _Over extends SpringSolution {
  factory _Over(double omega, double zeta, double x0, double v0) {
    final root = math.sqrt(zeta * zeta - 1);
    final fast = -omega * (zeta + root), slow = -omega * (zeta - root);
    final slowWeight = (v0 - fast * x0) / (slow - fast);
    return _Over._(fast, slow, slowWeight, x0 - slowWeight);
  }
  _Over._(this.fast, this.slow, this.slowWeight, this.fastWeight);
  final double fast, slow, slowWeight, fastWeight;

  @override
  double position(double t) => slowWeight * math.exp(slow * t) + fastWeight * math.exp(fast * t);

  @override
  double velocity(double t) => slowWeight * slow * math.exp(slow * t) + fastWeight * fast * math.exp(fast * t);
}

/// The first time, in ms, when the spring is within [positionTolerance] px of
/// rest and slower than [velocityTolerance] px/ms. Checking both skips the
/// zero crossings of an underdamped spring, where it passes the target at
/// speed.
double settleTime(
  SpringSolution solver, {
  double positionTolerance = 0.5,
  double velocityTolerance = 0.02,
  double step = 1,
  double limit = 10000,
}) {
  for (var t = 0.0; t <= limit; t += step) {
    if (solver.position(t).abs() <= positionTolerance && solver.velocity(t).abs() <= velocityTolerance) return t;
  }
  return limit;
}
