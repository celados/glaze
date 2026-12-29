import 'dart:math' as math;

import 'package:flutter/animation.dart';

import '../tokens/tokens.g.dart';

/// motion.dev's duration-based spring (`{ type: 'spring', duration, bounce }`,
/// motion-dom `generators/spring.mjs`: `findSpring` and the closed-form
/// solutions), ported so a Flutter spring lands on the same curve as the web
/// motion for the same tier.
///
/// Time-defined springs ignore inherited velocity (motion does the same:
/// velocity from an interrupted animation would oscillate small ranges), so a
/// retarget starts from the current position at rest and the motion is one
/// progress curve 0 → 1 for every animated component.
final class GlazeSpring {
  GlazeSpring({required double duration, required double bounce}) {
    final d = duration.clamp(_minDuration, _maxDuration);
    settle = Duration(microseconds: (d * 1e6).round());
    final ratio = bounce < 0 ? 1 / math.max(1 + bounce, _minDamping) : math.max(1 - bounce, _minDamping);
    final double Function(double) envelope;
    final double Function(double) derivative;
    if (ratio < 1) {
      envelope = (double f) {
        final decay = f * ratio;
        final b = f * math.sqrt(1 - ratio * ratio);
        return _safeMin - (decay / b) * math.exp(-decay * d);
      };
      derivative = (double f) {
        final decay = f * ratio;
        final e = ratio * ratio * f * f * d;
        final ex = math.exp(-decay * d);
        final g = (f * f) * math.sqrt(1 - ratio * ratio);
        final factor = -envelope(f) + _safeMin > 0 ? -1 : 1;
        return (factor * -e * ex) / g;
      };
    } else {
      envelope = (double f) => -_safeMin + math.exp(-f * d) * (f * d + 1);
      derivative = (double f) => math.exp(-f * d) * (-f * d * d);
    }
    var critical = 5 / d;
    for (var i = 1; i < 12; i++) {
      critical = critical - envelope(critical) / derivative(critical);
    }
    final undamped = critical * _overdampedScale(ratio, critical * d);
    stiffness = undamped * undamped;
    damping = ratio * 2 * math.sqrt(stiffness);
    if (!stiffness.isFinite || stiffness <= 0 || !damping.isFinite) {
      stiffness = 100;
      damping = 10;
    }
    dampingRatio = damping / (2 * math.sqrt(stiffness));
    _omega = math.sqrt(stiffness);
  }

  /// The tier's enter spring.
  factory GlazeSpring.tier(GlazeMotionTier tier) =>
      _cache[tier] ??= GlazeSpring(duration: tier.duration, bounce: tier.bounce);
  static final _cache = <GlazeMotionTier, GlazeSpring>{};

  static const _safeMin = 0.001;
  static const _minDuration = 0.01;
  static const _maxDuration = 10.0;
  static const _minDamping = 0.05;

  late final double stiffness;
  late final double damping;
  late final double dampingRatio;
  late final double _omega;

  /// When the spring is done: a duration-resolved spring in motion is done at
  /// its `duration` and lands on the target (the web's CSS spring is the same
  /// curve sampled to the next 50ms, `<tier>SpringDuration`).
  late final Duration settle;

  static double _overdampedScale(double ratio, double criticalFreqTime) {
    if (!(ratio > 1)) return 1;
    final root = math.sqrt(ratio * ratio - 1);
    final slow = ratio - root, fast = ratio + root;
    final target = 2 * root * math.exp(-criticalFreqTime) * (1 + criticalFreqTime);
    var x = criticalFreqTime;
    for (var i = 1; i < 12; i++) {
      final f = fast * math.exp(-slow * x) - slow * math.exp(-fast * x) - target;
      final df = math.exp(-fast * x) - math.exp(-slow * x);
      x = x - f / df;
    }
    return x / criticalFreqTime;
  }

  /// Progress at [t] seconds, from 0 at rest toward 1.
  double at(double t) {
    if (t <= 0) return 0;
    final z = dampingRatio, w = _omega;
    if (z < 1) {
      final wd = w * math.sqrt(1 - z * z);
      final a = (z * w) / wd;
      return 1 - math.exp(-z * w * t) * (a * math.sin(wd * t) + math.cos(wd * t));
    }
    if (z == 1) return 1 - math.exp(-w * t) * (1 + w * t);
    final wd = w * math.sqrt(z * z - 1);
    final slow = z * w - wd, fast = z * w + wd;
    // Sum of two decaying exponentials (no overflow when heavily damped).
    final c1 = fast / (fast - slow), c2 = -slow / (fast - slow);
    return 1 - (c1 * math.exp(-slow * t) + c2 * math.exp(-fast * t));
  }

  /// The spring as a [Curve] over its [settle] time.
  Curve get curve => _SpringCurve(this);
}

class _SpringCurve extends Curve {
  const _SpringCurve(this.spring);
  final GlazeSpring spring;
  @override
  double transformInternal(double t) => spring.at(t * spring.settle.inMicroseconds / 1e6);
}

/// The exit tween's ease (motion's default `easeOut`).
const glazeEaseOut = Cubic(0, 0, 0.58, 1);

/// Tailwind's `ease` (`cubic-bezier(0.4, 0, 0.2, 1)`): the hover and press
/// color fades.
const glazeTailwindEase = Cubic(0.4, 0, 0.2, 1);

/// `cubic-bezier(0.23, 1, 0.32, 1)`: the button surface's press collapse.
const glazePressEase = Cubic(0.23, 1, 0.32, 1);

/// CSS `ease`.
const glazeCssEase = Cubic(0.25, 0.1, 0.25, 1);
