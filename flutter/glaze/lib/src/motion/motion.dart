import 'dart:ui' show Color, Rect, lerpDouble;

import 'package:flutter/physics.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';

import '../tokens/tokens.g.dart';
import 'spring.dart';

/// How a [GlazeMotion] travels to a new target.
sealed class GlazeTransition {
  const GlazeTransition();

  /// A tier's enter spring.
  const factory GlazeTransition.spring(GlazeMotionTier tier) = GlazeSpringTransition;

  /// A tier's exit tween (ease-out).
  const factory GlazeTransition.exit(GlazeMotionTier tier) = GlazeExitTransition;

  /// A CSS-like transition.
  const factory GlazeTransition.tween(Duration duration, [Curve curve]) = GlazeTweenTransition;

  /// A physics spring (motion's `{ type: 'spring', stiffness, damping, mass }`),
  /// e.g. the sidebar layout glide (`patterns/shared/presets.ts` layoutSpring).
  factory GlazeTransition.physics({required double stiffness, required double damping, double mass}) =
      GlazePhysicsTransition;

  /// The hover / press color fade (80ms, Tailwind's ease).
  static const fade = GlazeTweenTransition(GlazeMotionTokens.colorFade, glazeTailwindEase);

  /// No travel.
  static const instant = GlazeTweenTransition(Duration.zero);

  Duration get duration;
  double transform(double t);
}

final class GlazeSpringTransition extends GlazeTransition {
  const GlazeSpringTransition(this.tier);
  final GlazeMotionTier tier;
  GlazeSpring get _spring => GlazeSpring.tier(tier);
  @override
  Duration get duration => _spring.settle;
  @override
  double transform(double t) => t >= 1 ? 1 : _spring.at(t * duration.inMicroseconds / 1e6);
}

final class GlazeExitTransition extends GlazeTransition {
  const GlazeExitTransition(this.tier);
  final GlazeMotionTier tier;
  @override
  Duration get duration => Duration(microseconds: (tier.exit * 1e6).round());
  @override
  double transform(double t) => glazeEaseOut.transform(t.clamp(0, 1));
}

final class GlazePhysicsTransition extends GlazeTransition {
  GlazePhysicsTransition({required double stiffness, required double damping, double mass = 1})
    : _sim = SpringSimulation(
        SpringDescription(mass: mass, stiffness: stiffness, damping: damping),
        0,
        1,
        0,
        // motion's granular rest thresholds for a 0 → 1 range.
        tolerance: const Tolerance(distance: 0.005, velocity: 0.01),
      ) {
    var t = 0.0;
    while (!_sim.isDone(t) && t < 10) {
      t += 0.01;
    }
    duration = Duration(microseconds: (t * 1e6).round());
  }

  final SpringSimulation _sim;
  @override
  late final Duration duration;
  @override
  double transform(double t) => t >= 1 ? 1 : _sim.x(t * duration.inMicroseconds / 1e6);
}

final class GlazeTweenTransition extends GlazeTransition {
  const GlazeTweenTransition(this.duration, [this.curve = Curves.linear]);
  @override
  final Duration duration;
  final Curve curve;
  @override
  double transform(double t) => curve.transform(t.clamp(0, 1));
}

/// Whether the platform asks for reduced motion (`prefers-reduced-motion`).
/// Travel (springs, slides, scale) then lands at once; color fades stay.
bool glazeReducedMotion(BuildContext context) => MediaQuery.maybeDisableAnimationsOf(context) ?? false;

/// One animated value, published as a rill [Readable] so the leaf that paints
/// it (a [ReactivePainter], a small [Reactive]) is the only thing that wakes.
///
/// Driven by a [Ticker] from the owning State's vsync only while it travels:
/// at rest there is no ticker and no frame. A retarget starts from the current
/// value (time-defined springs carry no velocity, as in motion). Never loops:
/// looping motion reads rill's shared `Clock.phase`.
final class GlazeMotion<T> {
  GlazeMotion(TickerProvider vsync, T initial, {required this.lerp, String? name})
    : _value = signal(initial, name: name),
      _from = initial,
      _target = initial {
    _ticker = vsync.createTicker(_tick);
  }

  /// Interpolates between two values.
  final T Function(T a, T b, double t) lerp;

  final Signal<T> _value;
  late final Ticker _ticker;
  T _from;
  T _target;
  GlazeTransition _transition = GlazeTransition.instant;
  // The frame time it started at (SchedulerBinding's system frame clock).
  Duration? _startedAt;

  /// The current value.
  Readable<T> get value => _value;

  /// Where it is going (or rests).
  T get target => _target;

  bool get isAnimating => _ticker.isActive;

  /// Travel to [target]. A [GlazeTransition] with zero duration, or [reduced],
  /// jumps.
  ///
  /// [onEnd] runs once when it lands on [target] (not when retargeted first).
  void animateTo(T target, GlazeTransition transition, {bool reduced = false, VoidCallback? onEnd}) {
    if (target == _target && (_ticker.isActive || _value.peek() == target)) {
      if (onEnd != null) _ticker.isActive ? _onEnd = onEnd : onEnd();
      return;
    }
    _target = target;
    _onEnd = onEnd;
    if (reduced || transition.duration == Duration.zero) {
      jumpTo(target);
      return;
    }
    _from = _value.peek();
    _transition = transition;
    // Requested inside a frame (an effect after layout, a post-frame
    // callback): it started at that frame, so the next frame already shows
    // progress. Requested between frames (an input event): the next frame
    // is its start.
    final scheduler = SchedulerBinding.instance;
    _startedAt = scheduler.schedulerPhase == SchedulerPhase.idle ? null : scheduler.currentSystemFrameTimeStamp;
    if (!_ticker.isActive) _ticker.start();
  }

  /// Set without travel.
  void jumpTo(T value) {
    _target = value;
    if (_ticker.isActive) _ticker.stop();
    _value.value = value;
    _finish();
  }

  VoidCallback? _onEnd;
  void _finish() {
    final end = _onEnd;
    _onEnd = null;
    end?.call();
  }

  void _tick(Duration _) {
    final now = SchedulerBinding.instance.currentSystemFrameTimeStamp;
    final start = _startedAt ??= now;
    final total = _transition.duration.inMicroseconds;
    final t = total == 0 ? 1.0 : (now - start).inMicroseconds / total;
    if (t >= 1) {
      _ticker.stop();
      _value.value = _target;
      _finish();
      return;
    }
    _value.value = lerp(_from, _target, _transition.transform(t));
  }

  void dispose() => _ticker.dispose();
}

/// Lerps for the common types.
abstract final class GlazeLerp {
  static double number(double a, double b, double t) => lerpDouble(a, b, t)!;
  static Color color(Color a, Color b, double t) => Color.lerp(a, b, t)!;
  static Rect rect(Rect a, Rect b, double t) => Rect.lerp(a, b, t)!;
  static Rect? nullableRect(Rect? a, Rect? b, double t) => Rect.lerp(a ?? b, b ?? a, t);
}

/// Shorthands.
extension GlazeMotionFactories on TickerProvider {
  GlazeMotion<double> motionDouble(double initial, {String? name}) =>
      GlazeMotion(this, initial, lerp: GlazeLerp.number, name: name);
  GlazeMotion<Color> motionColor(Color initial, {String? name}) =>
      GlazeMotion(this, initial, lerp: GlazeLerp.color, name: name);
  GlazeMotion<Rect> motionRect(Rect initial, {String? name}) =>
      GlazeMotion(this, initial, lerp: GlazeLerp.rect, name: name);
}
