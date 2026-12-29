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
import 'hover.dart';
import 'scale.dart';
import 'tooltip.dart';

/// One laid-out bar in [GlazeHourBars].
typedef HourBarRect = ({int index, num? value, Rect rect, bool isCurrent, bool missing});

/// The bar currently read by hover, touch scrub, or pin.
typedef HourBarDatum = ({int index, num? value, String label, bool isCurrent, bool pinned});

/// Computes bar rectangles using [BandScale.withGap] and [ChartScale].
///
/// Null or non-finite entries are marked [missing] with a zero-height rect at
/// the baseline (missing data is never drawn as a zero bar). Finite values
/// (including `0`) draw at least [minBarHeight] pixels tall.
List<HourBarRect> layoutHourBars(
  List<num?> values,
  Size size, {
  int? now,
  double? maxValue,
  double gap = 3,
  double minBarHeight = 2,
}) {
  if (values.isEmpty || size.isEmpty) return const [];
  final ceiling = _ceiling(values, maxValue);
  final band = BandScale.withGap(values.length, 0, size.width, gap: gap);
  final yScale = ChartScale(0, ceiling, size.height, 0);
  final barWidth = band.width;
  return [
    for (var i = 0; i < values.length; i++)
      () {
        final raw = values[i];
        final x = band.at(i);
        final isCurrent = i == now;
        if (raw == null || !raw.isFinite) {
          return (
            index: i,
            value: null,
            rect: Rect.fromLTWH(x, size.height, barWidth, 0),
            isCurrent: isCurrent,
            missing: true,
          );
        }
        final clamped = raw.toDouble().clamp(0.0, ceiling);
        final rawHeight = size.height - yScale.map(clamped);
        final h = math.min(size.height, math.max(minBarHeight, rawHeight));
        return (
          index: i,
          value: raw,
          rect: Rect.fromLTWH(x, size.height - h, barWidth, h),
          isCurrent: isCurrent,
          missing: false,
        );
      }(),
  ];
}

double _ceiling(List<num?> values, double? maxValue) {
  if (maxValue != null) return maxValue > 0 ? maxValue : 1.0;
  var peak = 0.0;
  for (final v in values) {
    if (v != null && v.isFinite && v > peak) peak = v.toDouble();
  }
  return peak > 0 ? peak : 1.0;
}

/// Hourly traffic bars built on the shared Glaze chart kernel.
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
///   locks the read bar until tapped again, tapped outside, or cleared via
///   [pinController]).
class GlazeHourBars extends StatefulWidget {
  const GlazeHourBars({
    super.key,
    required this.values,
    this.now,
    this.labels,
    this.maxValue,
    this.height = 56,
    this.gap = 3,
    this.minBarHeight = 2,
    this.color,
    this.currentColor,
    this.activeColor,
    this.release = ChartRelease.clear,
    this.holdToScrub = false,
    this.pinController,
    this.tapRegionGroupId,
    this.onActiveChanged,
    this.formatLabel,
    this.formatValue,
    this.tooltipBuilder,
  });

  /// Hourly readings (e.g. 24 bars, or 23 / 25 across DST transitions).
  /// Null / non-finite entries represent missing data and are not drawn.
  final List<num?> values;

  /// Index of the current ongoing hour, drawn in [currentColor].
  final int? now;

  /// Optional per-bar labels (e.g. local hour with timezone offset on DST).
  final List<String>? labels;

  /// Optional fixed upper bound for the y scale.
  /// When null, scales to the peak finite value in [values].
  final double? maxValue;
  final double height;
  final double gap;
  final double minBarHeight;

  /// Default bar fill; defaults to `theme.charts.series3`.
  final Color? color;

  /// Current-hour bar fill; defaults to `theme.charts.series1`.
  final Color? currentColor;

  /// Active/hovered bar and indicator fill; defaults to [currentColor].
  final Color? activeColor;
  final ChartRelease release;

  /// When true, touch scrubbing requires a long press first (for horizontal
  /// paging containers where horizontal drag switches pages).
  final bool holdToScrub;
  final ChartPinController? pinController;
  final Object? tapRegionGroupId;
  final ValueChanged<HourBarDatum?>? onActiveChanged;
  final String Function(int index)? formatLabel;
  final String Function(num value)? formatValue;
  final Widget Function(BuildContext context, HourBarDatum datum)? tooltipBuilder;

  @override
  State<GlazeHourBars> createState() => _GlazeHourBarsState();
}

class _GlazeHourBarsState extends State<GlazeHourBars> with TickerProviderStateMixin {
  late final AnimationController _progress = AnimationController.unbounded(vsync: this);
  late final ChartSpringAxis _indicatorX = ChartSpringAxis(
    this,
    spring: ChartMotion.crosshair,
    name: 'hour_bars.rule_x',
  );
  late final ChartSpringAxis _panelX = ChartSpringAxis(this, spring: ChartMotion.tooltip, name: 'hour_bars.panel_x');
  late final ChartSpringAxis _panelY = ChartSpringAxis(this, spring: ChartMotion.tooltip, name: 'hour_bars.panel_y');
  late final Listenable _panelMotion = Listenable.merge([_panelX, _panelY]);
  late final Readable<double> _phase = _progress.toReadable();

  final Signal<_ActiveBar?> _active = signal<_ActiveBar?>(null, name: 'hour_bars.active');

  late List<_BarTarget> _target;
  List<_BarTarget> _origin = const [];
  Size _lastSize = Size.zero;
  PointerDeviceKind _lastPointerKind = PointerDeviceKind.touch;
  bool _started = false;
  bool _reduced = false;
  bool _listeningKey = false;

  @override
  void initState() {
    super.initState();
    _target = _normalizeBars(widget.values, widget.maxValue);
    widget.pinController?.attach(_clear);
  }

  void _runSpring() {
    if (_reduced || _target.isEmpty) {
      _progress.value = 1;
      return;
    }
    _progress.value = 0;
    unawaited(
      _progress.animateWith(
        SpringSimulation(ChartMotion.series, 0, 1, 0, tolerance: ChartMotion.unit, snapToEnd: true),
      ),
    );
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _reduced = glazeReducedMotion(context);
    if (!_started) {
      _started = true;
      _runSpring();
    } else if (_reduced) {
      _progress.value = 1;
      final cur = _active.peek();
      if (cur != null) {
        _followIndicator(cur.index, cur.anchor, snap: true);
      }
    }
  }

  @override
  void didUpdateWidget(GlazeHourBars oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.pinController != widget.pinController) {
      oldWidget.pinController?.detach(_clear);
      widget.pinController?.attach(_clear);
    }
    final next = _normalizeBars(widget.values, widget.maxValue);
    if (!listEquals(_target, next)) {
      final t = _progress.value;
      _origin = [for (var i = 0; i < _target.length; i++) _lerpBar(_originAt(i), _target[i], t)];
      _target = next;
      _runSpring();
    }
    final cur = _active.peek();
    if (cur != null) {
      if (cur.index >= widget.values.length) {
        _setKeyListener(false);
        _active.value = null;
        _indicatorX.stop();
        _panelX.stop();
        _panelY.stop();
        _notifyDeferred(null);
      } else {
        final nextDatum = _datumFor(cur.index, pinned: cur.pinned);
        final prevDatum = _datumForFrom(oldWidget, cur.index, pinned: cur.pinned);
        if (nextDatum != prevDatum) {
          _notifyDeferred(nextDatum);
        }
      }
    }
  }

  void _notifyDeferred(HourBarDatum? datum) {
    final cb = widget.onActiveChanged;
    if (cb == null) return;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) cb(datum);
    });
  }

  _BarTarget _originAt(int i) => i < _origin.length ? _origin[i] : const (height: 0.0, missing: false);

  static String _labelForWidget(GlazeHourBars w, int i) {
    final labels = w.labels;
    if (labels != null && i < labels.length) return labels[i];
    return w.formatLabel?.call(i) ?? '${i.toString().padLeft(2, '0')}:00';
  }

  HourBarDatum _datumFor(int i, {required bool pinned}) => _datumForFrom(widget, i, pinned: pinned);

  static HourBarDatum _datumForFrom(GlazeHourBars w, int i, {required bool pinned}) =>
      (index: i, value: w.values[i], label: _labelForWidget(w, i), isCurrent: i == w.now, pinned: pinned);

  int? _indexAt(double dx) {
    if (widget.values.isEmpty || _lastSize.width <= 0) return null;
    return BandScale.withGap(widget.values.length, 0, _lastSize.width, gap: widget.gap).indexAt(dx);
  }

  double _centerOf(int index) {
    if (widget.values.isEmpty || _lastSize.width <= 0) return 0;
    return BandScale.withGap(widget.values.length, 0, _lastSize.width, gap: widget.gap).center(index);
  }

  void _followIndicator(int index, Offset anchor, {required bool snap}) {
    final cx = _centerOf(index);
    final immediate = snap || _reduced;
    _indicatorX.follow(cx, snap: immediate);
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
    _followIndicator(index, localPosition, snap: first);
    if (stateChanged) {
      widget.onActiveChanged?.call(_datumFor(index, pinned: pinned));
    }
  }

  void _clear() {
    _setKeyListener(false);
    if (_active.peek() == null) return;
    _active.value = null;
    _indicatorX.stop();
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
      if (!cur.pinned) {
        widget.onActiveChanged?.call(_datumFor(cur.index, pinned: true));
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
    _indicatorX.dispose();
    _panelX.dispose();
    _panelY.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final charts = GlazeTheme.of(context).charts;
    final barColor = widget.color ?? charts.series3;
    final currentColor = widget.currentColor ?? charts.series1;
    final activeColor = widget.activeColor ?? currentColor;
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
                      RepaintBoundary(
                        child: ReactivePaint(
                          painter: _HourBarsPainter(
                            target: _target,
                            origin: _origin,
                            progress: _phase,
                            active: _active,
                            now: widget.now,
                            gap: widget.gap,
                            minBarHeight: widget.minBarHeight,
                            color: barColor,
                            currentColor: currentColor,
                            activeColor: activeColor,
                          ),
                        ),
                      ),
                      IgnorePointer(
                        child: RepaintBoundary(
                          child: ReactivePaint(
                            painter: _HourIndicatorPainter(
                              active: _active,
                              ruleX: _indicatorX.readable,
                              color: activeColor,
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
                                active.index >= widget.values.length ||
                                size.isEmpty) {
                              return const SizedBox.shrink();
                            }
                            final datum = _datumFor(active.index, pinned: active.pinned);
                            final valueText = datum.value == null
                                ? '—'
                                : (widget.formatValue?.call(datum.value!) ?? datum.value.toString());
                            final panel =
                                widget.tooltipBuilder?.call(context, datum) ??
                                GlazeChartTooltip(
                                  title: datum.label,
                                  rows: [(label: null, value: valueText, color: null)],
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

typedef _ActiveBar = ({int index, Offset anchor, bool showTooltip, bool pinned});
typedef _BarTarget = ({double height, bool missing});

List<_BarTarget> _normalizeBars(List<num?> values, double? maxValue) {
  if (values.isEmpty) return const [];
  final ceiling = _ceiling(values, maxValue);
  final scale = ChartScale(0, ceiling, 0, 1);
  return [
    for (final v in values)
      v == null || !v.isFinite
          ? const (height: 0.0, missing: true)
          : (height: scale.map(v.toDouble().clamp(0.0, ceiling)), missing: false),
  ];
}

_BarTarget _lerpBar(_BarTarget a, _BarTarget b, double t) =>
    (height: lerpDouble(a.height, b.height, t)!, missing: b.missing);

class _HourBarsPainter extends ReactivePainter {
  _HourBarsPainter({
    required this.target,
    required this.origin,
    required this.progress,
    required this.active,
    required this.now,
    required this.gap,
    required this.minBarHeight,
    required this.color,
    required this.currentColor,
    required this.activeColor,
  });

  final List<_BarTarget> target;
  final List<_BarTarget> origin;
  final Readable<double> progress;
  final Readable<_ActiveBar?> active;
  final int? now;
  final double gap;
  final double minBarHeight;
  final Color color;
  final Color currentColor;
  final Color activeColor;

  @override
  void paint(Canvas canvas, Size size) {
    if (target.isEmpty || size.isEmpty) return;
    final t = progress.value;
    final focused = active.value?.index;
    final band = BandScale.withGap(target.length, 0, size.width, gap: gap);
    final barWidth = band.width;
    if (barWidth <= 0) return;

    for (var i = 0; i < target.length; i++) {
      final to = target[i];
      if (to.missing) continue;
      final from = i < origin.length ? origin[i] : const (height: 0.0, missing: false);
      final frac = lerpDouble(from.height, to.height, t)!.clamp(0.0, 1.0);
      final h = math.min(size.height, math.max(minBarHeight, frac * size.height));
      final x = band.at(i);
      final baseColor = i == now ? currentColor : color;
      final paintColor = focused == null ? baseColor : (i == focused ? activeColor : baseColor.withValues(alpha: 0.45));
      canvas.drawRRect(
        RRect.fromRectAndCorners(
          Rect.fromLTWH(x, size.height - h, barWidth, h),
          topLeft: const Radius.circular(2),
          topRight: const Radius.circular(2),
        ),
        Paint()..color = paintColor,
      );
    }
  }
}

class _HourIndicatorPainter extends ReactivePainter {
  _HourIndicatorPainter({required this.active, required this.ruleX, required this.color});

  final Readable<_ActiveBar?> active;
  final Readable<double> ruleX;
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final cur = active.value;
    if (cur == null || size.isEmpty) return;
    final dx = ruleX.value.clamp(0.0, size.width);
    canvas.drawLine(
      Offset(dx, 0),
      Offset(dx, size.height),
      Paint()
        ..color = color.withValues(alpha: cur.pinned ? 0.55 : 0.3)
        ..strokeWidth = 1,
    );
    if (cur.pinned) {
      canvas.drawCircle(Offset(dx, 3), 2.5, Paint()..color = color);
    }
  }
}
