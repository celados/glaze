import 'dart:async';
import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/foundation.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter/scheduler.dart';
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

/// One timestamped reading in a [LiveLineSeries].
///
/// Null or non-finite [value] represents a gap in the stream.
typedef LiveLineSample = ({DateTime time, double? value});

/// One streaming series in [GlazeLiveLineChart].
///
/// Each series [name] must be unique and [samples] must have strictly
/// increasing [LiveLineSample.time] timestamps.
typedef LiveLineSeries = ({String name, Color color, List<LiveLineSample> samples});

/// The reading at the active hover, touch scrub, or pinned position in [GlazeLiveLineChart].
typedef LiveLineChartDatum = ({DateTime time, Map<String, double?> values, bool pinned});

/// Real-time streaming line chart with continuous time-to-x scrolling,
/// head-value easing, and y-domain gliding.
///
/// Mirrors Glaze's web `LiveLineChart` motion model:
/// - **Continuous time viewport**: `x` maps continuous time across
///   `[viewportEnd - windowDuration, viewportEnd]` (`pxPerMs = width / windowMs`),
///   advancing smoothly by `dt` each frame so existing samples slide left without
///   per-append segment jumps. Samples leaving the left edge remain in the curve
///   with two-sample overscan and are clipped at `x = 0` rather than popped.
/// - **Head ease**: each newly entering sample starts at the previous sample's
///   displayed value (never `y = 0`) and chases its target via
///   `target + (display - target) * (1 - lerpSpeed) ^ (dtMs / (1000 / 60))`
///   (`ChartMotion.liveLerpSpeed = 0.08`, settling within `ChartMotion.liveSettle = 1e-3`).
/// - **Y-domain glide**: target extent uses 15% padding (3% when [exaggerate] is
///   true; flat fallback 10 / 0.04) and glides smoothly toward the new range on
///   both expansion and contraction instead of snapping in a single frame.
/// - **Interaction**: shares [GlazeLineChart]'s settled hover, touch-scrub,
///   edge-flipping desktop tooltip, click/lift pin, Escape/outside-tap release,
///   `ChartSpringAxis` crosshair, and `curveYAt` curve-locked dots.
/// - **Reduced motion**: when `glazeReducedMotion(context)` is true, viewport
///   scroll, head ease, y-domain glide, and crosshair/tooltip springs snap
///   immediately with zero active ticker frames.
/// - **Lifecycle**: the [Ticker] runs only while scrolling, easing the head, or
///   gliding the y-domain; it stops immediately when [paused], when settled, and
///   on dispose.
class GlazeLiveLineChart extends StatefulWidget {
  const GlazeLiveLineChart({
    super.key,
    required this.series,
    this.windowDuration = const Duration(seconds: 30),
    this.delay = Duration.zero,
    this.lerpSpeed = ChartMotion.liveLerpSpeed,
    this.exaggerate = false,
    this.area = true,
    this.curve = ChartCurve.monotone,
    this.height = 160,
    this.paused = false,
    this.showHeadDot = true,
    this.crosshairColor,
    this.release = ChartRelease.clear,
    this.holdToScrub = false,
    this.pinController,
    this.tapRegionGroupId,
    this.onActiveChanged,
    this.formatTime,
    this.formatValue,
    this.tooltipBuilder,
  }) : assert(windowDuration > Duration.zero),
       assert(delay >= Duration.zero),
       assert(lerpSpeed > 0 && lerpSpeed <= 1);

  /// Streaming series with strictly increasing sample timestamps per series.
  final List<LiveLineSeries> series;

  /// Visible horizontal time span (defaults to 30 seconds).
  final Duration windowDuration;

  /// Optional lookahead lag behind the latest sample timestamp.
  ///
  /// When [Duration.zero] (default), the newest sample animates directly at the
  /// right edge with head ease; when positive, samples in `[viewportEnd, latest]`
  /// glide smoothly into view across the clipped right edge.
  final Duration delay;

  /// Per-60fps-frame exponential smoothing factor (`0 < lerpSpeed <= 1`) for the
  /// head ease and y-domain glide. Defaults to `0.08`.
  final double lerpSpeed;

  /// When true, uses tight 3% vertical padding (flat fallback 0.04) instead of
  /// the default 15% padding (flat fallback 10).
  final bool exaggerate;

  /// Whether to paint a translucent vertical-fade area fill beneath each line.
  final bool area;

  /// Curve interpolation mode. Defaults to [ChartCurve.monotone].
  final ChartCurve curve;

  /// Plot height in logical pixels.
  final double height;

  /// Freezes scrolling, head easing, and y-domain gliding with zero ticker frames.
  final bool paused;

  /// Whether to draw the live tip dot and halo at each series' rightmost point.
  final bool showHeadDot;

  /// Crosshair rule color; defaults to `theme.charts.crosshair`.
  final Color? crosshairColor;

  /// Controls touch-lift behavior (`clear` returns to idle; `pin` locks).
  final ChartRelease release;

  /// When true, touch scrubbing requires a long press first.
  final bool holdToScrub;

  /// Optional controller allowing external clearing of a pinned datum.
  final ChartPinController? pinController;

  /// Optional [TapRegion] group for outside-tap pin dismissal.
  final Object? tapRegionGroupId;

  /// Called when the hovered, scrubbed, or pinned reading changes.
  final ValueChanged<LiveLineChartDatum?>? onActiveChanged;

  /// Formats timestamps for the default desktop tooltip header.
  final String Function(DateTime time)? formatTime;

  /// Formats series values for the default desktop tooltip rows.
  final String Function(String seriesName, double value)? formatValue;

  /// Optional custom floating tooltip builder (desktop mouse hover/pin only).
  final Widget Function(BuildContext context, LiveLineChartDatum datum)? tooltipBuilder;

  @override
  State<GlazeLiveLineChart> createState() => _LiveLineState();
}

class _EasingSample {
  _EasingSample({required this.current, required this.target, required this.span});

  double current;
  final double target;
  final double span;
}

class _SeriesMotion {
  int? activatedUpToMs;
  final Map<int, _EasingSample> easing = {};
}

typedef _LiveActive = ({Offset anchor, double? pinnedTimeMs, bool showTooltip, bool pinned});

class _LiveLineState extends State<GlazeLiveLineChart> with TickerProviderStateMixin {
  late final Ticker _ticker = createTicker(_onTick);
  late final ChartSpringAxis _rule = ChartSpringAxis(this, spring: ChartMotion.crosshair, name: 'live_line.rule_x');
  late final ChartSpringAxis _panelX = ChartSpringAxis(this, spring: ChartMotion.tooltip, name: 'live_line.panel_x');
  late final ChartSpringAxis _panelY = ChartSpringAxis(this, spring: ChartMotion.tooltip, name: 'live_line.panel_y');
  late final Listenable _panelMotion = Listenable.merge([_panelX, _panelY]);

  final Signal<int> _frame = signal<int>(0, name: 'live_line.frame');
  final Signal<_LiveActive?> _active = signal<_LiveActive?>(null, name: 'live_line.active');
  late final Computed<bool> _scrubbing = computed(() => _active.value != null, name: 'live_line.scrubbing');
  final Signal<LiveLineChartDatum?> _activeDatum = signal<LiveLineChartDatum?>(null, name: 'live_line.datum');

  final Map<String, _SeriesMotion> _seriesMotion = {};
  final List<Offset> _paintRunScratch = [];
  final List<Offset> _ruleRunScratch = [];
  final Map<int, Paint> _strokePaints = {};
  final Map<int, Paint> _headDotPaints = {};
  final Map<int, Paint> _headHaloPaints = {};
  final Map<int, Paint> _headDimDotPaints = {};
  final Map<int, Paint> _headDimHaloPaints = {};
  final Map<int, Paint> _ruleDotPaints = {};
  final Map<(int, double), Paint> _areaPaints = {};

  Duration? _lastTickElapsed;
  double? _viewportEndMs;
  double? _targetEndMs;
  double _yMin = 0;
  double _yMax = 100;
  double _targetYMin = 0;
  double _targetYMax = 100;
  bool _hasYDomain = false;
  bool _firstSampleIsUtc = false;

  Size _lastSize = Size.zero;
  PointerDeviceKind _lastPointerKind = PointerDeviceKind.touch;
  bool _reduced = false;
  bool _listeningKey = false;

  double get _windowMs => widget.windowDuration.inMilliseconds.toDouble();
  double get _delayMs => widget.delay.inMilliseconds.toDouble();

  @override
  void initState() {
    super.initState();
    _syncData(initial: true);
    widget.pinController?.attach(_clear);
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final nextReduced = glazeReducedMotion(context);
    if (nextReduced == _reduced) return;
    _reduced = nextReduced;
    if (_reduced) {
      _snapAll();
      final cur = _active.peek();
      if (cur != null) {
        final rx = _ruleTarget(cur);
        _rule.follow(rx, snap: true);
        _panelX.follow(cur.pinned ? rx : cur.anchor.dx, snap: true);
        _panelY.follow(cur.anchor.dy, snap: true);
      }
    } else {
      _syncTicker();
    }
  }

  @override
  void didUpdateWidget(GlazeLiveLineChart oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.pinController != widget.pinController) {
      oldWidget.pinController?.detach(_clear);
      widget.pinController?.attach(_clear);
    }

    // Refresh reduced-motion before syncing data: didUpdateWidget runs before
    // didChangeDependencies when an ancestor MediaQuery and widget props update together.
    _reduced = glazeReducedMotion(context);

    final wasPaused = oldWidget.paused;
    _syncData(initial: false);

    if (widget.paused) {
      _stopTicker();
    } else {
      // If unpausing after a backlog larger than a full window, jump to current
      // target so the user is not stuck replaying stale history.
      if (wasPaused && _viewportEndMs != null && _targetEndMs != null) {
        if (_targetEndMs! - _viewportEndMs! > _windowMs) {
          _snapAll();
        }
      }
      _syncTicker();
    }

    // Refresh active datum if hovering/pinned while data changed.
    final cur = _active.peek();
    if (cur != null && !_lastSize.isEmpty) {
      if (_viewportEndMs == null) {
        _setKeyListener(false);
        _rule.stop();
        _panelX.stop();
        _panelY.stop();
        _notifyDeferred(null, clearActive: true);
      } else {
        final dx = cur.pinned && cur.pinnedTimeMs != null
            ? _xOfTime(cur.pinnedTimeMs!, _lastSize.width)
            : _rule.value.clamp(0.0, _lastSize.width).toDouble();
        if (cur.pinned && dx < 0) {
          _setKeyListener(false);
          _rule.stop();
          _panelX.stop();
          _panelY.stop();
          _notifyDeferred(null, clearActive: true);
        } else {
          final nextDatum = _datumAtX(dx, _lastSize, pinned: cur.pinned);
          final prevDatum = _activeDatum.peek();
          if (nextDatum != null && (prevDatum == null || !_datumEquals(prevDatum, nextDatum))) {
            _notifyDeferred(nextDatum, clearActive: false);
          }
        }
      }
    }
  }

  void _notifyDeferred(LiveLineChartDatum? datum, {required bool clearActive}) {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      if (clearActive) {
        _active.value = null;
        _activeDatum.value = null;
      } else {
        _activeDatum.value = datum;
      }
      widget.onActiveChanged?.call(datum);
    });
  }

  void _syncData({required bool initial}) {
    assert(widget.series.map((s) => s.name).toSet().length == widget.series.length);
    assert(() {
      for (final s in widget.series) {
        for (var i = 1; i < s.samples.length; i++) {
          if (s.samples[i].time.millisecondsSinceEpoch <= s.samples[i - 1].time.millisecondsSinceEpoch) {
            return false;
          }
        }
      }
      return true;
    }(), 'GlazeLiveLineChart sample timestamps must be strictly increasing per series');

    double? earliestMs;
    double? latestMs;
    for (final s in widget.series) {
      if (s.samples.isEmpty) continue;
      final first = s.samples.first.time;
      if (earliestMs == null) _firstSampleIsUtc = first.isUtc;
      final fMs = first.millisecondsSinceEpoch.toDouble();
      final lMs = s.samples.last.time.millisecondsSinceEpoch.toDouble();
      if (earliestMs == null || fMs < earliestMs) earliestMs = fMs;
      if (latestMs == null || lMs > latestMs) latestMs = lMs;
    }

    if (earliestMs == null || latestMs == null) {
      _viewportEndMs = null;
      _targetEndMs = null;
      _hasYDomain = false;
      _seriesMotion.clear();
      _stopTicker();
      return;
    }

    final nextTargetEnd = math.max(earliestMs, latestMs - _delayMs);
    final isReset = initial || _viewportEndMs == null || latestMs < _viewportEndMs! - 1e-6;

    if (isReset) {
      _viewportEndMs = nextTargetEnd;
      _targetEndMs = nextTargetEnd;
      _seriesMotion.clear();
      for (final s in widget.series) {
        final motion = _SeriesMotion()..activatedUpToMs = _lastTimeAtOrBefore(s.samples, nextTargetEnd);
        _seriesMotion[s.name] = motion;
      }
      _updateTargetYDomain();
      _yMin = _targetYMin;
      _yMax = _targetYMax;
      _hasYDomain = true;
      _stopTicker();
      return;
    }

    // Prune motion entries for series that were removed.
    final names = {for (final s in widget.series) s.name};
    _seriesMotion.removeWhere((k, _) => !names.contains(k));
    for (final s in widget.series) {
      _seriesMotion.putIfAbsent(s.name, _SeriesMotion.new);
    }

    _targetEndMs = nextTargetEnd;

    if (_reduced) {
      _snapAll();
      return;
    }

    if (!widget.paused) {
      _activateReadySamples();
      _updateTargetYDomain();
      if (!_hasYDomain) {
        _yMin = _targetYMin;
        _yMax = _targetYMax;
        _hasYDomain = true;
      }
    }
  }

  void _snapAll() {
    _stopTicker();
    if (_targetEndMs == null) return;
    _viewportEndMs = _targetEndMs;
    for (final s in widget.series) {
      final motion = _seriesMotion.putIfAbsent(s.name, _SeriesMotion.new);
      motion.easing.clear();
      motion.activatedUpToMs = _lastTimeAtOrBefore(s.samples, _viewportEndMs!);
    }
    _updateTargetYDomain();
    _yMin = _targetYMin;
    _yMax = _targetYMax;
    _hasYDomain = true;
  }

  void _activateReadySamples() {
    final endMs = _viewportEndMs;
    if (endMs == null) return;
    for (final s in widget.series) {
      final samples = s.samples;
      if (samples.isEmpty) continue;
      final motion = _seriesMotion.putIfAbsent(s.name, _SeriesMotion.new);
      final afterMs = motion.activatedUpToMs;
      var idx = afterMs == null ? 0 : _upperBound(samples, afterMs.toDouble());
      while (idx < samples.length) {
        final sample = samples[idx];
        final sampleMs = sample.time.millisecondsSinceEpoch;
        if (idx > 0) {
          final prevMs = samples[idx - 1].time.millisecondsSinceEpoch;
          // Future burst samples wait until the viewport reaches their predecessor.
          if (endMs < prevMs - 1e-6) break;
        } else if (sampleMs > endMs + 1e-6 && _delayMs > 0) {
          break;
        }
        final val = sample.value;
        if (val != null && val.isFinite) {
          final startVal = _previousDisplayedValue(samples, idx, motion);
          if (startVal != null) {
            final delta = (val - startVal).abs();
            if (delta > 1e-9 && !_reduced) {
              motion.easing[sampleMs] = _EasingSample(current: startVal, target: val, span: math.max(1e-6, delta));
            }
          }
        }
        motion.activatedUpToMs = sampleMs;
        idx++;
      }
    }
  }

  double? _previousDisplayedValue(List<LiveLineSample> samples, int idx, _SeriesMotion motion) {
    for (var i = idx - 1; i >= 0; i--) {
      final v = samples[i].value;
      if (v != null && v.isFinite) {
        final ms = samples[i].time.millisecondsSinceEpoch;
        return motion.easing[ms]?.current ?? v;
      }
    }
    return null;
  }

  void _updateTargetYDomain() {
    final endMs = _viewportEndMs;
    if (endMs == null) {
      _targetYMin = 0;
      _targetYMax = 100;
      return;
    }
    final startMs = endMs - _windowMs;
    var minVal = double.infinity;
    var maxVal = double.negativeInfinity;

    void include(double? v) {
      if (v == null || !v.isFinite) return;
      if (v < minVal) minVal = v;
      if (v > maxVal) maxVal = v;
    }

    for (final s in widget.series) {
      final samples = s.samples;
      if (samples.isEmpty) continue;
      final firstVis = _lowerBound(samples, startMs);
      final firstAfter = _upperBound(samples, endMs);
      for (var i = firstVis; i < firstAfter; i++) {
        include(samples[i].value);
      }
      // Include the incoming head sample's target so the domain glides in sync
      // with the head ease as the new segment grows.
      if (firstAfter < samples.length && _delayMs == 0) {
        include(samples[firstAfter].value);
      }
    }

    if (!minVal.isFinite || !maxVal.isFinite) {
      _targetYMin = 0;
      _targetYMax = 100;
      return;
    }
    final raw = maxVal - minVal;
    final pad = raw > 0
        ? raw * (widget.exaggerate ? ChartMotion.liveDomainExaggeratePadFraction : ChartMotion.liveDomainPadFraction)
        : (widget.exaggerate ? ChartMotion.liveDomainExaggerateFlatPad : ChartMotion.liveDomainFlatPad);
    _targetYMin = minVal - pad;
    _targetYMax = maxVal + pad;
  }

  bool _needsTick() {
    if (widget.paused || _reduced) return false;
    final endMs = _viewportEndMs;
    final targetMs = _targetEndMs;
    if (endMs == null || targetMs == null) return false;
    if (endMs < targetMs - 1e-6) return true;
    for (final m in _seriesMotion.values) {
      if (m.easing.isNotEmpty) return true;
    }
    if (_hasYDomain) {
      final span = math.max(1e-6, _targetYMax - _targetYMin);
      if ((_yMin - _targetYMin).abs() > span * ChartMotion.liveSettle ||
          (_yMax - _targetYMax).abs() > span * ChartMotion.liveSettle) {
        return true;
      }
    }
    return false;
  }

  void _syncTicker() {
    if (_needsTick()) {
      if (!_ticker.isActive) {
        _lastTickElapsed = null;
        unawaited(_ticker.start());
      }
    } else {
      _stopTicker();
    }
  }

  void _stopTicker() {
    if (_ticker.isActive) _ticker.stop();
    _lastTickElapsed = null;
  }

  void _onTick(Duration elapsed) {
    final prev = _lastTickElapsed;
    _lastTickElapsed = elapsed;
    if (prev == null) {
      if (!_needsTick()) _stopTicker();
      return;
    }
    final dtMs = (elapsed - prev).inMicroseconds / Duration.microsecondsPerMillisecond;
    if (dtMs <= 0) return;

    final endMs = _viewportEndMs;
    final targetMs = _targetEndMs;
    if (endMs == null || targetMs == null || widget.paused || _reduced) {
      _stopTicker();
      return;
    }

    // 1. Advance continuous time viewport smoothly at 1:1 speed (no segment jumps).
    if (endMs < targetMs) {
      _viewportEndMs = math.min(targetMs, endMs + dtMs);
    }

    // 2. Activate any newly reached head/burst samples from their predecessor's displayed y.
    _activateReadySamples();

    // 3. Step head ease using web Glaze's closed-form 60fps exponential lerp.
    //    Source: src/motion/chart/live-head-ease.ts:2-4,8 & live-frame-build.ts:151-154,201.
    final easeDtMs = math.min(dtMs, 2000.0);
    final decay = math.pow(1.0 - widget.lerpSpeed, easeDtMs / ChartMotion.liveFrameMs).toDouble();
    final alpha = 1.0 - decay;

    for (final motion in _seriesMotion.values) {
      if (motion.easing.isEmpty) continue;
      final settled = <int>[];
      for (final entry in motion.easing.entries) {
        final s = entry.value;
        s.current = s.target + (s.current - s.target) * decay;
        if ((s.current - s.target).abs() <= s.span * ChartMotion.liveSettle) {
          settled.add(entry.key);
        }
      }
      for (final k in settled) {
        motion.easing.remove(k);
      }
    }

    // 4. Glide y-domain smoothly toward the current window's target range.
    _updateTargetYDomain();
    if (_hasYDomain) {
      final span = math.max(1e-6, _targetYMax - _targetYMin);
      final nextMin = _yMin + (_targetYMin - _yMin) * alpha;
      final nextMax = _yMax + (_targetYMax - _yMax) * alpha;
      _yMin = (nextMin - _targetYMin).abs() <= span * ChartMotion.liveSettle ? _targetYMin : nextMin;
      _yMax = (nextMax - _targetYMax).abs() <= span * ChartMotion.liveSettle ? _targetYMax : nextMax;
    }

    // 5. Notify ReactivePaint leaves.
    _frame.value = _frame.peek() + 1;

    // 6. Update active hover/pin datum if active while scrolling.
    final cur = _active.peek();
    if (cur != null && !_lastSize.isEmpty) {
      if (cur.pinned && cur.pinnedTimeMs != null) {
        final px = _xOfTime(cur.pinnedTimeMs!, _lastSize.width);
        if (px < 0) {
          _clear();
        } else {
          _rule.follow(px, snap: true);
          _panelX.follow(px, snap: true);
          final datum = _datumAtX(px, _lastSize, pinned: true);
          if (datum != null) _publishDatumIfChanged(datum);
        }
      } else {
        final dx = cur.anchor.dx.clamp(0.0, _lastSize.width).toDouble();
        final datum = _datumAtX(dx, _lastSize, pinned: false);
        if (datum != null) _publishDatumIfChanged(datum);
      }
    }

    // 7. Stop ticker immediately when settled (zero idle frames).
    if (!_needsTick()) {
      _stopTicker();
    }
  }

  void _publishDatumIfChanged(LiveLineChartDatum next) {
    final prev = _activeDatum.peek();
    if (prev != null && _datumEquals(prev, next)) return;
    _activeDatum.value = next;
    widget.onActiveChanged?.call(next);
  }

  static bool _datumEquals(LiveLineChartDatum a, LiveLineChartDatum b) =>
      a.time == b.time && a.pinned == b.pinned && mapEquals(a.values, b.values);

  double _xOfTime(double timeMs, double width) {
    final endMs = _viewportEndMs;
    if (endMs == null || width <= 0) return 0;
    final startMs = endMs - _windowMs;
    return (timeMs - startMs) / _windowMs * width;
  }

  double _timeOfX(double dx, double width) {
    final endMs = _viewportEndMs ?? 0;
    if (width <= 0) return endMs;
    final startMs = endMs - _windowMs;
    return startMs + (dx.clamp(0.0, width) / width) * _windowMs;
  }

  double _displayedValueOf(LiveLineSeries series, LiveLineSample sample) {
    final ms = sample.time.millisecondsSinceEpoch;
    final motion = _seriesMotion[series.name];
    return motion?.easing[ms]?.current ?? sample.value!;
  }

  /// Visits each contiguous visible run of [series] in pixel coordinates using
  /// [buffer] (reused across calls to avoid per-frame list allocation).
  ///
  /// Returns the rightmost drawn point (head) if visible within `[0, size.width]`.
  Offset? _forEachRun(LiveLineSeries series, Size size, List<Offset> buffer, void Function(List<Offset> run) visit) {
    final endMs = _viewportEndMs;
    if (endMs == null || series.samples.isEmpty || size.isEmpty) return null;
    final samples = series.samples;
    final startMs = endMs - _windowMs;
    final pxPerMs = size.width / _windowMs;
    final yScale = ChartScale(_yMin, _yMax, size.height, 0);

    // Keep 2 overscan samples left of windowStart so curves and tangents slide
    // smoothly under the clipped left edge instead of popping.
    final firstVis = _lowerBound(samples, startMs);
    final startIdx = math.max(0, firstVis - 2);
    final firstAfter = _upperBound(samples, endMs);

    final bufferedMode = _delayMs > 0;
    final endExclusive = bufferedMode ? math.min(samples.length, firstAfter + 2) : firstAfter;

    Offset? headPoint;
    buffer.clear();

    for (var i = startIdx; i < endExclusive; i++) {
      final sample = samples[i];
      final v = sample.value;
      if (v == null || !v.isFinite) {
        if (buffer.isNotEmpty) {
          visit(buffer);
          buffer.clear();
        }
        continue;
      }
      final x = (sample.time.millisecondsSinceEpoch - startMs) * pxPerMs;
      final y = yScale.map(_displayedValueOf(series, sample));
      final pt = Offset(x, y);
      buffer.add(pt);
      if (x <= size.width + 1e-6) {
        headPoint = pt;
      }
    }

    // Live head mode (delay == 0): grow the newest segment from the last committed
    // sample to the right edge at the head-eased y value.
    if (!bufferedMode && firstAfter < samples.length) {
      final incoming = samples[firstAfter];
      final v = incoming.value;
      if (v != null && v.isFinite) {
        final headY = yScale.map(_displayedValueOf(series, incoming));
        final head = Offset(size.width, headY);
        if (buffer.isEmpty) {
          buffer.add(head);
        } else if (head.dx - buffer.last.dx > 1e-3) {
          buffer.add(head);
        } else {
          buffer[buffer.length - 1] = Offset(buffer.last.dx, headY);
        }
        headPoint = buffer.last;
      }
    }

    if (buffer.isNotEmpty) {
      visit(buffer);
      buffer.clear();
    }

    if (headPoint != null && (headPoint.dx < -1e-6 || headPoint.dx > size.width + 1e-6)) {
      return null;
    }
    return headPoint;
  }

  double? _seriesYAt(LiveLineSeries series, Size size, double dx, List<Offset> buffer) {
    double? found;
    _forEachRun(series, size, buffer, (run) {
      if (found != null) return;
      if (run.length == 1) {
        if ((dx - run.first.dx).abs() <= 0.5) {
          found = run.first.dy;
        }
        return;
      }
      found = curveYAt(run, widget.curve, dx);
    });
    return found;
  }

  LiveLineChartDatum? _datumAtX(double dx, Size size, {required bool pinned}) {
    final endMs = _viewportEndMs;
    if (endMs == null || size.isEmpty) return null;
    final clampedDx = dx.clamp(0.0, size.width).toDouble();
    final timeMs = _timeOfX(clampedDx, size.width);
    final yScale = ChartScale(_yMin, _yMax, size.height, 0);
    final values = <String, double?>{};
    for (final s in widget.series) {
      final dy = _seriesYAt(s, size, clampedDx, _ruleRunScratch);
      values[s.name] = dy == null ? null : yScale.invert(dy);
    }
    return (
      time: DateTime.fromMillisecondsSinceEpoch(timeMs.round(), isUtc: _firstSampleIsUtc),
      values: values,
      pinned: pinned,
    );
  }

  double _ruleTarget(_LiveActive active) {
    if (active.pinned && active.pinnedTimeMs != null && _lastSize.width > 0) {
      return _xOfTime(active.pinnedTimeMs!, _lastSize.width).clamp(0.0, _lastSize.width).toDouble();
    }
    return active.anchor.dx.clamp(0.0, _lastSize.width).toDouble();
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
    if (_viewportEndMs == null || _lastSize.isEmpty) return;
    final prev = _active.peek();
    final first = prev == null;
    final dx = localPosition.dx.clamp(0.0, _lastSize.width).toDouble();
    final timeMs = _timeOfX(dx, _lastSize.width);
    final nextActive = (
      anchor: localPosition,
      pinnedTimeMs: pinned ? timeMs : null,
      showTooltip: showTooltip,
      pinned: pinned,
    );
    _active.value = nextActive;
    _setKeyListener(pinned);

    final immediate = first || _reduced;
    _rule.follow(dx, snap: immediate);
    _panelX.follow(localPosition.dx, snap: immediate);
    _panelY.follow(localPosition.dy, snap: immediate);

    final datum = _datumAtX(dx, _lastSize, pinned: pinned);
    if (datum != null) {
      final prevDatum = _activeDatum.peek();
      if (haptic && !first && prevDatum != null && prevDatum.time != datum.time) {
        unawaited(HapticFeedback.selectionClick());
      }
      _publishDatumIfChanged(datum);
    }
  }

  void _clear() {
    _setKeyListener(false);
    if (_active.peek() == null) return;
    _active.value = null;
    _activeDatum.value = null;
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
      final dx = _rule.value.clamp(0.0, _lastSize.width).toDouble();
      final pinnedTimeMs = _timeOfX(dx, _lastSize.width);
      _active.value = (anchor: cur.anchor, pinnedTimeMs: pinnedTimeMs, showTooltip: cur.showTooltip, pinned: true);
      _setKeyListener(true);
      _rule.follow(dx, snap: _reduced);
      final datum = _datumAtX(dx, _lastSize, pinned: true);
      if (datum != null) _publishDatumIfChanged(datum);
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
    if (_viewportEndMs == null || _lastSize.isEmpty) return;
    final cur = _active.peek();
    if (!isMouse && widget.release == ChartRelease.clear) {
      _clear();
      return;
    }
    if (cur != null && cur.pinned && cur.pinnedTimeMs != null) {
      final pinnedX = _xOfTime(cur.pinnedTimeMs!, _lastSize.width);
      if ((details.localPosition.dx - pinnedX).abs() <= 10.0) {
        _clear();
        return;
      }
    }
    _select(details.localPosition, showTooltip: isMouse, pinned: true);
  }

  Paint _strokePaintFor(Color color) => _strokePaints.putIfAbsent(
    color.toARGB32(),
    () => Paint()
      ..color = color
      ..strokeWidth = 2
      ..style = PaintingStyle.stroke
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round,
  );

  Paint _areaPaintFor(Color color, double height) {
    final key = (color.toARGB32(), height);
    return _areaPaints.putIfAbsent(
      key,
      () => Paint()
        ..style = PaintingStyle.fill
        ..shader = ui.Gradient.linear(Offset.zero, Offset(0, height), [
          color.withValues(alpha: 0.13),
          color.withValues(alpha: 0.0),
        ]),
    );
  }

  Paint _headDotPaintFor(Color color, {required bool dimmed}) {
    final map = dimmed ? _headDimDotPaints : _headDotPaints;
    final alpha = dimmed ? 0.25 : 1.0;
    return map.putIfAbsent(
      color.toARGB32(),
      () => Paint()
        ..color = color.withValues(alpha: color.a * alpha)
        ..style = PaintingStyle.fill,
    );
  }

  Paint _headHaloPaintFor(Color color, {required bool dimmed}) {
    final map = dimmed ? _headDimHaloPaints : _headHaloPaints;
    final alpha = dimmed ? 0.14 * 0.25 : 0.14;
    return map.putIfAbsent(
      color.toARGB32(),
      () => Paint()
        ..color = color.withValues(alpha: color.a * alpha)
        ..style = PaintingStyle.fill,
    );
  }

  Paint _ruleDotPaintFor(Color color) => _ruleDotPaints.putIfAbsent(
    color.toARGB32(),
    () => Paint()
      ..color = color
      ..style = PaintingStyle.fill,
  );

  static String _defaultFormatTime(DateTime t) {
    final h = t.hour.toString().padLeft(2, '0');
    final m = t.minute.toString().padLeft(2, '0');
    final s = t.second.toString().padLeft(2, '0');
    return '$h:$m:$s';
  }

  @override
  void dispose() {
    _setKeyListener(false);
    widget.pinController?.detach(_clear);
    _ticker.dispose();
    _rule.dispose();
    _panelX.dispose();
    _panelY.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = GlazeTheme.of(context);
    final ruleColor = widget.crosshairColor ?? theme.charts.crosshair;
    final ringColor = theme.charts.indicatorSecondary;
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
                          painter: _LiveLinesPainter(
                            state: this,
                            frame: _frame,
                            scrubbing: _scrubbing,
                            ringColor: ringColor,
                          ),
                        ),
                      ),
                      IgnorePointer(
                        child: RepaintBoundary(
                          child: ReactivePaint(
                            painter: _LiveRulePainter(
                              state: this,
                              frame: _frame,
                              active: _active,
                              x: _rule.readable,
                              ruleColor: ruleColor,
                              ringColor: ringColor,
                            ),
                          ),
                        ),
                      ),
                      IgnorePointer(
                        child: Reactive(
                          builder: (context) {
                            final active = _active.value;
                            if (active == null || !active.showTooltip || size.isEmpty) {
                              return const SizedBox.shrink();
                            }
                            final datum = _activeDatum.value;
                            if (datum == null) return const SizedBox.shrink();
                            final panel =
                                widget.tooltipBuilder?.call(context, datum) ??
                                GlazeChartTooltip(
                                  title: widget.formatTime?.call(datum.time) ?? _defaultFormatTime(datum.time),
                                  rows: [
                                    for (final s in widget.series)
                                      (
                                        label: s.name,
                                        color: s.color,
                                        value: datum.values[s.name] != null
                                            ? (widget.formatValue?.call(s.name, datum.values[s.name]!) ??
                                                  datum.values[s.name]!.toStringAsFixed(1))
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

int? _lastTimeAtOrBefore(List<LiveLineSample> samples, double timeMs) {
  final idx = _upperBound(samples, timeMs) - 1;
  return idx >= 0 ? samples[idx].time.millisecondsSinceEpoch : null;
}

/// First index with `samples[i].time >= timeMs`.
int _lowerBound(List<LiveLineSample> samples, double timeMs) {
  var lo = 0;
  var hi = samples.length;
  while (lo < hi) {
    final mid = (lo + hi) >> 1;
    if (samples[mid].time.millisecondsSinceEpoch < timeMs) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  return lo;
}

/// First index with `samples[i].time > timeMs`.
int _upperBound(List<LiveLineSample> samples, double timeMs) {
  var lo = 0;
  var hi = samples.length;
  while (lo < hi) {
    final mid = (lo + hi) >> 1;
    if (samples[mid].time.millisecondsSinceEpoch <= timeMs) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  return lo;
}

class _LiveLinesPainter extends ReactivePainter {
  _LiveLinesPainter({required this.state, required this.frame, required this.scrubbing, required this.ringColor});

  final _LiveLineState state;
  final Readable<int> frame;
  final Readable<bool> scrubbing;
  final Color ringColor;

  @override
  void paint(Canvas canvas, Size size) {
    // Subscribe to viewport scroll/ease ticks.
    frame.value;
    if (size.isEmpty || state._viewportEndMs == null) return;
    final chart = state.widget;
    final dimmed = chart.showHeadDot && scrubbing.value;

    canvas.save();
    canvas.clipRect(Offset.zero & size);

    final ringPaint = Paint()
      ..color = ringColor.withValues(alpha: dimmed ? ringColor.a * 0.25 : ringColor.a)
      ..style = PaintingStyle.fill;

    for (final series in chart.series) {
      final ink = state._strokePaintFor(series.color);
      final fillPaint = chart.area ? state._areaPaintFor(series.color, size.height) : null;
      final head = state._forEachRun(series, size, state._paintRunScratch, (run) {
        if (run.length == 1) {
          canvas.drawCircle(run.first, 2, state._ruleDotPaintFor(series.color));
          return;
        }
        final path = curvePath(run, chart.curve);
        if (fillPaint != null) {
          final fill = Path.from(path)
            ..lineTo(run.last.dx, size.height)
            ..lineTo(run.first.dx, size.height)
            ..close();
          canvas.drawPath(fill, fillPaint);
        }
        canvas.drawPath(path, ink);
      });

      if (chart.showHeadDot && head != null) {
        // Matches web Glaze live-tip.ts:89-103 (halo r+2, dot with background ring, dimmed to 0.25 while scrubbing).
        canvas.drawCircle(head, 6.0, state._headHaloPaintFor(series.color, dimmed: dimmed));
        canvas.drawCircle(head, 4.5, ringPaint);
        canvas.drawCircle(head, 3.5, state._headDotPaintFor(series.color, dimmed: dimmed));
      }
    }

    canvas.restore();
  }
}

class _LiveRulePainter extends ReactivePainter {
  _LiveRulePainter({
    required this.state,
    required this.frame,
    required this.active,
    required this.x,
    required this.ruleColor,
    required this.ringColor,
  });

  final _LiveLineState state;
  final Readable<int> frame;
  final Readable<_LiveActive?> active;
  final Readable<double> x;
  final Color ruleColor;
  final Color ringColor;

  @override
  void paint(Canvas canvas, Size size) {
    final cur = active.value;
    // Return before reading `frame` so the hover layer unsubscribes from scroll
    // ticks and does zero repaints while no pointer/pin is active.
    if (cur == null || size.isEmpty || state._viewportEndMs == null) return;
    frame.value;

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

    final ringPaint = Paint()..color = ringColor;
    for (final series in state.widget.series) {
      final dy = state._seriesYAt(series, size, dx, state._ruleRunScratch);
      if (dy == null) continue;
      final center = Offset(dx, dy);
      canvas.drawCircle(center, 4.5, ringPaint);
      canvas.drawCircle(center, 3.0, state._ruleDotPaintFor(series.color));
    }
  }
}
