import 'dart:math' as math;

import 'package:flutter/gestures.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter/services.dart' show HardwareKeyboard, LogicalKeyboardKey;
import 'package:flutter/widgets.dart';

import '../motion/motion.dart';

/// Glaze's scroll behavior: a mouse wheel glides to where it points instead
/// of stepping (the web's `SmoothScroll`, patterns/effects/smooth-scroll,
/// which is Lenis with `lerp: 0.1`).
///
/// [GlazeTheme] installs it at its root, so every [Scrollable] below gets the
/// glide without being wired in. It works through the chrome hook that every
/// `Scrollable` calls on its [ScrollConfiguration]'s behavior
/// ([buildOverscrollIndicator], with the scrollable's own controller and axis
/// in `details`): the behavior wraps the scrollable in a [GlazeSmoothWheel].
/// Nothing is tied to a [ScrollPosition] class, so a custom position (the
/// message scroller's) keeps its own hooks: the glide drives it through
/// [ScrollPosition.pointerScroll], the call a native wheel tick makes.
///
/// Only discrete mouse-wheel [PointerScrollEvent]s are smoothed. Trackpad
/// pan-zoom and its platform momentum, keyboard, [ScrollController.animateTo]
/// and `jumpTo`, drag and scrollbar drag are Flutter's own. Reduced motion
/// (`MediaQuery.disableAnimations`) scrolls instantly.
///
/// A copy made with `ScrollConfiguration.of(context).copyWith(overscroll:
/// false)` skips the chrome hook (Flutter's rule for that flag): wrap such a
/// scrollable in [GlazeSmoothWheel] yourself.
class GlazeScrollBehavior extends ScrollBehavior {
  const GlazeScrollBehavior({this.smoothWheel = true, this.wheelLerp = 0.1, this.wheelMultiplier = 1});

  /// Glide the mouse wheel. False leaves Flutter's stepping wheel.
  final bool smoothWheel;

  /// The share of the remaining distance covered per 60 Hz frame (Lenis's
  /// `lerp`). Smaller is longer and softer.
  final double wheelLerp;

  /// Scales each wheel tick (Lenis's `wheelMultiplier`).
  final double wheelMultiplier;

  @override
  Widget buildOverscrollIndicator(BuildContext context, Widget child, ScrollableDetails details) {
    final inner = super.buildOverscrollIndicator(context, child, details);
    if (!smoothWheel) return inner;
    return GlazeSmoothWheel(
      controller: details.controller,
      axisDirection: details.direction,
      lerp: wheelLerp,
      multiplier: wheelMultiplier,
      axisModifiers: pointerAxisModifiers,
      child: inner,
    );
  }
}

/// Makes the mouse wheel glide for the one scrollable below it, whose
/// [controller] and [axisDirection] it is given. Normally added by
/// [GlazeScrollBehavior]; use it directly where the behavior's hook is
/// bypassed.
///
/// A wheel tick sets a target (the previous target, if a glide is running, plus
/// the tick: ticks accumulate, never queue, clamped to the extents) and a
/// ticker moves the position toward it with [lerp], as [ScrollPosition.pointerScroll]
/// steps. The per-frame work is the position's own: no widget rebuilds. The
/// glide gives way at once to anything else that moves the position (a drag,
/// keys, `jumpTo`, `animateTo`, a scrollbar), and its ticker belongs to this
/// widget's state, so disposing it mid-glide stops it.
///
/// A layout correction is not such a move: a lazy list that measures a
/// message above the view shifts the offset by the error (the viewport's
/// `correctBy`) so the content stays put. The glide carries the shift and
/// goes on; stopping there would cut it short mid-scroll. Corrections are
/// told apart by not notifying the position's listeners, which every other
/// move does.
///
/// Ticks of other devices than a mouse are left to Flutter, as is every tick
/// under reduced motion.
class GlazeSmoothWheel extends StatefulWidget {
  const GlazeSmoothWheel({
    super.key,
    required this.controller,
    required this.axisDirection,
    required this.child,
    this.lerp = 0.1,
    this.multiplier = 1,
    this.axisModifiers = const <LogicalKeyboardKey>{},
  });

  /// The scrollable's controller (the effective one, from `ScrollableDetails`).
  final ScrollController? controller;
  final AxisDirection axisDirection;
  final Widget child;

  /// Share of the remaining distance covered per 60 Hz frame; frame-rate
  /// independent.
  final double lerp;
  final double multiplier;

  /// Keys that flip a mouse wheel to the other axis (Shift), as
  /// [ScrollBehavior.pointerAxisModifiers].
  final Set<LogicalKeyboardKey> axisModifiers;

  @override
  State<GlazeSmoothWheel> createState() => _GlazeSmoothWheelState();
}

class _GlazeSmoothWheelState extends State<GlazeSmoothWheel> with SingleTickerProviderStateMixin {
  late final Ticker _ticker = createTicker(_tick);
  bool _reduced = false;
  double _target = 0;
  // Where the position was after our last write: a different value means
  // something else moved it.
  double _expected = 0;
  Duration? _last;
  // The position the glide listens to, and whether a notified move that was
  // not our own write happened since the last frame.
  ScrollPosition? _watched;
  bool _writing = false;
  bool _movedByOther = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final reduced = glazeReducedMotion(context);
    _reduced = reduced;
    if (reduced && _ticker.isActive) _finish();
  }

  @override
  void dispose() {
    _unwatch();
    _ticker.dispose();
    super.dispose();
  }

  void _watch(ScrollPosition p) {
    if (identical(_watched, p)) return;
    _unwatch();
    _watched = p..addListener(_moved);
  }

  void _unwatch() {
    _watched?.removeListener(_moved);
    _watched = null;
  }

  void _moved() {
    if (!_writing) _movedByOther = true;
  }

  void _stopGlide() {
    _ticker.stop();
    _unwatch();
  }

  // A glide's step: our own write, not someone else's move.
  void _write(ScrollPosition p, double delta) {
    _writing = true;
    try {
      p.pointerScroll(delta);
    } finally {
      _writing = false;
    }
  }

  ScrollPosition? get _position {
    final positions = widget.controller?.positions;
    if (positions == null) return null;
    final mine = [
      for (final p in positions)
        if (p.hasPixels && p.hasContentDimensions && p.axisDirection == widget.axisDirection) p,
    ];
    return mine.length == 1 ? mine.single : null;
  }

  double _clamp(ScrollPosition p, double v) => v.clamp(p.minScrollExtent, p.maxScrollExtent);

  /// A wheel tick the gate saw: the delta along the scrollable's axis, or
  /// null when this tick is not ours (not a mouse, reduced motion, no
  /// position, nothing along this axis). Whether it moves anything is
  /// [_moves]'s question.
  double? _delta(PointerScrollEvent event) {
    if (_reduced || event.kind != PointerDeviceKind.mouse) return null;
    final p = _position;
    if (p == null) return null;
    final base = axisDirectionToAxis(widget.axisDirection);
    final flip = HardwareKeyboard.instance.logicalKeysPressed.any(widget.axisModifiers.contains);
    final axis = flip ? flipAxis(base) : base;
    var delta = axis == Axis.horizontal ? event.scrollDelta.dx : event.scrollDelta.dy;
    if (axisDirectionIsReversed(widget.axisDirection)) delta = -delta;
    delta *= widget.multiplier;
    if (delta == 0) return null;
    return delta;
  }

  /// Whether [delta] moves the glide's target (false at the end it points
  /// past, counting the distance a running glide has still to go).
  bool _moves(double delta) {
    final p = _position;
    if (p == null) return false;
    final from = _ticker.isActive ? _target : p.pixels;
    return _clamp(p, from + delta) != from;
  }

  void _apply(double delta) {
    final p = _position;
    if (p == null) return;
    // Something else is moving it (an animateTo, a ballistic): a wheel takes
    // over as it does natively.
    if (!_ticker.isActive && p.isScrollingNotifier.value) p.pointerScroll(0);
    final from = _ticker.isActive ? _target : p.pixels;
    _target = _clamp(p, from + delta);
    _expected = p.pixels;
    if (_ticker.isActive || (_target - p.pixels).abs() < 0.01) return;
    _last = null;
    _movedByOther = false;
    _watch(p);
    _ticker.start();
  }

  void _finish() {
    _stopGlide();
    final p = _position;
    if (p != null && (p.pixels - _expected).abs() <= 0.5) {
      final rest = _clamp(p, _target) - p.pixels;
      if (rest != 0) _write(p, rest);
    }
  }

  void _tick(Duration elapsed) {
    final p = _position;
    // Gone, or moved by something else (drag, keys, jumpTo, animateTo,
    // scrollbar): the glide is over.
    if (p == null || !identical(p, _watched) || _movedByOther || p.isScrollingNotifier.value) {
      _stopGlide();
      return;
    }
    // Moved without a notification: a layout correction. The content stayed
    // where it was on screen; so does the glide's remaining distance.
    final shift = p.pixels - _expected;
    if (shift.abs() > 0.5) {
      _target += shift;
      _expected = p.pixels;
    }
    final seconds = _last == null ? 1 / 60 : (elapsed - _last!).inMicroseconds / Duration.microsecondsPerSecond;
    _last = elapsed;
    final target = _clamp(p, _target);
    final remaining = target - p.pixels;
    if (remaining.abs() < 0.5) {
      if (remaining != 0) _write(p, remaining);
      _stopGlide();
      return;
    }
    final k = 1 - math.pow(1 - widget.lerp, math.min(seconds, 0.1) * 60);
    _write(p, remaining * k);
    _expected = p.pixels;
  }

  @override
  Widget build(BuildContext context) => _WheelGate(state: this, child: widget.child);
}

// The wheel ticks offered for the event being dispatched, outermost gate
// first. The deepest one that can scroll takes it (as a nested scroll view
// does natively).
final _offers = <(_GlazeSmoothWheelState, double)>[];
int? _offersStamp;

// Wheel latching, as browsers do: a run of ticks belongs to the scrollable
// that took its first tick, until the wheel rests for [_latchRest]. Without
// it a fast spin chains to the page while the inner glide is still running
// (its target reached the end before its position did), and both move at
// once. After a rest, a tick at the inner end goes to the scrollable around
// it.
_GlazeSmoothWheelState? _latched;
Duration? _latchedAt;
const _latchRest = Duration(milliseconds: 500);

bool _holds(_GlazeSmoothWheelState gate, Duration now) =>
    identical(gate, _latched) && gate.mounted && _latchedAt != null && now - _latchedAt! <= _latchRest;

void _offer(_GlazeSmoothWheelState gate, PointerScrollEvent event) {
  final delta = gate._delta(event);
  if (delta == null) return;
  // Register only for a tick a gate will take (it moves, or the run is this
  // gate's), so a tick no gate takes stays with Flutter's own handlers.
  if (!gate._moves(delta) && !_holds(gate, event.timeStamp)) return;
  final stamp = event.timeStamp.inMicroseconds;
  if (_offersStamp != stamp || _offers.isEmpty) {
    _offers.clear();
    _offersStamp = stamp;
    GestureBinding.instance.pointerSignalResolver.register(event, _resolve);
  }
  _offers.add((gate, delta));
}

void _resolve(PointerSignalEvent event) {
  final offers = List.of(_offers);
  _offers.clear();
  final now = event.timeStamp;
  // The run's scrollable keeps it, moving or not (at its end the tick is
  // spent, not passed on).
  for (final (gate, delta) in offers) {
    if (!_holds(gate, now)) continue;
    _latchedAt = now;
    if (gate._moves(delta)) gate._apply(delta);
    (event as PointerScrollEvent).respond(allowPlatformDefault: false);
    return;
  }
  for (final (gate, delta) in offers.reversed) {
    if (!gate.mounted || !gate._moves(delta)) continue;
    _latched = gate;
    _latchedAt = now;
    gate._apply(delta);
    (event as PointerScrollEvent).respond(allowPlatformDefault: false);
    return;
  }
}

/// Sits before the scrollable's own pointer listener in hit-test order (the
/// scrollable registers its wheel handler with the signal resolver on the
/// first listener that sees the event; the first registration wins), so the
/// glide registers first and Flutter's stepping handler never runs for a tick
/// this gate takes. It is transparent: it hits exactly where its child does.
class _WheelGate extends SingleChildRenderObjectWidget {
  const _WheelGate({required this.state, super.child});
  final _GlazeSmoothWheelState state;

  @override
  RenderObject createRenderObject(BuildContext context) => _RenderWheelGate(state);

  @override
  void updateRenderObject(BuildContext context, _RenderWheelGate renderObject) => renderObject.state = state;
}

class _RenderWheelGate extends RenderProxyBox {
  _RenderWheelGate(this.state);
  _GlazeSmoothWheelState state;
  bool _childHit = false;

  @override
  bool hitTest(BoxHitTestResult result, {required Offset position}) {
    if (!size.contains(position)) return false;
    // Added before the children's entries: dispatch walks the path in order.
    result.add(BoxHitTestEntry(this, position));
    return _childHit = hitTestChildren(result, position: position);
  }

  @override
  void handleEvent(PointerEvent event, HitTestEntry entry) {
    if (event is PointerScrollEvent && _childHit) _offer(state, event);
  }
}
