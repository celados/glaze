import 'dart:async';
import 'dart:math' as math;
import 'dart:ui' show lerpDouble;

import 'package:flutter/foundation.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../motion/motion.dart';
import '../theme/theme.dart';
import 'curve.dart';
import 'hover.dart';
import 'scale.dart';
import 'tooltip.dart';

/// Immutable snapshots. Each series name is unique and stable between snapshots.
typedef LineSeries = ({String name, Color color, List<double?> values});

/// The sample column currently read by hover, touch scrub, or pin in [GlazeLineChart].
typedef LineChartDatum = ({int index, double x, Map<String, double?> values, bool pinned});

/// Multi-series line and area chart built on the shared Glaze chart kernel.
///
/// Follows the settled interaction contract:
/// - Mouse: hover reads immediately and shows an edge-flipping tooltip panel;
///   exit clears unless clicked to pin; click again, tap outside, or press Esc
///   to release.
/// - Touch: horizontal drag reads immediately (vertical drag stays with the
///   page) with no floating tooltip; active readings are reported through
///   [onActiveChanged] for fixed readout rows above the chart. Set
///   [holdToScrub] when embedded inside a horizontal pager.
/// - [release] controls touch lift behavior (`clear` returns to live; `pin`
///   locks the read sample until tapped again, tapped outside, or cleared via
///   [pinController]).
class GlazeLineChart extends StatefulWidget {
  const GlazeLineChart({
    super.key,
    required this.x,
    required this.series,
    this.breakBefore = const {},
    this.area = false,
    this.logarithmic = false,
    this.curve = ChartCurve.monotone,
    this.height = 160,
    this.crosshairColor,
    this.release = ChartRelease.clear,
    this.holdToScrub = false,
    this.pinController,
    this.tapRegionGroupId,
    this.onActiveChanged,
    this.formatX,
    this.formatValue,
    this.tooltipBuilder,
  });

  /// Strictly increasing finite coordinates. Use epoch milliseconds for elapsed time.
  final List<double> x;

  /// Values aligned to [x]. Null, non-finite and non-positive log readings are gaps.
  final List<LineSeries> series;

  /// Start a new run at each index, preserving the samples on both sides of a fold.
  final Set<int> breakBefore;
  final bool area;
  final bool logarithmic;
  final ChartCurve curve;
  final double height;

  /// Crosshair rule color; defaults to `theme.charts.crosshair`.
  final Color? crosshairColor;
  final ChartRelease release;

  /// When true, touch scrubbing requires a long press first (for horizontal
  /// paging containers where horizontal drag switches pages).
  final bool holdToScrub;
  final ChartPinController? pinController;
  final Object? tapRegionGroupId;
  final ValueChanged<LineChartDatum?>? onActiveChanged;
  final String Function(double)? formatX;
  final String Function(String, double)? formatValue;
  final Widget Function(BuildContext context, LineChartDatum datum)? tooltipBuilder;

  @override
  State<GlazeLineChart> createState() => _LineState();
}

class _LineState extends State<GlazeLineChart> with TickerProviderStateMixin {
  late final AnimationController _progress = AnimationController.unbounded(vsync: this);
  late final ChartSpringAxis _rule = ChartSpringAxis(this, spring: ChartMotion.crosshair, name: 'line_chart.rule_x');
  late final ChartSpringAxis _panelX = ChartSpringAxis(this, spring: ChartMotion.tooltip, name: 'line_chart.panel_x');
  late final ChartSpringAxis _panelY = ChartSpringAxis(this, spring: ChartMotion.tooltip, name: 'line_chart.panel_y');
  late final Listenable _panelMotion = Listenable.merge([_panelX, _panelY]);
  late final Readable<double> _phase = _progress.toReadable();

  final Signal<_ActiveSample?> _active = signal<_ActiveSample?>(null, name: 'line_chart.active');

  late _Frame _target;
  _Frame _origin = {};
  Size _lastSize = Size.zero;
  PointerDeviceKind _lastPointerKind = PointerDeviceKind.touch;
  bool _started = false;
  bool _reduced = false;
  bool _listeningKey = false;

  @override
  void initState() {
    super.initState();
    _target = _layout(widget);
    widget.pinController?.attach(_clear);
  }

  void _animate() {
    _progress.value = _reduced || _target.isEmpty ? 1 : 0;
    if (!_reduced && _target.isNotEmpty) {
      unawaited(
        _progress.animateWith(
          SpringSimulation(ChartMotion.series, 0, 1, 0, tolerance: ChartMotion.unit, snapToEnd: true),
        ),
      );
    }
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _reduced = glazeReducedMotion(context);
    if (!_started) {
      _started = true;
      _animate();
    } else if (_reduced) {
      _progress.value = 1;
      final cur = _active.peek();
      if (cur != null) {
        _followIndicator(cur.index, cur.anchor, pinned: cur.pinned, snap: true);
      }
    }
  }

  @override
  void didUpdateWidget(GlazeLineChart oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.pinController != widget.pinController) {
      oldWidget.pinController?.detach(_clear);
      widget.pinController?.attach(_clear);
    }
    final oldTarget = _target;
    final next = _layout(widget);
    if (!mapEquals(_target, next)) {
      final displayed = {for (final e in _target.entries) e.key: _position(_origin, e.key, e.value, _progress.value)};
      _origin = _resolveUpdateOrigin(oldWidget, displayed, next);
      _target = next;
      _animate();
    }

    final cur = _active.peek();
    if (cur != null) {
      if (cur.index >= widget.x.length) {
        _setKeyListener(false);
        _active.value = null;
        _rule.stop();
        _panelX.stop();
        _panelY.stop();
        _notifyDeferred(null);
      } else {
        final nextDatum = _datumFor(widget, _target, cur.index, pinned: cur.pinned);
        final prevDatum = cur.index < oldWidget.x.length
            ? _datumFor(oldWidget, oldTarget, cur.index, pinned: cur.pinned)
            : null;
        if (prevDatum == null || !_datumEquals(prevDatum, nextDatum)) {
          _notifyDeferred(nextDatum);
        }
      }
    }
  }

  void _notifyDeferred(LineChartDatum? datum) {
    final cb = widget.onActiveChanged;
    if (cb == null) return;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) cb(datum);
    });
  }

  static bool _datumEquals(LineChartDatum a, LineChartDatum b) =>
      a.index == b.index && a.x == b.x && a.pinned == b.pinned && mapEquals(a.values, b.values);

  static LineChartDatum _datumFor(GlazeLineChart w, _Frame frame, int i, {required bool pinned}) {
    final xVal = w.x[i];
    return (
      index: i,
      x: xVal,
      values: {for (final s in w.series) s.name: frame.containsKey((s.name, xVal)) ? s.values[i] : null},
      pinned: pinned,
    );
  }

  int? _indexAt(double dx) {
    if (widget.x.isEmpty || _lastSize.width <= 0) return null;
    final domain = ChartScale(widget.x.first, widget.x.last, 0, _lastSize.width);
    return _nearest(widget.x, domain.invert(dx));
  }

  double _xPixelOf(int index) {
    if (widget.x.isEmpty || _lastSize.width <= 0) return 0;
    final domain = ChartScale(widget.x.first, widget.x.last, 0, _lastSize.width);
    return domain.map(widget.x[index]);
  }

  double _ruleTarget(int index, Offset anchor, {required bool pinned}) {
    if (pinned || widget.x.length <= 1) return _xPixelOf(index);
    return anchor.dx.clamp(0.0, _lastSize.width).toDouble();
  }

  void _followIndicator(int index, Offset anchor, {required bool pinned, required bool snap}) {
    final rx = _ruleTarget(index, anchor, pinned: pinned);
    final immediate = snap || _reduced;
    _rule.follow(rx, snap: immediate);
    _panelX.follow(anchor.dx, snap: immediate);
    _panelY.follow(anchor.dy, snap: immediate);
  }

  void _setKeyListener(bool enable) {
    if (enable && !_listeningKey) {
      HardwareKeyboard.instance.addHandler(_handleKey);
      _listeningKey = true;
    } else if (!enable && _listeningKey) {
      HardwareKeyboard.instance.removeHandler(_handleKey);
      _listeningKey = false;
    }
  }

  bool _handleKey(KeyEvent event) {
    if (event is KeyDownEvent && event.logicalKey == LogicalKeyboardKey.escape) {
      final cur = _active.peek();
      if (cur != null && cur.pinned) {
        _clear();
        return true;
      }
    }
    return false;
  }

  void _select(Offset localPosition, {required bool showTooltip, required bool pinned, bool haptic = false}) {
    final index = _indexAt(localPosition.dx);
    if (index == null) return;
    final prev = _active.peek();
    final first = prev == null;
    final indexChanged = prev == null || prev.index != index;
    final stateChanged = indexChanged || prev.pinned != pinned;
    if (haptic && !first && indexChanged) {
      unawaited(HapticFeedback.selectionClick());
    }
    _active.value = (index: index, anchor: localPosition, showTooltip: showTooltip, pinned: pinned);
    _setKeyListener(pinned);
    _followIndicator(index, localPosition, pinned: pinned, snap: first);
    if (stateChanged) {
      widget.onActiveChanged?.call(_datumFor(widget, _target, index, pinned: pinned));
    }
  }

  void _clear() {
    _setKeyListener(false);
    if (_active.peek() == null) return;
    _active.value = null;
    _rule.stop();
    _panelX.stop();
    _panelY.stop();
    widget.onActiveChanged?.call(null);
  }

  void _onMouseHover(Offset localPosition) {
    final cur = _active.peek();
    if (cur != null && cur.pinned) return;
    _select(localPosition, showTooltip: true, pinned: false);
  }

  void _onMouseExit() {
    final cur = _active.peek();
    if (cur != null && cur.pinned) return;
    _clear();
  }

  void _onScrubStartOrUpdate(Offset localPosition, PointerDeviceKind? kind) {
    final effectiveKind = kind ?? _lastPointerKind;
    final isMouse = effectiveKind == PointerDeviceKind.mouse;
    _select(localPosition, showTooltip: isMouse, pinned: false, haptic: !isMouse);
  }

  void _onScrubEnd() {
    final cur = _active.peek();
    if (cur == null) return;
    if (widget.release == ChartRelease.pin) {
      _active.value = (index: cur.index, anchor: cur.anchor, showTooltip: cur.showTooltip, pinned: true);
      _setKeyListener(true);
      _followIndicator(cur.index, cur.anchor, pinned: true, snap: _reduced);
      if (!cur.pinned) {
        widget.onActiveChanged?.call(_datumFor(widget, _target, cur.index, pinned: true));
      }
    } else {
      _clear();
    }
  }

  void _onScrubCancel() {
    final cur = _active.peek();
    if (cur == null) return;
    if (widget.release == ChartRelease.clear && !cur.pinned) {
      _clear();
    }
  }

  void _onTapUp(TapUpDetails details) {
    final isMouse = details.kind == PointerDeviceKind.mouse;
    final index = _indexAt(details.localPosition.dx);
    if (index == null) return;
    final cur = _active.peek();
    if (!isMouse && widget.release == ChartRelease.clear) {
      _clear();
      return;
    }
    if (cur != null && cur.pinned && cur.index == index) {
      _clear();
      return;
    }
    _select(details.localPosition, showTooltip: isMouse, pinned: true);
  }

  @override
  void dispose() {
    _setKeyListener(false);
    widget.pinController?.detach(_clear);
    _progress.dispose();
    _rule.dispose();
    _panelX.dispose();
    _panelY.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = GlazeTheme.of(context);
    final ruleColor = widget.crosshairColor ?? theme.charts.crosshair;
    return TapRegion(
      groupId: widget.tapRegionGroupId,
      onTapOutside: (_) {
        final cur = _active.peek();
        if (cur != null && cur.pinned) _clear();
      },
      child: LayoutBuilder(
        builder: (context, box) {
          final size = box.constrain(Size(box.maxWidth, widget.height));
          _lastSize = size;
          return Listener(
            onPointerDown: (e) => _lastPointerKind = e.kind,
            child: MouseRegion(
              onEnter: (e) => _onMouseHover(e.localPosition),
              onHover: (e) => _onMouseHover(e.localPosition),
              onExit: (_) => _onMouseExit(),
              child: GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTapUp: _onTapUp,
                onHorizontalDragStart: widget.holdToScrub
                    ? null
                    : (d) => _onScrubStartOrUpdate(d.localPosition, d.kind),
                onHorizontalDragUpdate: widget.holdToScrub ? null : (d) => _onScrubStartOrUpdate(d.localPosition, null),
                onHorizontalDragEnd: widget.holdToScrub ? null : (_) => _onScrubEnd(),
                onHorizontalDragCancel: widget.holdToScrub ? null : _onScrubCancel,
                onLongPressStart: widget.holdToScrub ? (d) => _onScrubStartOrUpdate(d.localPosition, null) : null,
                onLongPressMoveUpdate: widget.holdToScrub ? (d) => _onScrubStartOrUpdate(d.localPosition, null) : null,
                onLongPressEnd: widget.holdToScrub ? (_) => _onScrubEnd() : null,
                onLongPressCancel: widget.holdToScrub ? _onScrubCancel : null,
                child: SizedBox.fromSize(
                  size: size,
                  child: Stack(
                    fit: StackFit.expand,
                    children: [
                      RepaintBoundary(child: ReactivePaint(painter: _Lines(widget, _target, _origin, _phase))),
                      IgnorePointer(
                        child: RepaintBoundary(
                          child: ReactivePaint(
                            painter: _Rule(
                              chart: widget,
                              target: _target,
                              origin: _origin,
                              progress: _phase,
                              active: _active,
                              x: _rule.readable,
                              ruleColor: ruleColor,
                              ringColor: theme.charts.indicatorSecondary,
                            ),
                          ),
                        ),
                      ),
                      IgnorePointer(
                        child: Reactive(
                          builder: (context) {
                            final active = _active.value;
                            if (active == null ||
                                !active.showTooltip ||
                                widget.x.isEmpty ||
                                active.index >= widget.x.length ||
                                size.isEmpty) {
                              return const SizedBox.shrink();
                            }
                            final datum = _datumFor(widget, _target, active.index, pinned: active.pinned);
                            final panel =
                                widget.tooltipBuilder?.call(context, datum) ??
                                GlazeChartTooltip(
                                  title: widget.formatX?.call(datum.x) ?? datum.x.toString(),
                                  rows: [
                                    for (final s in widget.series)
                                      (
                                        label: s.name,
                                        color: s.color,
                                        value: datum.values[s.name] != null
                                            ? (widget.formatValue?.call(s.name, datum.values[s.name]!) ??
                                                  datum.values[s.name].toString())
                                            : '—',
                                      ),
                                  ],
                                );
                            return CustomSingleChildLayout(
                              delegate: ChartTooltipLayout(_panelX, _panelY, _panelMotion),
                              child: panel,
                            );
                          },
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          );
        },
      ),
    );
  }
}

typedef _ActiveSample = ({int index, Offset anchor, bool showTooltip, bool pinned});

int _nearest(List<double> xs, double x) {
  var lo = 0;
  var hi = xs.length - 1;
  while (lo < hi) {
    final mid = (lo + hi) ~/ 2;
    if (xs[mid] < x) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  return lo > 0 && x - xs[lo - 1] <= xs[lo] - x ? lo - 1 : lo;
}

typedef _Key = (String, double);
typedef _Frame = Map<_Key, Offset>;

_Frame _layout(GlazeLineChart w) {
  assert(w.series.every((s) => s.values.length == w.x.length));
  assert(w.series.map((s) => s.name).toSet().length == w.series.length);
  assert(
    w.x.every((x) => x.isFinite) &&
        List.generate(math.max(0, w.x.length - 1), (i) => w.x[i] < w.x[i + 1]).every((v) => v),
  );
  bool valid(double? y) => y != null && y.isFinite && (!w.logarithmic || y > 0);
  final values = w.series.expand((s) => s.values).whereType<double>().where(valid);
  if (values.isEmpty) return {};
  final min = values.reduce(math.min);
  final max = values.reduce(math.max);
  final y = ChartScale(
    w.logarithmic ? min : math.min(0, min),
    w.logarithmic ? max : math.max(0, max),
    1,
    0,
    logarithmic: w.logarithmic,
  );
  final x = ChartScale(w.x.first, w.x.last, 0, 1);
  return {
    for (final s in w.series)
      for (var i = 0; i < w.x.length; i++)
        if (valid(s.values[i])) (s.name, w.x[i]): Offset(x.map(w.x[i]), y.map(s.values[i]!)),
  };
}

Offset _position(_Frame old, _Key key, Offset target, double t) {
  final from = old[key] ?? Offset(target.dx, 1);
  // Keep displayed x aligned with hit testing as the sample window changes.
  return Offset(target.dx, lerpDouble(from.dy, target.dy, t)!);
}

/// Evaluates the previous frame's normalized `dy` at normalized [dx] for one series:
/// first on the displayed curve runs, falling back to linear interpolation / endpoint
/// clamping across the series' previous displayed points.
double? _originYFromSeries(List<List<Offset>> runs, List<Offset> allPoints, ChartCurve curve, double dx) {
  for (final run in runs) {
    if (run.length == 1) {
      if ((dx - run.first.dx).abs() <= 1e-6) return run.first.dy;
    } else {
      final y = curveYAt(run, curve, dx);
      if (y != null) return y;
    }
  }
  if (allPoints.isEmpty) return null;
  if (allPoints.length == 1 || dx <= allPoints.first.dx) return allPoints.first.dy;
  if (dx >= allPoints.last.dx) return allPoints.last.dy;
  var lo = 1;
  var hi = allPoints.length - 1;
  while (lo < hi) {
    final mid = (lo + hi) ~/ 2;
    if (allPoints[mid].dx < dx) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  final a = allPoints[lo - 1];
  final b = allPoints[lo];
  final span = b.dx - a.dx;
  if (span <= 0) return a.dy;
  final f = ((dx - a.dx) / span).clamp(0.0, 1.0);
  return a.dy + (b.dy - a.dy) * f;
}

/// Builds the animation origin frame for a data update.
///
/// Existing keys keep their current displayed height. Any new key (appended point,
/// replaced x coordinates, filled null gap, or newly added series) starts from the
/// previous frame's displayed curve at its normalized `dx` (or its previous neighbor's
/// `dy`), never from `y = 0` (`dy = 1`). Only when the previous frame had no points at
/// all (first non-empty data arrival) does it return an empty origin so entrance runs.
_Frame _resolveUpdateOrigin(GlazeLineChart oldWidget, _Frame displayed, _Frame next) {
  if (displayed.isEmpty) return {};

  final prevRuns = <String, List<List<Offset>>>{};
  final prevPoints = <String, List<Offset>>{};
  for (final series in oldWidget.series) {
    final runs = <List<Offset>>[];
    final points = <Offset>[];
    var run = <Offset>[];
    for (var i = 0; i < oldWidget.x.length; i++) {
      final pt = displayed[(series.name, oldWidget.x[i])];
      if (pt == null || oldWidget.breakBefore.contains(i)) {
        if (run.isNotEmpty) {
          runs.add(run);
          run = <Offset>[];
        }
      }
      if (pt == null) continue;
      run.add(pt);
      points.add(pt);
    }
    if (run.isNotEmpty) runs.add(run);
    if (points.isNotEmpty) {
      prevRuns[series.name] = runs;
      prevPoints[series.name] = points;
    }
  }

  final resolved = <_Key, Offset>{};
  for (final entry in next.entries) {
    final key = entry.key;
    final target = entry.value;
    final existing = displayed[key];
    if (existing != null) {
      resolved[key] = existing;
      continue;
    }
    final seriesName = key.$1;
    final runs = prevRuns[seriesName];
    final points = prevPoints[seriesName];
    double? originY;
    if (runs != null && points != null) {
      originY = _originYFromSeries(runs, points, oldWidget.curve, target.dx);
    } else if (prevPoints.isNotEmpty) {
      var sum = 0.0;
      var count = 0;
      for (final other in prevPoints.keys) {
        final y = _originYFromSeries(prevRuns[other]!, prevPoints[other]!, oldWidget.curve, target.dx);
        if (y != null) {
          sum += y;
          count++;
        }
      }
      if (count > 0) originY = sum / count;
    }
    resolved[key] = Offset(target.dx, originY ?? target.dy);
  }
  return resolved;
}

void _forEachRun(
  GlazeLineChart chart,
  LineSeries series,
  _Frame target,
  _Frame origin,
  double t,
  Size size,
  void Function(List<Offset> run) visit,
) {
  final run = <Offset>[];
  for (var i = 0; i < chart.x.length; i++) {
    final key = (series.name, chart.x[i]);
    final point = target[key];
    if (point == null || chart.breakBefore.contains(i)) {
      if (run.isNotEmpty) {
        visit(run);
        run.clear();
      }
    }
    if (point == null) continue;
    final p = _position(origin, key, point, t);
    run.add(Offset(p.dx * size.width, p.dy * size.height));
  }
  if (run.isNotEmpty) visit(run);
}

double? _seriesYAt(
  GlazeLineChart chart,
  LineSeries series,
  _Frame target,
  _Frame origin,
  double t,
  Size size,
  double dx,
) {
  double? found;
  _forEachRun(chart, series, target, origin, t, size, (run) {
    if (found != null) return;
    if (run.length == 1) {
      if ((dx - run.first.dx).abs() <= 0.5) {
        found = run.first.dy;
      }
      return;
    }
    found = curveYAt(run, chart.curve, dx);
  });
  return found;
}

class _Lines extends ReactivePainter {
  _Lines(this.chart, this.target, this.origin, this.progress);

  final GlazeLineChart chart;
  final _Frame target;
  final _Frame origin;
  final Readable<double> progress;

  @override
  void paint(Canvas canvas, Size size) {
    final t = progress.value;
    canvas.save();
    canvas.clipRect(Offset.zero & size);
    for (final series in chart.series) {
      final ink = Paint()
        ..color = series.color
        ..strokeWidth = 2
        ..style = PaintingStyle.stroke;
      _forEachRun(chart, series, target, origin, t, size, (run) {
        if (run.length == 1) {
          canvas.drawCircle(run.first, 2, Paint()..color = series.color);
        } else {
          final path = curvePath(run, chart.curve);
          if (chart.area) {
            final fill = Path.from(path)
              ..lineTo(run.last.dx, size.height)
              ..lineTo(run.first.dx, size.height)
              ..close();
            canvas.drawPath(fill, Paint()..color = series.color.withValues(alpha: .13));
          }
          canvas.drawPath(path, ink);
        }
      });
    }
    canvas.restore();
  }
}

class _Rule extends ReactivePainter {
  _Rule({
    required this.chart,
    required this.target,
    required this.origin,
    required this.progress,
    required this.active,
    required this.x,
    required this.ruleColor,
    required this.ringColor,
  });

  final GlazeLineChart chart;
  final _Frame target;
  final _Frame origin;
  final Readable<double> progress;
  final Readable<_ActiveSample?> active;
  final Readable<double> x;
  final Color ruleColor;
  final Color ringColor;

  @override
  void paint(Canvas canvas, Size size) {
    final cur = active.value;
    if (cur == null || size.isEmpty || cur.index >= chart.x.length) return;
    final dx = x.value.clamp(0.0, size.width).toDouble();
    canvas.drawLine(
      Offset(dx, 0),
      Offset(dx, size.height),
      Paint()
        ..color = ruleColor.withValues(alpha: cur.pinned ? ruleColor.a : ruleColor.a * 0.75)
        ..strokeWidth = 1,
    );
    if (cur.pinned) {
      canvas.drawCircle(Offset(dx, 3), 2.5, Paint()..color = ruleColor);
    }
    final t = progress.value;
    for (final series in chart.series) {
      final dy = _seriesYAt(chart, series, target, origin, t, size, dx);
      if (dy == null) continue;
      final center = Offset(dx, dy);
      canvas.drawCircle(center, 4.5, Paint()..color = ringColor);
      canvas.drawCircle(center, 3, Paint()..color = series.color);
    }
  }
}
