import 'dart:async';
import 'dart:math' as math;
import 'dart:ui' as ui show Gradient;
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

/// Visual representation of a [GlazeSparkline].
enum SparklineKind {
  /// Stroke polyline only.
  line,

  /// Filled area under a stroke polyline.
  area,

  /// Band-centered rounded bars drawn as a single path.
  bar,
}

/// Area fill treatment when `kind == SparklineKind.area`.
enum SparklineFill {
  /// Flat translucent fill using `fillOpacity`.
  solid,

  /// Vertical gradient from `fillOpacity` at the top to transparent at the baseline.
  gradient,
}

/// Vertical crosshair guide treatment while hovering or scrubbing.
enum SparklineCrosshair {
  /// No vertical guide line (dot still renders if `dot` is true).
  none,

  /// Dashed 1 px vertical guide (`2 2` dash/gap).
  dashed,

  /// Solid 1 px vertical guide.
  solid,

  /// Vertical fade-in/fade-out 1 px gradient guide.
  gradient,
}

/// One sample in a [GlazeSparkline] series.
@immutable
class SparklineDatum {
  const SparklineDatum({required this.value, this.label});

  /// Numeric reading. `null` or non-finite values create a gap.
  final double? value;

  /// Optional human-readable label (e.g. `'Day 1'`) for accessibility and parent readouts.
  final String? label;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is SparklineDatum && _sameNullableDouble(other.value, value) && other.label == label);

  @override
  int get hashCode => Object.hash(value != null && value!.isNaN ? double.nan : value, label);
}

bool _sameNullableDouble(double? a, double? b) => a == b || (a != null && b != null && a.isNaN && b.isNaN);

/// One laid-out pixel point in a [SparklineLayout].
///
/// [y] is [double.nan] when the source value is missing or non-finite.
typedef SparklinePoint = ({double x, double y, double value});

/// Computed pixel geometry for a [GlazeSparkline].
@immutable
class SparklineLayout {
  const SparklineLayout({required this.points, required this.baselineY, required this.band, required this.domain});

  /// Laid-out points aligned with the input series.
  final List<SparklinePoint> points;

  /// Pixel `y` of the baseline (`0`, clamped into [domain]).
  final double baselineY;

  /// Pixel width of one band slot (`> 0` for bars; `0` for line/area).
  final double band;

  /// Resolved `(min, max)` value domain.
  final (double, double) domain;
}

/// Default padding for a [GlazeSparkline] of [kind].
EdgeInsets defaultSparklinePadding(SparklineKind kind) => EdgeInsets.all(kind == SparklineKind.bar ? 2 : 4);

/// Resolves the value domain for [values].
///
/// Bars set [includeZero] so bar heights read from zero; line and area hug the
/// data unless [yDomain] overrides either bound. Flat series expand to
/// `(v - 1, v + 1)` so the line sits centered rather than pinned to an edge.
(double, double) computeSparklineDomain(List<double?> values, {(double?, double?)? yDomain, bool includeZero = false}) {
  var minVal = double.infinity;
  var maxVal = double.negativeInfinity;
  for (final v in values) {
    if (v != null && v.isFinite) {
      if (v < minVal) minVal = v;
      if (v > maxVal) maxVal = v;
    }
  }
  if (minVal == double.infinity) {
    minVal = 0;
    maxVal = 0;
  }
  if (includeZero) {
    minVal = math.min(minVal, 0);
    maxVal = math.max(maxVal, 0);
  }
  minVal = yDomain?.$1 ?? minVal;
  maxVal = yDomain?.$2 ?? maxVal;
  if (minVal == maxVal) {
    return (minVal - 1, maxVal + 1);
  }
  return (minVal, maxVal);
}

/// Computes pixel coordinates, baseline and band width for [values] in [size].
SparklineLayout computeSparklineLayout(
  List<double?> values, {
  required Size size,
  EdgeInsets? padding,
  (double?, double?)? yDomain,
  SparklineKind kind = SparklineKind.line,
}) {
  final pad = padding ?? defaultSparklinePadding(kind);
  final domain = computeSparklineDomain(values, yDomain: yDomain, includeZero: kind == SparklineKind.bar);
  final innerWidth = math.max(0.0, size.width - pad.left - pad.right);
  final innerHeight = math.max(0.0, size.height - pad.top - pad.bottom);
  final (d0, d1) = domain;
  final yScale = ChartScale(d0, d1, pad.top + innerHeight, pad.top);

  final n = values.length;
  final isBar = kind == SparklineKind.bar;
  final bandScale = isBar ? BandScale(n, pad.left, pad.left + innerWidth) : null;
  final band = isBar && n > 0 ? bandScale!.step : 0.0;
  final step = n > 1 ? innerWidth / (n - 1) : 0.0;

  final points = <SparklinePoint>[
    for (var i = 0; i < n; i++)
      () {
        final raw = values[i];
        final x = isBar ? bandScale!.center(i) : pad.left + (n > 1 ? step * i : innerWidth / 2);
        final isFinite = raw != null && raw.isFinite;
        return (x: x, y: isFinite ? yScale.map(raw) : double.nan, value: isFinite ? raw : double.nan);
      }(),
  ];

  final baseline = d0 <= d1 ? 0.0.clamp(d0, d1) : 0.0.clamp(d1, d0);
  return SparklineLayout(points: points, baselineY: yScale.map(baseline), band: band, domain: domain);
}

/// Visits each contiguous run of finite points in [points].
void _forEachFiniteRun(List<SparklinePoint> points, void Function(List<Offset> run) visit) {
  final run = <Offset>[];
  for (final pt in points) {
    if (!pt.y.isFinite) {
      if (run.isNotEmpty) {
        visit(run);
        run.clear();
      }
      continue;
    }
    run.add(Offset(pt.x, pt.y));
  }
  if (run.isNotEmpty) visit(run);
}

/// Builds a multi-run stroke [Path] across contiguous finite segments of [points].
Path buildSparklineLinePath(List<SparklinePoint> points, ChartCurve curve) {
  final path = Path();
  _forEachFiniteRun(points, (run) {
    if (run.length < 2) return;
    path.addPath(curvePath(run, curve), Offset.zero);
  });
  return path;
}

/// Builds a multi-run filled area [Path] closed to [baselineY].
Path buildSparklineAreaPath(List<SparklinePoint> points, ChartCurve curve, double baselineY) {
  final path = Path();
  _forEachFiniteRun(points, (run) {
    if (run.length < 2) return;
    final segment = curvePath(run, curve)
      ..lineTo(run.last.dx, baselineY)
      ..lineTo(run.first.dx, baselineY)
      ..close();
    path.addPath(segment, Offset.zero);
  });
  return path;
}

/// Effective bar width inside a band of width [band] separated by [gap].
double sparklineBarWidth(double band, double gap) => math.max(1.0, band - gap);

/// Adds one bar segment centered at [cx] to [target], rounding only the two
/// corners away from [baselineY].
void addSparklineBarSegment(Path target, double cx, double barWidth, double y, double baselineY, double radius) {
  final barHeight = (baselineY - y).abs();
  if (barHeight == 0 || barWidth <= 0) return;
  final x0 = cx - barWidth / 2;
  final x1 = cx + barWidth / 2;
  final r = math.min(radius, math.min(barWidth / 2, barHeight));
  final up = y < baselineY;
  final top = up ? y : baselineY;
  final bottom = up ? baselineY : y;
  if (r <= 0) {
    target.addRect(Rect.fromLTRB(x0, top, x1, bottom));
    return;
  }
  final corner = Radius.circular(r);
  target.addRRect(
    RRect.fromLTRBAndCorners(
      x0,
      top,
      x1,
      bottom,
      topLeft: up ? corner : Radius.zero,
      topRight: up ? corner : Radius.zero,
      bottomLeft: up ? Radius.zero : corner,
      bottomRight: up ? Radius.zero : corner,
    ),
  );
}

/// Builds a single [Path] containing all finite bars in [layout].
Path buildSparklineBarsPath(SparklineLayout layout, {double gap = 2, double radius = 1}) {
  final path = Path();
  final barWidth = sparklineBarWidth(layout.band, gap);
  for (final pt in layout.points) {
    if (pt.y.isFinite) {
      addSparklineBarSegment(path, pt.x, barWidth, pt.y, layout.baselineY, radius);
    }
  }
  return path;
}

/// Builds a [Path] containing one highlighted bar segment.
Path buildSparklineBarSegmentPath(double cx, double barWidth, double y, double baselineY, double radius) {
  final path = Path();
  addSparklineBarSegment(path, cx, barWidth, y, baselineY, radius);
  return path;
}

/// Evaluates the exact `y` pixel coordinate of the sparkline curve at [x] across
/// contiguous finite runs. Returns `null` when [x] lies in a gap or outside runs.
double? sparklineCurveYAt(List<SparklinePoint> points, ChartCurve curve, double x) {
  double? found;
  _forEachFiniteRun(points, (run) {
    if (found != null) return;
    if (run.length == 1) {
      if ((x - run.first.dx).abs() <= 0.5) found = run.first.dy;
      return;
    }
    found = curveYAt(run, curve, x);
  });
  return found;
}

/// Nearest datum index for a pointer [x] coordinate in chart pixels.
int? sparklineIndexAtX(
  double x, {
  required int count,
  required double width,
  required EdgeInsets padding,
  required SparklineKind kind,
}) {
  if (count <= 0) return null;
  final innerWidth = width - padding.left - padding.right;
  if (innerWidth <= 0) return 0;
  if (kind == SparklineKind.bar) {
    final band = BandScale(count, padding.left, padding.left + innerWidth);
    return band.indexAt(x);
  }
  final t = (x - padding.left) / innerWidth;
  final raw = (t * (count - 1)).round();
  return raw.clamp(0, count - 1);
}

/// Interpolates between two [SparklineLayout] frames at fraction [t].
///
/// Points adopt [to]'s x coordinates; [from]'s heights are resampled onto [to]'s
/// grid so series of different lengths transition smoothly. Missing values snap.
SparklineLayout interpolateSparklineLayout(SparklineLayout from, SparklineLayout to, double t) {
  final m = from.points.length;
  final n = to.points.length;
  double fromYAt(int i) {
    if (m == 0) return double.nan;
    if (m == n) return from.points[i].y;
    final position = n > 1 ? (i / (n - 1)) * (m - 1) : 0.0;
    final lo = position.floor();
    final a = from.points[lo].y;
    final b = from.points[math.min(m - 1, lo + 1)].y;
    if (!a.isFinite || !b.isFinite) return double.nan;
    return a + (b - a) * (position - lo);
  }

  return SparklineLayout(
    baselineY: from.baselineY + (to.baselineY - from.baselineY) * t,
    band: to.band,
    domain: to.domain,
    points: [
      for (var i = 0; i < n; i++)
        () {
          final point = to.points[i];
          final fromY = fromYAt(i);
          if (fromY.isFinite && point.y.isFinite) {
            return (x: point.x, y: fromY + (point.y - fromY) * t, value: point.value);
          }
          return point;
        }(),
    ],
  );
}

String _formatCompact(double value) {
  final abs = value.abs();
  final sign = value < 0 ? '-' : '';
  String trim(double scaled) {
    final s = scaled.toStringAsFixed(1);
    return s.endsWith('.0') ? s.substring(0, s.length - 2) : s;
  }

  if (abs >= 1e9) return '$sign${trim(abs / 1e9)}B';
  if (abs >= 1e6) return '$sign${trim(abs / 1e6)}M';
  if (abs >= 1e3) return '$sign${trim(abs / 1e3)}K';
  return '$sign${trim(abs)}';
}

/// Screen-reader summary, e.g. `"12 points, from 3.1K to 4.2K, up 35%"`.
String describeSparkline(List<double?> values) {
  final finite = [
    for (final v in values)
      if (v != null && v.isFinite) v,
  ];
  if (finite.isEmpty) return 'No data';
  final first = finite.first;
  final last = finite.last;
  var summary = '${finite.length} points, from ${_formatCompact(first)} to ${_formatCompact(last)}';
  if (first != 0) {
    final change = ((last - first) / first.abs()) * 100;
    final direction = change >= 0 ? 'up' : 'down';
    summary = '$summary, $direction ${change.abs().round()}%';
  }
  return summary;
}

/// Computes pixel coordinates for [values] in [size] under the compact 64×20
/// timeout-floor contract.
///
/// Positive finite values map from `0..max` across `[size.height - pad, pad]`;
/// zero, negative, or non-finite values (timeouts) drop to the floor (`size.height`).
List<Offset> sparklinePoints(List<num> values, Size size, {double verticalPadding = 2}) {
  if (values.length < 2 || size.isEmpty) return const [];
  final samples = _normalizeLegacy(values);
  final pad = math.min(verticalPadding, size.height / 2);
  return [for (final s in samples) Offset(s.x * size.width, _resolveLegacyY(s, size.height, pad))];
}

/// A compact trend visualization built on the shared Glaze chart kernel.
///
/// Supports two modes:
/// - **Series mode (`data`)**: line, area (solid or gradient), and bar sparklines
///   with dashed/solid/gradient/none crosshair, hover dot constrained to the
///   curve, idle `endDot`, hover dimming + local highlight, controlled
///   `hoverIndex` + `onHoverChanged`, horizontal touch scrub (without a floating
///   tooltip), keyboard navigation (`ArrowLeft`/`ArrowRight`/`Home`/`End`/`Escape`),
///   entrance clip reveal, and 500 ms layout interpolation on data updates.
/// - **Compact timeout-floor mode (`values`)**: preserves the 64×20 latency
///   contract where positive readings scale to `[height - verticalPadding, verticalPadding]`
///   and `<= 0` or non-finite readings drop to the floor (`height`), with opt-in
///   [animateEntrance] and [animateUpdate] springs.
class GlazeSparkline extends StatefulWidget {
  const GlazeSparkline({
    super.key,
    this.data,
    this.values,
    this.kind = SparklineKind.line,
    ChartCurve? curve,
    this.fill = SparklineFill.gradient,
    this.fillOpacity = 0.3,
    this.color,
    this.crosshairColor,
    double? strokeWidth,
    this.width,
    double? height,
    this.padding,
    this.verticalPadding = 2,
    this.yDomain,
    this.barGap = 2,
    this.barRadius = 1,
    this.crosshair = SparklineCrosshair.dashed,
    this.dot = true,
    this.endDot = false,
    this.showHighlight = true,
    this.inactiveOpacity,
    bool? interactive,
    int? hoverIndex = _uncontrolledHover,
    this.onHoverChanged,
    bool? animate,
    this.animationDuration = const Duration(milliseconds: 900),
    this.animationEasing = const Cubic(0.85, 0, 0.15, 1),
    this.dataTransitionDuration = const Duration(milliseconds: 500),
    this.hoverTransition = true,
    this.springConfig,
    this.semanticLabel,
    this.animateEntrance = false,
    this.animateUpdate = false,
  }) : assert((data != null) != (values != null), 'Provide either data or values, not both.'),
       assert(
         hoverIndex == null || hoverIndex == _uncontrolledHover || hoverIndex >= 0,
         'hoverIndex must be non-negative or null.',
       ),
       _hoverControlled = hoverIndex != _uncontrolledHover,
       hoverIndex = hoverIndex == _uncontrolledHover ? null : hoverIndex,
       curve = curve ?? (data != null ? ChartCurve.monotone : ChartCurve.linear),
       strokeWidth = strokeWidth ?? (data != null ? 1.5 : 1.3),
       height = height ?? (data != null ? 32 : 20),
       interactive = interactive ?? (data != null),
       animate = animate ?? (data != null);

  static const int _uncontrolledHover = -1;

  /// Structured datum series (`null` / non-finite creates gaps).
  final List<SparklineDatum>? data;

  /// Legacy compact latency series (`<= 0` / non-finite drops to the floor).
  final List<num>? values;

  final SparklineKind kind;
  final ChartCurve curve;
  final SparklineFill fill;
  final double fillOpacity;

  /// Primary stroke/fill color; defaults to `theme.charts.linePrimary`.
  final Color? color;

  /// Crosshair guide color; defaults to `theme.charts.indicator`.
  final Color? crosshairColor;

  final double strokeWidth;

  /// Explicit width. Defaults to `64` in [values] mode; fills available width
  /// (falling back to `180` when unconstrained) in [data] mode.
  final double? width;

  /// Height in logical pixels (`32` in [data] mode, `20` in [values] mode).
  final double height;

  /// Inner chart padding in [data] mode (defaults to `4` for line/area, `2` for bar).
  final EdgeInsets? padding;

  /// Top/bottom padding in [values] mode.
  final double verticalPadding;

  /// Optional `(min, max)` value domain override in [data] mode.
  final (double?, double?)? yDomain;

  final double barGap;
  final double barRadius;
  final SparklineCrosshair crosshair;
  final bool dot;
  final bool endDot;
  final bool showHighlight;

  /// Base opacity while highlighting an active point (`0.4` for bars, `0.5` for line/area).
  final double? inactiveOpacity;

  final bool interactive;

  final bool _hoverControlled;

  /// Controlled active index. Omit to let the sparkline manage hover internally;
  /// pass an index or `null` to control it from the parent.
  final int? hoverIndex;

  /// Fired when the hovered/scrubbed/keyboard datum index changes (or clears to `null`).
  final ValueChanged<int?>? onHoverChanged;

  /// Enables entrance clip reveal and data-transition interpolation in [data] mode.
  final bool animate;

  final Duration animationDuration;
  final Curve animationEasing;
  final Duration dataTransitionDuration;

  /// Enables spring smoothing on crosshair movement.
  final bool hoverTransition;

  /// Custom spring physics for crosshair movement; defaults to [ChartMotion.crosshair]
  /// (`stiffness: 300, damping: 30`).
  final SpringDescription? springConfig;

  /// Optional accessibility label; defaults to [describeSparkline].
  final String? semanticLabel;

  /// Opt-in entrance spring for legacy [values] mode.
  final bool animateEntrance;

  /// Opt-in data-update spring for legacy [values] mode.
  final bool animateUpdate;

  bool get _isLegacyValues => values != null;

  EdgeInsets get _resolvedPadding => padding ?? defaultSparklinePadding(kind);

  double get _resolvedInactiveOpacity => inactiveOpacity ?? (kind == SparklineKind.bar ? 0.4 : 0.5);

  @override
  State<GlazeSparkline> createState() => _GlazeSparklineState();
}

class _GlazeSparklineState extends State<GlazeSparkline> with TickerProviderStateMixin {
  // Legacy values-mode animation state.
  late final AnimationController _legacyProgress = AnimationController.unbounded(vsync: this);
  late final Readable<double> _legacyPhase = _legacyProgress.toReadable();
  List<_SparkSample> _legacyTarget = const [];
  List<_SparkSample> _legacyOrigin = const [];

  // Series data-mode animation state.
  late final AnimationController _entranceController = AnimationController(vsync: this, value: 1);
  late final Readable<double> _entrancePhase = _entranceController.toReadable();

  late final AnimationController _dataController = AnimationController(vsync: this, value: 1);
  late final Readable<double> _dataPhase = _dataController.toReadable();

  late final AnimationController _dimController = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 400),
    value: 0,
  );
  late final Readable<double> _dimPhase = _dimController.toReadable();

  late ChartSpringAxis _rule = _makeRuleAxis(widget.springConfig ?? ChartMotion.crosshair, 0);

  // Only written in event handlers (pointer, drag, keyboard, blur); controlled
  // hover reads `widget.hoverIndex` directly so frame-phase writes never occur.
  late final Signal<int?> _localHover = signal<int?>(null, name: 'sparkline.local_hover');
  final FocusNode _focusNode = FocusNode(debugLabel: 'GlazeSparkline');

  final _SparklinePaintCache _cache = _SparklinePaintCache();

  SparklineLayout? _fromLayout;
  Size _fromSize = Size.zero;
  Size _lastSize = Size.zero;

  // Continuous pointer position when pointer is directly over this sparkline.
  double? _pointerLocalX;
  int? _pointerIndex;
  bool _rulePositioned = false;
  bool _started = false;
  bool _reduced = false;
  bool _focused = false;
  PointerDeviceKind _lastPointerKind = PointerDeviceKind.touch;

  ChartSpringAxis _makeRuleAxis(SpringDescription spring, double initial) =>
      ChartSpringAxis(this, spring: spring, tolerance: ChartMotion.pixels, initial: initial, name: 'sparkline.rule_x');

  List<double?> get _rawValues {
    final data = widget.data;
    if (data == null) return const [];
    return [for (final d in data) d.value];
  }

  bool get _hasFiniteData {
    final data = widget.data;
    if (data == null) return false;
    for (final d in data) {
      if (d.value != null && d.value!.isFinite) return true;
    }
    return false;
  }

  SparklineLayout _targetLayoutFor(Size size) => computeSparklineLayout(
    _rawValues,
    size: size,
    padding: widget._resolvedPadding,
    yDomain: widget.yDomain,
    kind: widget.kind,
  );

  SparklineLayout _displayedLayoutFor(Size size) {
    final target = _targetLayoutFor(size);
    final rawT = _dataController.value;
    if (rawT < 1 && _fromLayout != null && _fromSize == size) {
      final eased = Curves.easeInOutCubic.transform(rawT.clamp(0.0, 1.0));
      return interpolateSparklineLayout(_fromLayout!, target, eased);
    }
    return target;
  }

  int? _clampedIndex(int? index, [int? length]) {
    final len = length ?? widget.data?.length ?? 0;
    if (index == null || index < 0 || index >= len) return null;
    return index;
  }

  int? get _effectiveIndex =>
      widget._hoverControlled ? _clampedIndex(widget.hoverIndex) : _clampedIndex(_localHover.peek());

  bool _isActiveFinite(int? index) {
    final data = widget.data;
    if (index == null || data == null || index < 0 || index >= data.length) return false;
    final v = data[index].value;
    return v != null && v.isFinite;
  }

  bool get _shouldDim => widget.showHighlight && _isActiveFinite(_effectiveIndex);

  void _syncDim({required bool snap}) {
    final target = _shouldDim ? 1.0 : 0.0;
    if (snap || _reduced) {
      _dimController.stop();
      _dimController.value = target;
      return;
    }
    if ((_dimController.value - target).abs() <= 1e-6 && !_dimController.isAnimating) return;
    unawaited(_dimController.animateTo(target, duration: const Duration(milliseconds: 400), curve: Curves.easeInOut));
  }

  double _clampedLineX(SparklineLayout layout, double x) {
    if (layout.points.isEmpty) return x;
    return x.clamp(layout.points.first.x, layout.points.last.x).toDouble();
  }

  double? _targetRuleX(int? index, Size size) {
    if (index == null || size.isEmpty) return null;
    final data = widget.data;
    if (data == null || index < 0 || index >= data.length) return null;
    final layout = _displayedLayoutFor(size);
    if (index >= layout.points.length || !layout.points[index].y.isFinite) return null;
    if (widget.kind == SparklineKind.bar || layout.points.length <= 1) {
      return layout.points[index].x;
    }
    if (_pointerLocalX != null && _pointerIndex == index) {
      return _clampedLineX(layout, _pointerLocalX!);
    }
    return layout.points[index].x;
  }

  void _followRule(int? index, {required bool snap}) {
    final rx = _targetRuleX(index, _lastSize);
    if (rx == null) {
      _rule.stop();
      _rulePositioned = false;
      return;
    }
    final immediate = snap || _reduced || !widget.hoverTransition || !_rulePositioned;
    _rulePositioned = true;
    _rule.follow(rx, snap: immediate);
  }

  @override
  void initState() {
    super.initState();
    if (widget._isLegacyValues) {
      _legacyTarget = _normalizeLegacy(widget.values!);
    }
  }

  void _runLegacySpring() {
    if (_reduced || _legacyTarget.isEmpty) {
      _legacyProgress.value = 1;
      return;
    }
    _legacyProgress.value = 0;
    unawaited(
      _legacyProgress.animateWith(
        SpringSimulation(ChartMotion.series, 0, 1, 0, tolerance: ChartMotion.unit, snapToEnd: true),
      ),
    );
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _reduced = glazeReducedMotion(context);
    if (widget._isLegacyValues) {
      if (!_started) {
        _started = true;
        if (widget.animateEntrance && !_reduced && _legacyTarget.isNotEmpty) {
          _runLegacySpring();
        } else {
          _legacyOrigin = _legacyTarget;
          _legacyProgress.value = 1;
        }
      } else if (_reduced) {
        _legacyOrigin = _legacyTarget;
        _legacyProgress.value = 1;
      }
      return;
    }

    if (!_started) {
      _started = true;
      _syncDim(snap: true);
      if (widget.animate && !_reduced && widget.animationDuration > Duration.zero && _hasFiniteData) {
        _entranceController.duration = widget.animationDuration;
        unawaited(_entranceController.forward(from: 0));
      } else {
        _entranceController.value = 1;
      }
    } else if (_reduced) {
      _entranceController.stop();
      _entranceController.value = 1;
      _dataController.stop();
      _dataController.value = 1;
      _fromLayout = null;
      _syncDim(snap: true);
      _rule.stop();
      _rulePositioned = false;
    }
  }

  static bool _sameSpring(SpringDescription? a, SpringDescription? b) {
    final sA = a ?? ChartMotion.crosshair;
    final sB = b ?? ChartMotion.crosshair;
    return sA.mass == sB.mass && sA.stiffness == sB.stiffness && sA.damping == sB.damping;
  }

  static bool _sameData(List<SparklineDatum>? a, List<SparklineDatum>? b) {
    if (identical(a, b)) return true;
    if (a == null || b == null || a.length != b.length) return false;
    for (var i = 0; i < a.length; i++) {
      if (!_sameNullableDouble(a[i].value, b[i].value)) return false;
    }
    return true;
  }

  @override
  void didUpdateWidget(GlazeSparkline oldWidget) {
    super.didUpdateWidget(oldWidget);

    if (widget._isLegacyValues) {
      final next = _normalizeLegacy(widget.values!);
      if (listEquals(_legacyTarget, next)) return;
      if (widget.animateUpdate && !_reduced && next.isNotEmpty) {
        final t = _legacyProgress.value;
        _legacyOrigin = [
          for (var i = 0; i < _legacyTarget.length; i++)
            _lerpLegacySample(_legacyOriginAt(i, _legacyTarget[i]), _legacyTarget[i], t),
        ];
        _legacyTarget = next;
        _runLegacySpring();
      } else {
        _legacyOrigin = next;
        _legacyTarget = next;
        _legacyProgress.value = 1;
      }
      return;
    }

    if (!_sameSpring(oldWidget.springConfig, widget.springConfig)) {
      final curX = _rule.value;
      _rule.dispose();
      _rule = _makeRuleAxis(widget.springConfig ?? ChartMotion.crosshair, curX);
    }

    final sameFrame =
        !oldWidget._isLegacyValues &&
        oldWidget.height == widget.height &&
        oldWidget.kind == widget.kind &&
        oldWidget.curve == widget.curve &&
        oldWidget.barGap == widget.barGap &&
        oldWidget.barRadius == widget.barRadius &&
        oldWidget.yDomain == widget.yDomain &&
        oldWidget._resolvedPadding == widget._resolvedPadding;

    final contentChanged = !_sameData(oldWidget.data, widget.data);
    if (contentChanged || !sameFrame) {
      _cache.invalidate();
      if (contentChanged &&
          sameFrame &&
          widget.animate &&
          !_reduced &&
          widget.dataTransitionDuration > Duration.zero &&
          !_lastSize.isEmpty) {
        final oldValues = [for (final d in oldWidget.data ?? const <SparklineDatum>[]) d.value];
        final oldTarget = computeSparklineLayout(
          oldValues,
          size: _lastSize,
          padding: oldWidget._resolvedPadding,
          yDomain: oldWidget.yDomain,
          kind: oldWidget.kind,
        );
        final rawT = _dataController.value;
        final displayed = rawT < 1 && _fromLayout != null && _fromSize == _lastSize
            ? interpolateSparklineLayout(_fromLayout!, oldTarget, Curves.easeInOutCubic.transform(rawT.clamp(0.0, 1.0)))
            : oldTarget;
        _fromLayout = displayed;
        _fromSize = _lastSize;
        _dataController.duration = widget.dataTransitionDuration;
        unawaited(_dataController.forward(from: 0));
      } else {
        _dataController.stop();
        _dataController.value = 1;
        _fromLayout = null;
      }
    }

    // Reconcile hover index without writing any rill signal during build/update.
    if (widget._hoverControlled) {
      final prevActive = oldWidget._hoverControlled
          ? _clampedIndex(oldWidget.hoverIndex, oldWidget.data?.length ?? 0)
          : _clampedIndex(_localHover.peek(), oldWidget.data?.length ?? 0);
      final nextControlled = _clampedIndex(widget.hoverIndex);
      if (prevActive != nextControlled) {
        _lastEmittedControlled = nextControlled;
        _syncDim(snap: false);
        if (nextControlled == null || prevActive == null || _reduced || !widget.hoverTransition) {
          _rule.stop();
          _rulePositioned = false;
        } else if (!_lastSize.isEmpty) {
          final prevX = !_rulePositioned ? _targetRuleX(prevActive, _lastSize) : null;
          WidgetsBinding.instance.addPostFrameCallback((_) {
            if (!mounted) return;
            if (prevX != null && !_rulePositioned) {
              _rule.follow(prevX, snap: true);
              _rulePositioned = true;
            }
            _followRule(_clampedIndex(widget.hoverIndex), snap: false);
          });
        }
      } else if (nextControlled != null && (contentChanged || !sameFrame)) {
        if (_reduced || !widget.hoverTransition) {
          _rule.stop();
          _rulePositioned = false;
        } else {
          WidgetsBinding.instance.addPostFrameCallback((_) {
            if (!mounted) return;
            _followRule(_clampedIndex(widget.hoverIndex), snap: false);
          });
        }
      }
    } else {
      final prevLocal = _localHover.peek();
      final clamped = _clampedIndex(prevLocal);
      if (clamped != prevLocal) {
        _rule.stop();
        _rulePositioned = false;
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (!mounted) return;
          _localHover.value = _clampedIndex(_localHover.peek());
          _syncDim(snap: false);
        });
      } else if (oldWidget._hoverControlled) {
        _rule.stop();
        _rulePositioned = false;
        _syncDim(snap: false);
      }
    }

    if (oldWidget.showHighlight != widget.showHighlight) {
      _syncDim(snap: false);
    }
  }

  _SparkSample _legacyOriginAt(int i, _SparkSample target) =>
      i < _legacyOrigin.length ? _legacyOrigin[i] : (x: target.x, y: 1.0, floorWeight: 1.0);

  void _reportHover(int? nextIndex, {double? pointerX, bool haptic = false}) {
    final prev = _effectiveIndex;
    final indexChanged = prev != nextIndex;
    _pointerLocalX = pointerX;
    _pointerIndex = pointerX != null ? nextIndex : null;

    if (haptic && prev != null && indexChanged && nextIndex != null) {
      unawaited(HapticFeedback.selectionClick());
    }

    if (!widget._hoverControlled) {
      if (indexChanged) {
        _localHover.value = nextIndex;
        _syncDim(snap: false);
      }
      _followRule(nextIndex, snap: prev == null);
    } else {
      // Controlled mode: if this sparkline is already displaying nextIndex and
      // the pointer moved continuously over it, keep the crosshair tracking.
      if (pointerX != null && nextIndex != null && _effectiveIndex == nextIndex) {
        _followRule(nextIndex, snap: false);
      } else if (pointerX == null && _effectiveIndex != null) {
        _followRule(_effectiveIndex, snap: false);
      }
    }

    if (indexChanged || (widget._hoverControlled && nextIndex != _lastEmittedControlled)) {
      _lastEmittedControlled = nextIndex;
      widget.onHoverChanged?.call(nextIndex);
    }
  }

  int? _lastEmittedControlled;

  void _onPointerMove(Offset localPosition, {bool haptic = false}) {
    if (!widget.interactive || widget._isLegacyValues || _lastSize.isEmpty) return;
    final data = widget.data;
    if (data == null || data.isEmpty) return;
    final idx = sparklineIndexAtX(
      localPosition.dx,
      count: data.length,
      width: _lastSize.width,
      padding: widget._resolvedPadding,
      kind: widget.kind,
    );
    _reportHover(idx, pointerX: localPosition.dx, haptic: haptic);
  }

  void _onPointerLeave() {
    if (!widget.interactive || widget._isLegacyValues) return;
    _reportHover(null);
  }

  void _onScrubStartOrUpdate(Offset localPosition, PointerDeviceKind? kind) {
    final effectiveKind = kind ?? _lastPointerKind;
    final isTouch = effectiveKind != PointerDeviceKind.mouse;
    _onPointerMove(localPosition, haptic: isTouch);
  }

  KeyEventResult _handleKeyEvent(FocusNode node, KeyEvent event) {
    if (!widget.interactive || widget._isLegacyValues) return KeyEventResult.ignored;
    if (event is! KeyDownEvent && event is! KeyRepeatEvent) return KeyEventResult.ignored;
    final data = widget.data;
    if (data == null || data.isEmpty) return KeyEventResult.ignored;

    final last = data.length - 1;
    final current = _effectiveIndex;
    int? next;
    if (event.logicalKey == LogicalKeyboardKey.home) {
      next = 0;
    } else if (event.logicalKey == LogicalKeyboardKey.end) {
      next = last;
    } else if (event.logicalKey == LogicalKeyboardKey.arrowRight) {
      next = current == null ? 0 : math.min(last, current + 1);
    } else if (event.logicalKey == LogicalKeyboardKey.arrowLeft) {
      next = current == null ? last : math.max(0, current - 1);
    } else if (event.logicalKey == LogicalKeyboardKey.escape) {
      if (current == null) return KeyEventResult.ignored;
      next = null;
    } else {
      return KeyEventResult.ignored;
    }

    _reportHover(next);
    return KeyEventResult.handled;
  }

  void _handleFocusChange(bool hasFocus) {
    if (_focused == hasFocus) return;
    setState(() => _focused = hasFocus);
    if (!hasFocus) {
      _onPointerLeave();
    }
  }

  @override
  void dispose() {
    _legacyProgress.dispose();
    _entranceController.dispose();
    _dataController.dispose();
    _dimController.dispose();
    _rule.dispose();
    _focusNode.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = GlazeTheme.of(context);
    final strokeColor = widget.color ?? theme.charts.linePrimary;

    if (widget._isLegacyValues) {
      return LayoutBuilder(
        builder: (context, box) {
          final size = box.constrain(Size(widget.width ?? 64, widget.height));
          return RepaintBoundary(
            child: SizedBox.fromSize(
              size: size,
              child: ReactivePaint(
                painter: _LegacySparklinePainter(
                  target: _legacyTarget,
                  origin: _legacyOrigin,
                  progress: _legacyPhase,
                  color: strokeColor,
                  curve: widget.curve,
                  strokeWidth: widget.strokeWidth,
                  verticalPadding: widget.verticalPadding,
                ),
              ),
            ),
          );
        },
      );
    }

    final guideColor = widget.crosshairColor ?? theme.charts.indicator;
    final dotStrokeColor = theme.charts.background;
    final focusRingColor = theme.colors.ring;
    final values = _rawValues;
    final semanticBaseLabel = widget.semanticLabel ?? describeSparkline(values);

    final body = LayoutBuilder(
      builder: (context, box) {
        final desiredWidth = widget.width ?? (box.maxWidth.isFinite ? box.maxWidth : 180.0);
        final size = box.constrain(Size(desiredWidth, widget.height));
        _lastSize = size;

        Widget content = SizedBox.fromSize(
          size: size,
          child: Stack(
            fit: StackFit.expand,
            clipBehavior: Clip.none,
            children: [
              RepaintBoundary(
                child: ReactivePaint(
                  painter: _SparklineSeriesPainter(
                    widget: widget,
                    values: values,
                    fromLayout: _fromLayout,
                    fromSize: _fromSize,
                    entrancePhase: _entrancePhase,
                    dataPhase: _dataPhase,
                    dimPhase: _dimPhase,
                    localHover: _localHover,
                    ruleX: _rule.readable,
                    rulePositioned: () => _rulePositioned,
                    color: strokeColor,
                    cache: _cache,
                  ),
                ),
              ),
              IgnorePointer(
                child: RepaintBoundary(
                  child: ReactivePaint(
                    painter: _SparklineOverlayPainter(
                      widget: widget,
                      values: values,
                      fromLayout: _fromLayout,
                      fromSize: _fromSize,
                      dataPhase: _dataPhase,
                      localHover: _localHover,
                      ruleX: _rule.readable,
                      rulePositioned: () => _rulePositioned,
                      color: strokeColor,
                      guideColor: guideColor,
                      dotStrokeColor: dotStrokeColor,
                      focusRingColor: _focused ? focusRingColor : null,
                      cache: _cache,
                    ),
                  ),
                ),
              ),
            ],
          ),
        );

        if (widget.interactive) {
          content = Focus(
            focusNode: _focusNode,
            canRequestFocus: true,
            onKeyEvent: _handleKeyEvent,
            onFocusChange: _handleFocusChange,
            child: Listener(
              onPointerDown: (e) => _lastPointerKind = e.kind,
              child: MouseRegion(
                onEnter: (e) => _onPointerMove(e.localPosition),
                onHover: (e) => _onPointerMove(e.localPosition),
                onExit: (_) => _onPointerLeave(),
                child: GestureDetector(
                  behavior: HitTestBehavior.opaque,
                  onHorizontalDragStart: (d) => _onScrubStartOrUpdate(d.localPosition, d.kind),
                  onHorizontalDragUpdate: (d) => _onScrubStartOrUpdate(d.localPosition, null),
                  onHorizontalDragEnd: (_) => _onPointerLeave(),
                  onHorizontalDragCancel: _onPointerLeave,
                  child: content,
                ),
              ),
            ),
          );
        }

        return content;
      },
    );

    return Reactive(
      builder: (context) {
        final idx = widget._hoverControlled ? _clampedIndex(widget.hoverIndex) : _clampedIndex(_localHover.value);
        String? activeValueText;
        if (idx != null && widget.data != null && idx < widget.data!.length) {
          final d = widget.data![idx];
          if (d.value != null && d.value!.isFinite) {
            final formatted = _formatCompact(d.value!);
            activeValueText = d.label != null ? '${d.label}: $formatted' : formatted;
          }
        }
        return Semantics(
          container: true,
          image: !widget.interactive,
          focusable: widget.interactive,
          focused: _focused,
          label: semanticBaseLabel,
          value: activeValueText,
          child: body,
        );
      },
    );
  }
}

class _SparklinePaintCache {
  Size? size;
  SparklineKind? kind;
  ChartCurve? curve;
  EdgeInsets? padding;
  (double?, double?)? yDomain;
  double? barGap;
  double? barRadius;
  List<double?>? values;
  SparklineLayout? layout;
  Path? strokePath;
  Path? fillPath;
  Rect? areaBounds;

  void invalidate() {
    size = null;
    layout = null;
    strokePath = null;
    fillPath = null;
    areaBounds = null;
  }

  bool _sameValues(List<double?> a, List<double?> b) {
    if (identical(a, b)) return true;
    if (a.length != b.length) return false;
    for (var i = 0; i < a.length; i++) {
      if (!_sameNullableDouble(a[i], b[i])) return false;
    }
    return true;
  }

  ({SparklineLayout layout, Path? stroke, Path? fill, Rect? areaBounds}) resolveStatic(
    GlazeSparkline widget,
    List<double?> nextValues,
    Size nextSize,
  ) {
    if (layout != null &&
        size == nextSize &&
        kind == widget.kind &&
        curve == widget.curve &&
        padding == widget._resolvedPadding &&
        yDomain == widget.yDomain &&
        barGap == widget.barGap &&
        barRadius == widget.barRadius &&
        values != null &&
        _sameValues(values!, nextValues)) {
      return (layout: layout!, stroke: strokePath, fill: fillPath, areaBounds: areaBounds);
    }

    final nextLayout = computeSparklineLayout(
      nextValues,
      size: nextSize,
      padding: widget._resolvedPadding,
      yDomain: widget.yDomain,
      kind: widget.kind,
    );
    Path? nextStroke;
    Path? nextFill;
    Rect? nextAreaBounds;
    switch (widget.kind) {
      case SparklineKind.line:
        nextStroke = buildSparklineLinePath(nextLayout.points, widget.curve);
      case SparklineKind.area:
        nextStroke = buildSparklineLinePath(nextLayout.points, widget.curve);
        nextFill = buildSparklineAreaPath(nextLayout.points, widget.curve, nextLayout.baselineY);
        nextAreaBounds = nextFill.getBounds();
      case SparklineKind.bar:
        nextFill = buildSparklineBarsPath(nextLayout, gap: widget.barGap, radius: widget.barRadius);
    }

    size = nextSize;
    kind = widget.kind;
    curve = widget.curve;
    padding = widget._resolvedPadding;
    yDomain = widget.yDomain;
    barGap = widget.barGap;
    barRadius = widget.barRadius;
    values = nextValues;
    layout = nextLayout;
    strokePath = nextStroke;
    fillPath = nextFill;
    areaBounds = nextAreaBounds;
    return (layout: nextLayout, stroke: nextStroke, fill: nextFill, areaBounds: nextAreaBounds);
  }
}

class _SparklineSeriesPainter extends ReactivePainter {
  _SparklineSeriesPainter({
    required this.widget,
    required this.values,
    required this.fromLayout,
    required this.fromSize,
    required this.entrancePhase,
    required this.dataPhase,
    required this.dimPhase,
    required this.localHover,
    required this.ruleX,
    required this.rulePositioned,
    required this.color,
    required this.cache,
  });

  final GlazeSparkline widget;
  final List<double?> values;
  final SparklineLayout? fromLayout;
  final Size fromSize;
  final Readable<double> entrancePhase;
  final Readable<double> dataPhase;
  final Readable<double> dimPhase;
  final Readable<int?> localHover;
  final Readable<double> ruleX;
  final bool Function() rulePositioned;
  final Color color;
  final _SparklinePaintCache cache;

  @override
  void paint(Canvas canvas, Size size) {
    if (size.isEmpty || values.isEmpty) return;

    final rawEntrance = entrancePhase.value.clamp(0.0, 1.0);
    final rawData = dataPhase.value.clamp(0.0, 1.0);
    final dimT = dimPhase.value.clamp(0.0, 1.0);
    final rawIdx = widget._hoverControlled ? widget.hoverIndex : localHover.value;
    final idx = rawIdx != null && rawIdx >= 0 && rawIdx < values.length ? rawIdx : null;

    final cached = cache.resolveStatic(widget, values, size);
    SparklineLayout layout;
    Path? strokePath;
    Path? fillPath;
    Rect? areaBounds;

    if (rawData < 1 && fromLayout != null && fromSize == size) {
      final eased = Curves.easeInOutCubic.transform(rawData);
      layout = interpolateSparklineLayout(fromLayout!, cached.layout, eased);
      switch (widget.kind) {
        case SparklineKind.line:
          strokePath = buildSparklineLinePath(layout.points, widget.curve);
        case SparklineKind.area:
          strokePath = buildSparklineLinePath(layout.points, widget.curve);
          fillPath = buildSparklineAreaPath(layout.points, widget.curve, layout.baselineY);
          areaBounds = fillPath.getBounds();
        case SparklineKind.bar:
          fillPath = buildSparklineBarsPath(layout, gap: widget.barGap, radius: widget.barRadius);
      }
    } else {
      layout = cached.layout;
      strokePath = cached.stroke;
      fillPath = cached.fill;
      areaBounds = cached.areaBounds;
    }

    final hovered = idx != null && idx < layout.points.length ? layout.points[idx] : null;
    final active = hovered != null && hovered.y.isFinite;
    final highlight = active && widget.showHighlight;
    final baseOpacity = lerpDouble(1.0, widget._resolvedInactiveOpacity, dimT)!;

    // Only subscribe to ruleX when we actually need continuous local highlight clip.
    double? highlightCenterX;
    if (highlight && widget.kind != SparklineKind.bar) {
      highlightCenterX = rulePositioned()
          ? ruleX.value.clamp(layout.points.first.x, layout.points.last.x).toDouble()
          : hovered.x;
    }

    final clipReveal = rawEntrance < 1;
    if (clipReveal) {
      final revealFrac = widget.animationEasing.transform(rawEntrance).clamp(0.0, 1.0);
      canvas.save();
      canvas.clipRect(Rect.fromLTWH(0, -16, size.width * revealFrac, size.height + 32));
    }

    // 1. Base series (fill + stroke, or bars), dimmed when highlighting.
    switch (widget.kind) {
      case SparklineKind.bar:
        if (fillPath != null) {
          canvas.drawPath(
            fillPath,
            Paint()
              ..color = color.withValues(alpha: color.a * baseOpacity)
              ..style = PaintingStyle.fill,
          );
        }
      case SparklineKind.area:
        if (fillPath != null) {
          final fillPaint = Paint()..style = PaintingStyle.fill;
          final effectiveFillAlpha = (widget.fillOpacity * baseOpacity).clamp(0.0, 1.0);
          if (widget.fill == SparklineFill.solid) {
            fillPaint.color = color.withValues(alpha: color.a * effectiveFillAlpha);
          } else {
            final bounds = areaBounds != null && !areaBounds.isEmpty ? areaBounds : (Offset.zero & size);
            fillPaint.shader = ui.Gradient.linear(Offset(0, bounds.top), Offset(0, bounds.bottom), [
              color.withValues(alpha: color.a * effectiveFillAlpha),
              color.withValues(alpha: 0),
            ]);
          }
          canvas.drawPath(fillPath, fillPaint);
        }
        if (strokePath != null) {
          canvas.drawPath(strokePath, _strokePaint(color.withValues(alpha: color.a * baseOpacity)));
        }
        _paintSinglePointRuns(canvas, layout.points, color.withValues(alpha: color.a * baseOpacity));
      case SparklineKind.line:
        if (strokePath != null) {
          canvas.drawPath(strokePath, _strokePaint(color.withValues(alpha: color.a * baseOpacity)));
        }
        _paintSinglePointRuns(canvas, layout.points, color.withValues(alpha: color.a * baseOpacity));
    }

    // 2. Highlight layer at full opacity.
    if (highlight) {
      if (widget.kind == SparklineKind.bar) {
        final barW = sparklineBarWidth(layout.band, widget.barGap);
        final seg = buildSparklineBarSegmentPath(hovered.x, barW, hovered.y, layout.baselineY, widget.barRadius);
        canvas.drawPath(
          seg,
          Paint()
            ..color = color
            ..style = PaintingStyle.fill,
        );
      } else if (strokePath != null && highlightCenterX != null) {
        final slot = layout.band > 0 ? layout.band : size.width / math.max(1, layout.points.length - 1);
        final left = math.max(0.0, highlightCenterX - slot);
        canvas.save();
        canvas.clipRect(Rect.fromLTWH(left, -16, slot * 2, size.height + 32));
        canvas.drawPath(strokePath, _strokePaint(color));
        canvas.restore();
      }
    }

    // 3. Idle endDot (shown only when no active hover).
    if (!active && widget.endDot) {
      SparklinePoint? end;
      for (var i = layout.points.length - 1; i >= 0; i--) {
        if (layout.points[i].y.isFinite) {
          end = layout.points[i];
          break;
        }
      }
      if (end != null) {
        canvas.drawCircle(Offset(end.x, end.y), 2.5, Paint()..color = color);
      }
    }

    if (clipReveal) {
      canvas.restore();
    }
  }

  Paint _strokePaint(Color paintColor) => Paint()
    ..color = paintColor
    ..style = PaintingStyle.stroke
    ..strokeWidth = widget.strokeWidth
    ..strokeCap = StrokeCap.round
    ..strokeJoin = StrokeJoin.round;

  void _paintSinglePointRuns(Canvas canvas, List<SparklinePoint> points, Color paintColor) {
    _forEachFiniteRun(points, (run) {
      if (run.length == 1) {
        canvas.drawCircle(run.first, math.max(1.5, widget.strokeWidth), Paint()..color = paintColor);
      }
    });
  }
}

class _SparklineOverlayPainter extends ReactivePainter {
  _SparklineOverlayPainter({
    required this.widget,
    required this.values,
    required this.fromLayout,
    required this.fromSize,
    required this.dataPhase,
    required this.localHover,
    required this.ruleX,
    required this.rulePositioned,
    required this.color,
    required this.guideColor,
    required this.dotStrokeColor,
    required this.focusRingColor,
    required this.cache,
  });

  final GlazeSparkline widget;
  final List<double?> values;
  final SparklineLayout? fromLayout;
  final Size fromSize;
  final Readable<double> dataPhase;
  final Readable<int?> localHover;
  final Readable<double> ruleX;
  final bool Function() rulePositioned;
  final Color color;
  final Color guideColor;
  final Color dotStrokeColor;
  final Color? focusRingColor;
  final _SparklinePaintCache cache;

  @override
  void paint(Canvas canvas, Size size) {
    if (size.isEmpty) return;

    if (focusRingColor != null) {
      canvas.drawRRect(
        RRect.fromRectAndRadius((Offset.zero & size).inflate(2), const Radius.circular(4)),
        Paint()
          ..color = focusRingColor!
          ..style = PaintingStyle.stroke
          ..strokeWidth = 1,
      );
    }

    final rawIdx = widget._hoverControlled ? widget.hoverIndex : localHover.value;
    final idx = rawIdx != null && rawIdx >= 0 && rawIdx < values.length ? rawIdx : null;
    if (idx == null || values.isEmpty) return;

    final rawData = dataPhase.value.clamp(0.0, 1.0);
    final cached = cache.resolveStatic(widget, values, size);
    final layout = rawData < 1 && fromLayout != null && fromSize == size
        ? interpolateSparklineLayout(fromLayout!, cached.layout, Curves.easeInOutCubic.transform(rawData))
        : cached.layout;

    if (idx >= layout.points.length) return;
    final hovered = layout.points[idx];
    if (!hovered.y.isFinite) return;

    final dx = rulePositioned()
        ? (widget.kind == SparklineKind.bar
              ? ruleX.value.clamp(0.0, size.width).toDouble()
              : ruleX.value.clamp(layout.points.first.x, layout.points.last.x).toDouble())
        : hovered.x;

    final pad = widget._resolvedPadding;
    final y1 = pad.top / 2;
    final y2 = size.height - pad.bottom / 2;

    switch (widget.crosshair) {
      case SparklineCrosshair.none:
        break;
      case SparklineCrosshair.solid:
        canvas.drawLine(
          Offset(dx, y1),
          Offset(dx, y2),
          Paint()
            ..color = guideColor
            ..strokeWidth = 1,
        );
      case SparklineCrosshair.dashed:
        _drawDashedVerticalLine(
          canvas,
          dx,
          y1,
          y2,
          Paint()
            ..color = guideColor
            ..style = PaintingStyle.stroke
            ..strokeWidth = 1,
        );
      case SparklineCrosshair.gradient:
        final rect = Rect.fromLTWH(dx - 0.5, 0, 1, size.height);
        canvas.drawRect(
          rect,
          Paint()
            ..shader = ui.Gradient.linear(
              Offset(dx, 0),
              Offset(dx, size.height),
              [guideColor.withValues(alpha: 0), guideColor, guideColor.withValues(alpha: 0)],
              const [0.0, 0.5, 1.0],
            ),
        );
    }

    if (widget.dot) {
      final double? dy = widget.kind == SparklineKind.bar
          ? hovered.y
          : sparklineCurveYAt(layout.points, widget.curve, dx);
      if (dy != null) {
        final center = Offset(dx, dy);
        canvas.drawCircle(center, 3.5, Paint()..color = color);
        canvas.drawCircle(
          center,
          3.5,
          Paint()
            ..color = dotStrokeColor
            ..style = PaintingStyle.stroke
            ..strokeWidth = 1.5,
        );
      }
    }
  }
}

void _drawDashedVerticalLine(Canvas canvas, double x, double y1, double y2, Paint paint) {
  if (y2 <= y1) return;
  const dash = 2.0;
  const gap = 2.0;
  final path = Path();
  var y = y1;
  while (y < y2) {
    final end = math.min(y + dash, y2);
    path
      ..moveTo(x, y)
      ..lineTo(x, end);
    y += dash + gap;
  }
  canvas.drawPath(path, paint);
}

// ---------------------------------------------------------------------------
// Legacy 64×20 timeout-floor contract helpers
// ---------------------------------------------------------------------------

typedef _SparkSample = ({double x, double y, double floorWeight});

List<_SparkSample> _normalizeLegacy(List<num> values) {
  if (values.length < 2) return const [];
  var maxVal = 0.0;
  for (final v in values) {
    if (v.isFinite && v > maxVal) maxVal = v.toDouble();
  }
  final ceiling = maxVal > 0 ? maxVal : 1.0;
  final xScale = ChartScale(0, (values.length - 1).toDouble(), 0, 1);
  final yScale = ChartScale(0, ceiling, 1, 0);
  return [for (var i = 0; i < values.length; i++) _legacySampleOf(values[i], xScale.map(i.toDouble()), yScale)];
}

_SparkSample _legacySampleOf(num value, double x, ChartScale yScale) {
  if (value.isFinite && value > 0) {
    return (x: x, y: yScale.map(value.toDouble()), floorWeight: 0.0);
  }
  return (x: x, y: 1.0, floorWeight: 1.0);
}

_SparkSample _lerpLegacySample(_SparkSample a, _SparkSample b, double t) =>
    (x: b.x, y: lerpDouble(a.y, b.y, t)!, floorWeight: lerpDouble(a.floorWeight, b.floorWeight, t)!);

double _resolveLegacyY(_SparkSample s, double height, double pad) =>
    pad + s.y * (height - 2 * pad) + s.floorWeight * pad;

class _LegacySparklinePainter extends ReactivePainter {
  _LegacySparklinePainter({
    required this.target,
    required this.origin,
    required this.progress,
    required this.color,
    required this.curve,
    required this.strokeWidth,
    required this.verticalPadding,
  });

  final List<_SparkSample> target;
  final List<_SparkSample> origin;
  final Readable<double> progress;
  final Color color;
  final ChartCurve curve;
  final double strokeWidth;
  final double verticalPadding;

  @override
  void paint(Canvas canvas, Size size) {
    if (target.length < 2 || size.isEmpty) return;
    final t = progress.value;
    final pad = math.min(verticalPadding, size.height / 2);
    final points = <Offset>[
      for (var i = 0; i < target.length; i++)
        () {
          final to = target[i];
          final from = i < origin.length ? origin[i] : (x: to.x, y: 1.0, floorWeight: 1.0);
          final cur = _lerpLegacySample(from, to, t);
          return Offset(cur.x * size.width, _resolveLegacyY(cur, size.height, pad));
        }(),
    ];
    canvas.drawPath(
      curvePath(points, curve),
      Paint()
        ..color = color
        ..style = PaintingStyle.stroke
        ..strokeWidth = strokeWidth
        ..strokeJoin = StrokeJoin.round,
    );
  }
}
