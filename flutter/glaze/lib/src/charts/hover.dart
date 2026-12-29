import 'dart:async';
import 'dart:math' as math;
import 'dart:ui' show Offset, Size;

import 'package:flutter/foundation.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/scheduler.dart';
import 'package:rill/rill.dart';

/// What happens when a touch scrub ends.
enum ChartRelease {
  /// Return to live / idle state on finger lift.
  clear,

  /// Keep the read datum locked until tapped again, tapped outside, or cleared.
  pin,
}

/// Optional handle letting a caller (e.g. a "back to live" readout button) clear a pinned datum.
class ChartPinController {
  VoidCallback? _onClear;

  void attach(VoidCallback onClear) => _onClear = onClear;

  void detach(VoidCallback onClear) {
    if (_onClear == onClear) _onClear = null;
  }

  void clear() => _onClear?.call();
}

/// Chart spring and settle constants ported from web Glaze's chart motion source.
abstract final class ChartMotion {
  // Glaze 2a8adfd9 src/motion/chart/springs.ts:11,14–18,21,30–34.
  static const crosshair = SpringDescription(mass: 1, stiffness: 300, damping: 30);
  static const tooltip = SpringDescription(mass: 1, stiffness: 100, damping: 20);
  static const series = SpringDescription(mass: 1, stiffness: 180, damping: 28);
  static const liveYTick = SpringDescription(mass: 1, stiffness: 180, damping: 24);
  // Glaze src/motion/chart/live-head-ease.ts:4,8 & src/charts/live-line/live-line-shell.tsx:44.
  static const double liveFrameMs = 1000 / 60;
  static const double liveLerpSpeed = 0.08;
  static const double liveSettle = 1e-3;
  // Glaze src/charts/live-line/live-frame-build.ts:55 (15% normal, 3% exaggerated; flat fallback 10 / 0.04).
  static const double liveDomainPadFraction = 0.15;
  static const double liveDomainExaggeratePadFraction = 0.03;
  static const double liveDomainFlatPad = 10;
  static const double liveDomainExaggerateFlatPad = 0.04;
  // Glaze src/motion/chart/spring-curve.ts:15–25, pixel and unit rest thresholds.
  static const pixels = Tolerance(distance: .5, velocity: 2);
  static const unit = Tolerance(distance: .005, velocity: .01);
}

/// A continuous, velocity-preserving spring axis driven by a single [Ticker].
///
/// Unlike restarting an [AnimationController] with `animateWith` on every pointer
/// event (which stops and restarts the ticker and resets elapsed time to zero
/// while the pointer moves continuously), [follow] retargets the active
/// [SpringSimulation] in place while the ticker keeps running.
class ChartSpringAxis implements ValueListenable<double> {
  ChartSpringAxis(
    TickerProvider vsync, {
    required this.spring,
    this.tolerance = ChartMotion.pixels,
    double initial = 0,
    String? name,
  }) : _signal = signal(initial, name: name),
       _target = initial {
    _ticker = vsync.createTicker(_onTick);
  }

  final SpringDescription spring;
  final Tolerance tolerance;

  final Signal<double> _signal;
  final List<VoidCallback> _listeners = [];
  late final Ticker _ticker;

  SpringSimulation? _sim;
  double _target;
  double _velocity = 0;
  Duration? _lastElapsed;
  Duration _simOrigin = Duration.zero;

  /// Reactive rill view for `ReactivePainter` and `Reactive` leaves.
  Readable<double> get readable => _signal;

  @override
  double get value => _signal.peek();

  /// Current spring target.
  double get target => _target;

  /// Whether the spring is actively ticking toward [target].
  bool get isAnimating => _ticker.isActive;

  @override
  void addListener(VoidCallback listener) => _listeners.add(listener);

  @override
  void removeListener(VoidCallback listener) => _listeners.remove(listener);

  void _write(double next) {
    if (_signal.peek() == next) return;
    _signal.value = next;
    if (_listeners.isEmpty) return;
    for (final listener in List<VoidCallback>.of(_listeners)) {
      listener();
    }
  }

  /// Travels toward [target] using [spring], or lands immediately when [snap] is true.
  void follow(double target, {required bool snap}) {
    if (snap) {
      if (_ticker.isActive) _ticker.stop();
      _sim = null;
      _lastElapsed = null;
      _velocity = 0;
      _target = target;
      _write(target);
      return;
    }
    final cur = _signal.peek();
    if (_target == target && (_ticker.isActive || (cur - target).abs() <= tolerance.distance)) {
      return;
    }
    _target = target;
    if ((cur - target).abs() <= tolerance.distance && _velocity.abs() <= tolerance.velocity) {
      if (_ticker.isActive) _ticker.stop();
      _sim = null;
      _lastElapsed = null;
      _velocity = 0;
      _write(target);
      return;
    }
    _sim = SpringSimulation(spring, cur, target, _velocity, tolerance: tolerance, snapToEnd: true);
    if (_ticker.isActive) {
      // Preserve the running ticker so the next frame integrates over the full
      // frame delta instead of resetting Ticker._startTime to null.
      _simOrigin = _lastElapsed ?? Duration.zero;
    } else {
      _lastElapsed = null;
      _simOrigin = Duration.zero;
      unawaited(_ticker.start());
    }
  }

  /// Halts any in-flight spring at its current value.
  void stop() {
    if (_ticker.isActive) _ticker.stop();
    _sim = null;
    _lastElapsed = null;
    _velocity = 0;
  }

  void _onTick(Duration elapsed) {
    final sim = _sim;
    if (sim == null) {
      _ticker.stop();
      _lastElapsed = null;
      return;
    }
    _lastElapsed = elapsed;
    final t = (elapsed - _simOrigin).inMicroseconds / Duration.microsecondsPerSecond;
    if (t <= 0) return;
    if (sim.isDone(t)) {
      _ticker.stop();
      _sim = null;
      _lastElapsed = null;
      _velocity = 0;
      _write(_target);
      return;
    }
    _velocity = sim.dx(t);
    _write(sim.x(t));
  }

  void dispose() {
    _ticker.dispose();
    _listeners.clear();
  }
}

/// Positions a floating tooltip [panel] beside [anchor] inside [bounds],
/// flipping to the opposite side when space runs out and clamping inside [bounds].
Offset placeTooltip(Offset anchor, Size panel, Size bounds, {double gap = 8}) {
  double fit(double p, double length, double limit) {
    final after = p + gap;
    final proposed = after + length <= limit ? after : p - gap - length;
    return proposed.clamp(0, math.max(0.0, limit - length)).toDouble();
  }

  return Offset(fit(anchor.dx, panel.width, bounds.width), fit(anchor.dy, panel.height, bounds.height));
}
