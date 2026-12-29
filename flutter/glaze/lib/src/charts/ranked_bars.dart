import 'dart:async';
import 'dart:math' as math;
import 'dart:ui' show FontFeature, lerpDouble;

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

/// Coverage state of a ranked bar entry.
enum RankedBarCoverage {
  /// Exact measurement (`lowerBound == upperBound`, no partial rows).
  exact,

  /// Provable [lowerBound] with a known higher [upperBound]; draws a hatched
  /// extension from [lowerBound] to [upperBound].
  bounded,

  /// Provable [lowerBound] with no known upper bound (or partial rows with no
  /// higher upper bound); draws only the solid lower-bound bar and labels as
  /// "at least".
  atLeast,

  /// No estimate available (`lowerBound` null or non-finite). Placed last,
  /// never treated as zero, and labelled with the caller's `incompleteLabel`.
  incomplete,
}

/// One Top-N candidate (app, destination, or exit) with optional coverage bounds.
class RankedBarEntry {
  const RankedBarEntry({
    required this.id,
    required this.label,
    this.lowerBound,
    this.upperBound,
    this.partialCount = 0,
  });

  /// Stable identifier across updates for spring retargeting.
  final String id;

  /// Display label (e.g. app name, destination host, exit tag).
  final String label;

  /// Provable lower bound (`bytes_lo`). Null or non-finite means missing data
  /// (never treated as zero).
  final double? lowerBound;

  /// Provable upper bound (`bytes_hi`) when known. Null means unbounded above.
  final double? upperBound;

  /// Count of underlying rows with partial coverage (`0` when fully covered).
  final int partialCount;

  @override
  bool operator ==(Object other) =>
      other is RankedBarEntry &&
      other.id == id &&
      other.label == label &&
      other.lowerBound == lowerBound &&
      other.upperBound == upperBound &&
      other.partialCount == partialCount;

  @override
  int get hashCode => Object.hash(id, label, lowerBound, upperBound, partialCount);
}

/// One sorted, scaled row in [RankedBarsModel].
class RankedBarRow {
  const RankedBarRow({
    required this.entry,
    required this.rank,
    required this.coverage,
    required this.lowerBound,
    required this.upperBound,
    required this.solidFraction,
    required this.hatchStartFraction,
    required this.hatchEndFraction,
    required this.valueText,
  });

  final RankedBarEntry entry;
  final int rank;
  final RankedBarCoverage coverage;
  final double? lowerBound;
  final double? upperBound;

  /// Normalized solid bar extent in `[0, 1]` on the shared zero scale; `null`
  /// when [coverage] is [RankedBarCoverage.incomplete].
  final double? solidFraction;

  /// Normalized start of hatched extension in `[0, 1]`; `null` if no hatch.
  final double? hatchStartFraction;

  /// Normalized end of hatched extension in `[0, 1]`; `null` if no hatch.
  final double? hatchEndFraction;

  /// Formatted readout text built exclusively from caller-supplied labels/formatters.
  final String valueText;

  bool get hasEstimate => coverage != RankedBarCoverage.incomplete;
  bool get hasHatch => hatchStartFraction != null && hatchEndFraction != null;

  /// Pixel solid bar rect inside a horizontal track of [trackWidth] × [barHeight].
  Rect? solidRect(double trackWidth, double barHeight, {double top = 0}) {
    final f = solidFraction;
    if (f == null || trackWidth <= 0 || barHeight <= 0) return null;
    return Rect.fromLTWH(0, top, f * trackWidth, barHeight);
  }

  /// Pixel hatched extension rect inside a horizontal track of [trackWidth] × [barHeight].
  Rect? hatchRect(double trackWidth, double barHeight, {double top = 0}) {
    final start = hatchStartFraction;
    final end = hatchEndFraction;
    if (start == null || end == null || trackWidth <= 0 || barHeight <= 0) return null;
    final left = start * trackWidth;
    final right = end * trackWidth;
    if (right <= left) return null;
    return Rect.fromLTWH(left, top, right - left, barHeight);
  }

  @override
  bool operator ==(Object other) =>
      other is RankedBarRow &&
      other.entry == entry &&
      other.rank == rank &&
      other.coverage == coverage &&
      other.lowerBound == lowerBound &&
      other.upperBound == upperBound &&
      other.solidFraction == solidFraction &&
      other.hatchStartFraction == hatchStartFraction &&
      other.hatchEndFraction == hatchEndFraction &&
      other.valueText == valueText;

  @override
  int get hashCode => Object.hash(
    entry,
    rank,
    coverage,
    lowerBound,
    upperBound,
    solidFraction,
    hatchStartFraction,
    hatchEndFraction,
    valueText,
  );
}

/// Complete sorted and scaled geometry model for [GlazeRankedBars].
class RankedBarsModel {
  const RankedBarsModel({required this.rows, required this.domainMax});

  final List<RankedBarRow> rows;

  /// Shared zero-based upper bound for all bars (`0` when no positive values exist).
  final double domainMax;

  @override
  bool operator ==(Object other) {
    if (other is! RankedBarsModel || other.domainMax != domainMax) return false;
    if (other.rows.length != rows.length) return false;
    for (var i = 0; i < rows.length; i++) {
      if (other.rows[i] != rows[i]) return false;
    }
    return true;
  }

  @override
  int get hashCode => Object.hash(domainMax, Object.hashAll(rows));
}

/// Active row reported via [GlazeRankedBars.onActiveChanged].
typedef RankedBarDatum = ({RankedBarRow row, bool pinned});

double? _validNonNegative(double? v) => v != null && v.isFinite && v >= 0 ? v : null;

/// Sorts [entries] by provable [RankedBarEntry.lowerBound] descending (placing
/// entries with no estimate last, preserving input order on ties) and computes
/// shared-zero solid and hatched bar fractions.
///
/// No copy is hard-coded: [atLeastLabel] and [incompleteLabel] are supplied by
/// the caller so localization stays outside the chart kernel.
RankedBarsModel computeRankedBars(
  List<RankedBarEntry> entries, {
  required String atLeastLabel,
  required String incompleteLabel,
  int? limit,
  double? maxValue,
  String Function(double value)? formatValue,
  String Function(double lowerBound, int partialCount)? formatAtLeast,
  String Function(double lowerBound, double upperBound, int partialCount)? formatRange,
}) {
  final indexed = [
    for (var i = 0; i < entries.length; i++)
      () {
        final e = entries[i];
        final lo = _validNonNegative(e.lowerBound);
        final hiRaw = lo == null ? null : _validNonNegative(e.upperBound);
        final hi = hiRaw == null ? null : math.max(lo!, hiRaw);
        return (index: i, entry: e, lo: lo, hi: hi);
      }(),
  ];

  indexed.sort((a, b) {
    final aLo = a.lo;
    final bLo = b.lo;
    if (aLo == null && bLo == null) return a.index.compareTo(b.index);
    if (aLo == null) return 1;
    if (bLo == null) return -1;
    final cmp = bLo.compareTo(aLo);
    return cmp != 0 ? cmp : a.index.compareTo(b.index);
  });

  final kept = limit == null ? indexed : indexed.take(math.max(0, limit)).toList();

  final double domainMax;
  if (maxValue != null) {
    domainMax = maxValue.isFinite && maxValue > 0 ? maxValue : 0.0;
  } else {
    var peak = 0.0;
    for (final item in kept) {
      final extent = item.hi ?? item.lo;
      if (extent != null && extent > peak) peak = extent;
    }
    domainMax = peak;
  }

  final scaleUpper = domainMax > 0 ? domainMax : 1.0;
  final xScale = ChartScale(0, scaleUpper, 0, 1);
  String fmt(double v) => formatValue?.call(v) ?? v.toString();

  final rows = <RankedBarRow>[];
  for (var rank = 0; rank < kept.length; rank++) {
    final item = kept[rank];
    final lo = item.lo;
    final hi = item.hi;
    final e = item.entry;
    if (lo == null) {
      rows.add(
        RankedBarRow(
          entry: e,
          rank: rank,
          coverage: RankedBarCoverage.incomplete,
          lowerBound: null,
          upperBound: null,
          solidFraction: null,
          hatchStartFraction: null,
          hatchEndFraction: null,
          valueText: incompleteLabel,
        ),
      );
      continue;
    }

    final solid = xScale.map(lo.clamp(0.0, scaleUpper));
    if (hi != null && hi > lo) {
      final hatchEnd = xScale.map(hi.clamp(0.0, scaleUpper));
      final text = formatRange != null
          ? formatRange(lo, hi, e.partialCount)
          : (formatAtLeast != null ? formatAtLeast(lo, e.partialCount) : '$atLeastLabel ${fmt(lo)}');
      rows.add(
        RankedBarRow(
          entry: e,
          rank: rank,
          coverage: RankedBarCoverage.bounded,
          lowerBound: lo,
          upperBound: hi,
          solidFraction: solid,
          hatchStartFraction: solid,
          hatchEndFraction: hatchEnd,
          valueText: text,
        ),
      );
    } else if (hi == null || e.partialCount > 0) {
      final text = formatAtLeast != null ? formatAtLeast(lo, e.partialCount) : '$atLeastLabel ${fmt(lo)}';
      rows.add(
        RankedBarRow(
          entry: e,
          rank: rank,
          coverage: RankedBarCoverage.atLeast,
          lowerBound: lo,
          upperBound: hi,
          solidFraction: solid,
          hatchStartFraction: null,
          hatchEndFraction: null,
          valueText: text,
        ),
      );
    } else {
      rows.add(
        RankedBarRow(
          entry: e,
          rank: rank,
          coverage: RankedBarCoverage.exact,
          lowerBound: lo,
          upperBound: hi,
          solidFraction: solid,
          hatchStartFraction: null,
          hatchEndFraction: null,
          valueText: fmt(lo),
        ),
      );
    }
  }

  return RankedBarsModel(rows: rows, domainMax: domainMax);
}

/// Horizontal Top-N ranked bars with partial coverage.
///
/// - Sorted by provable [RankedBarEntry.lowerBound] descending; entries with no
///   estimate are placed last and labelled with [incompleteLabel].
/// - Shared zero origin across all bars: solid bar up to lower bound, hatched
///   extension up to upper bound when known. Missing data is never treated as zero.
/// - No copy is hard-coded: supply [atLeastLabel] and [incompleteLabel] from
///   the caller's localized strings.
class GlazeRankedBars extends StatefulWidget {
  const GlazeRankedBars({
    super.key,
    required this.entries,
    required this.atLeastLabel,
    required this.incompleteLabel,
    this.limit,
    this.maxValue,
    this.barHeight = 8,
    this.rowGap = 10,
    this.barColor,
    this.hatchColor,
    this.trackColor,
    this.labelStyle,
    this.valueStyle,
    this.incompleteStyle,
    this.hatchStroke = 1.5,
    this.hatchPeriod = 6,
    this.release = ChartRelease.clear,
    this.pinController,
    this.tapRegionGroupId,
    this.onActiveChanged,
    this.formatValue,
    this.formatAtLeast,
    this.formatRange,
    this.tooltipBuilder,
  });

  final List<RankedBarEntry> entries;

  /// Caller-supplied prefix/wording for lower-bound-only or partial values
  /// (e.g. `'至少'` or `'at least'`).
  final String atLeastLabel;

  /// Caller-supplied label for entries with no estimate (e.g. `'数据不全'`).
  final String incompleteLabel;

  /// Optional Top-N cap applied after sorting.
  final int? limit;

  /// Optional fixed upper bound for the shared horizontal scale.
  final double? maxValue;
  final double barHeight;
  final double rowGap;

  /// Solid bar color; defaults to `theme.charts.series1`.
  final Color? barColor;

  /// Hatched upper-bound extension color; defaults to `theme.charts.series2`.
  final Color? hatchColor;

  /// Track background color; defaults to `theme.charts.legendTrack`.
  final Color? trackColor;

  /// Row label text style; defaults to `theme.text.caption` in `colors.foreground`.
  final TextStyle? labelStyle;

  /// Row value text style; defaults to tabular `theme.text.caption` in `colors.mutedForeground`.
  final TextStyle? valueStyle;

  /// Incomplete label style; defaults to `theme.text.caption` in `charts.label`.
  final TextStyle? incompleteStyle;
  final double hatchStroke;
  final double hatchPeriod;
  final ChartRelease release;
  final ChartPinController? pinController;
  final Object? tapRegionGroupId;
  final ValueChanged<RankedBarDatum?>? onActiveChanged;
  final String Function(double value)? formatValue;
  final String Function(double lowerBound, int partialCount)? formatAtLeast;
  final String Function(double lowerBound, double upperBound, int partialCount)? formatRange;
  final Widget Function(BuildContext context, RankedBarDatum datum)? tooltipBuilder;

  @override
  State<GlazeRankedBars> createState() => _GlazeRankedBarsState();
}

class _GlazeRankedBarsState extends State<GlazeRankedBars> with TickerProviderStateMixin {
  late final AnimationController _progress = AnimationController.unbounded(vsync: this);
  late final ChartSpringAxis _panelX = ChartSpringAxis(this, spring: ChartMotion.tooltip, name: 'ranked_bars.panel_x');
  late final ChartSpringAxis _panelY = ChartSpringAxis(this, spring: ChartMotion.tooltip, name: 'ranked_bars.panel_y');
  late final Listenable _panelMotion = Listenable.merge([_panelX, _panelY]);
  late final Readable<double> _phase = _progress.toReadable();

  final Signal<RankedBarActive?> _active = signal<RankedBarActive?>(null, name: 'ranked_bars.active');

  late RankedBarsModel _model;
  Map<String, RankedBarExtents> _origin = const {};
  bool _started = false;
  bool _reduced = false;
  bool _listeningKey = false;

  RankedBarsModel _compute(GlazeRankedBars w) => computeRankedBars(
    w.entries,
    atLeastLabel: w.atLeastLabel,
    incompleteLabel: w.incompleteLabel,
    limit: w.limit,
    maxValue: w.maxValue,
    formatValue: w.formatValue,
    formatAtLeast: w.formatAtLeast,
    formatRange: w.formatRange,
  );

  @override
  void initState() {
    super.initState();
    _model = _compute(widget);
    widget.pinController?.attach(_clear);
  }

  void _runSpring() {
    if (_reduced || _model.rows.isEmpty) {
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
        _panelX.follow(cur.anchor.dx, snap: true);
        _panelY.follow(cur.anchor.dy, snap: true);
      }
    }
  }

  @override
  void didUpdateWidget(GlazeRankedBars oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.pinController != widget.pinController) {
      oldWidget.pinController?.detach(_clear);
      widget.pinController?.attach(_clear);
    }
    final next = _compute(widget);
    if (next == _model) return;
    final t = _progress.value;
    _origin = {
      for (final row in _model.rows)
        if (row.hasEstimate) row.entry.id: _currentExtents(row, _origin[row.entry.id], t),
    };
    _model = next;
    _runSpring();

    final cur = _active.peek();
    if (cur != null) {
      final matching = _rowById(cur.id);
      if (matching == null) {
        _setKeyListener(false);
        _active.value = null;
        _panelX.stop();
        _panelY.stop();
        _notifyDeferred(null);
      } else {
        _notifyDeferred((row: matching, pinned: cur.pinned));
      }
    }
  }

  void _notifyDeferred(RankedBarDatum? datum) {
    final cb = widget.onActiveChanged;
    if (cb == null) return;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) cb(datum);
    });
  }

  RankedBarRow? _rowById(String id) {
    for (final row in _model.rows) {
      if (row.entry.id == id) return row;
    }
    return null;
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

  void _select(RankedBarRow row, Offset localInStack, {required bool showTooltip, required bool pinned}) {
    final prev = _active.peek();
    final first = prev == null;
    final changed = prev == null || prev.id != row.entry.id || prev.pinned != pinned;
    _active.value = (id: row.entry.id, anchor: localInStack, showTooltip: showTooltip, pinned: pinned);
    _setKeyListener(pinned);
    _panelX.follow(localInStack.dx, snap: first || _reduced);
    _panelY.follow(localInStack.dy, snap: first || _reduced);
    if (changed) {
      widget.onActiveChanged?.call((row: row, pinned: pinned));
    }
  }

  void _clear() {
    _setKeyListener(false);
    if (_active.peek() == null) return;
    _active.value = null;
    _panelX.stop();
    _panelY.stop();
    widget.onActiveChanged?.call(null);
  }

  Offset _toStackLocal(BuildContext rowContext, Offset globalPosition) {
    final stackBox = context.findRenderObject() as RenderBox?;
    if (stackBox == null || !stackBox.hasSize) return Offset.zero;
    return stackBox.globalToLocal(globalPosition);
  }

  void _onRowHover(BuildContext rowContext, RankedBarRow row, Offset globalPos) {
    final cur = _active.peek();
    if (cur != null && cur.pinned) return;
    _select(row, _toStackLocal(rowContext, globalPos), showTooltip: true, pinned: false);
  }

  void _onRowTap(BuildContext rowContext, RankedBarRow row, TapUpDetails details) {
    final isMouse = details.kind == PointerDeviceKind.mouse;
    if (!isMouse && widget.release == ChartRelease.clear) {
      _clear();
      return;
    }
    final cur = _active.peek();
    if (cur != null && cur.pinned && cur.id == row.entry.id) {
      _clear();
      return;
    }
    _select(row, _toStackLocal(rowContext, details.globalPosition), showTooltip: isMouse, pinned: true);
  }

  @override
  void dispose() {
    _setKeyListener(false);
    widget.pinController?.detach(_clear);
    _progress.dispose();
    _panelX.dispose();
    _panelY.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (_model.rows.isEmpty) return const SizedBox.shrink();
    final t = GlazeTheme.of(context);
    final barColor = widget.barColor ?? t.charts.series1;
    final hatchColor = widget.hatchColor ?? t.charts.series2;
    final trackColor = widget.trackColor ?? t.charts.legendTrack;
    final labelStyle = widget.labelStyle ?? t.text.caption.copyWith(color: t.colors.foreground);
    final valueStyle =
        widget.valueStyle ??
        t.text.caption.copyWith(color: t.colors.mutedForeground, fontFeatures: const [FontFeature.tabularFigures()]);
    final incompleteStyle = widget.incompleteStyle ?? t.text.caption.copyWith(color: t.charts.label);
    return TapRegion(
      groupId: widget.tapRegionGroupId,
      onTapOutside: (_) {
        final cur = _active.peek();
        if (cur != null && cur.pinned) _clear();
      },
      child: MouseRegion(
        onExit: (_) {
          final cur = _active.peek();
          if (cur != null && cur.pinned) return;
          _clear();
        },
        child: Stack(
          clipBehavior: Clip.none,
          children: [
            Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              spacing: widget.rowGap,
              children: [
                for (final row in _model.rows)
                  Builder(
                    builder: (rowContext) => MouseRegion(
                      onEnter: (e) => _onRowHover(rowContext, row, e.position),
                      onHover: (e) => _onRowHover(rowContext, row, e.position),
                      child: GestureDetector(
                        behavior: HitTestBehavior.opaque,
                        onTapUp: (d) => _onRowTap(rowContext, row, d),
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          spacing: 4,
                          children: [
                            Row(
                              spacing: 8,
                              children: [
                                Expanded(
                                  child: Text(
                                    row.entry.label,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: labelStyle,
                                  ),
                                ),
                                Text(row.valueText, maxLines: 1, style: row.hasEstimate ? valueStyle : incompleteStyle),
                              ],
                            ),
                            RepaintBoundary(
                              child: SizedBox(
                                height: widget.barHeight,
                                child: ReactivePaint(
                                  painter: RankedBarTrackPainter(
                                    model: _model,
                                    row: row,
                                    origin: _origin[row.entry.id],
                                    progress: _phase,
                                    active: _active,
                                    barColor: barColor,
                                    hatchColor: hatchColor,
                                    trackColor: trackColor,
                                    hatchStroke: widget.hatchStroke,
                                    hatchPeriod: widget.hatchPeriod,
                                  ),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
              ],
            ),
            Positioned.fill(
              child: IgnorePointer(
                child: Reactive(
                  builder: (context) {
                    final active = _active.value;
                    if (active == null || !active.showTooltip) return const SizedBox.shrink();
                    final row = _rowById(active.id);
                    if (row == null) return const SizedBox.shrink();
                    final datum = (row: row, pinned: active.pinned);
                    final panel =
                        widget.tooltipBuilder?.call(context, datum) ??
                        GlazeChartTooltip(
                          title: row.entry.label,
                          rows: [(label: null, value: row.valueText, color: null)],
                        );
                    return CustomSingleChildLayout(
                      delegate: ChartTooltipLayout(_panelX, _panelY, _panelMotion),
                      child: panel,
                    );
                  },
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Internal active-row state exposed as a public record type for [RankedBarTrackPainter].
typedef RankedBarActive = ({String id, Offset anchor, bool showTooltip, bool pinned});

/// Normalized `(solid, hatchEnd)` fractions for spring retargeting.
typedef RankedBarExtents = ({double solid, double hatchEnd});

RankedBarExtents _currentExtents(RankedBarRow row, RankedBarExtents? origin, double t) {
  final from = origin ?? const (solid: 0.0, hatchEnd: 0.0);
  final toSolid = row.solidFraction ?? 0.0;
  final toHatch = row.hatchEndFraction ?? toSolid;
  return (
    solid: lerpDouble(from.solid, toSolid, t)!.clamp(0.0, 1.0),
    hatchEnd: lerpDouble(from.hatchEnd, toHatch, t)!.clamp(0.0, 1.0),
  );
}

/// Painter for one horizontal bar track in [GlazeRankedBars].
///
/// Exposes [model] and [row] so tests can assert directly on the computed
/// partial-coverage geometry alongside canvas draw calls.
class RankedBarTrackPainter extends ReactivePainter {
  RankedBarTrackPainter({
    required this.model,
    required this.row,
    required this.origin,
    required this.progress,
    required this.active,
    required this.barColor,
    required this.hatchColor,
    required this.trackColor,
    required this.hatchStroke,
    required this.hatchPeriod,
  });

  final RankedBarsModel model;
  final RankedBarRow row;
  final RankedBarExtents? origin;
  final Readable<double> progress;
  final Readable<RankedBarActive?> active;
  final Color barColor;
  final Color hatchColor;
  final Color trackColor;
  final double hatchStroke;
  final double hatchPeriod;

  /// Current interpolated solid fraction in `[0, 1]`, or `null` for incomplete rows.
  double? get renderedSolidFraction => row.hasEstimate ? _currentExtents(row, origin, progress.peek()).solid : null;

  /// Current interpolated hatch end fraction in `[0, 1]`, or `null` if no hatch.
  double? get renderedHatchEndFraction => row.hasHatch ? _currentExtents(row, origin, progress.peek()).hatchEnd : null;

  @override
  void paint(Canvas canvas, Size size) {
    if (size.isEmpty) return;
    final radius = Radius.circular(math.min(2.0, size.height / 2));
    final trackRect = Offset.zero & size;
    if (trackColor.a > 0) {
      canvas.drawRRect(RRect.fromRectAndRadius(trackRect, radius), Paint()..color = trackColor);
    }

    if (!row.hasEstimate) return;

    final focusedId = active.value?.id;
    final dim = focusedId != null && focusedId != row.entry.id;
    final alphaScale = dim ? 0.45 : 1.0;

    final ext = _currentExtents(row, origin, progress.value);
    final solidW = ext.solid * size.width;
    final hatchEnd = row.hasHatch ? math.max(solidW, ext.hatchEnd * size.width) : solidW;
    final hatchW = hatchEnd - solidW;

    if (solidW > 0) {
      final solidRect = Rect.fromLTWH(0, 0, solidW, size.height);
      final solidRRect = hatchW > 0
          ? RRect.fromRectAndCorners(solidRect, topLeft: radius, bottomLeft: radius)
          : RRect.fromRectAndRadius(solidRect, radius);
      canvas.drawRRect(solidRRect, Paint()..color = barColor.withValues(alpha: barColor.a * alphaScale));
    }

    if (hatchW > 0) {
      final hatchRect = Rect.fromLTWH(solidW, 0, hatchW, size.height);
      final hatchRRect = solidW > 0
          ? RRect.fromRectAndCorners(hatchRect, topRight: radius, bottomRight: radius)
          : RRect.fromRectAndRadius(hatchRect, radius);
      _paintHatch(
        canvas,
        hatchRect,
        hatchRRect,
        hatchColor.withValues(alpha: hatchColor.a * alphaScale),
        hatchStroke,
        hatchPeriod,
      );
    }
  }

  static void _paintHatch(Canvas canvas, Rect rect, RRect clip, Color color, double stroke, double period) {
    canvas.save();
    canvas.clipRRect(clip);
    canvas.drawRect(rect, Paint()..color = color.withValues(alpha: color.a * 0.16));
    final paint = Paint()
      ..color = color
      ..strokeWidth = stroke
      ..isAntiAlias = true;
    const angle = -math.pi / 4;
    final dir = Offset(math.cos(angle), math.sin(angle));
    final normal = Offset(-dir.dy, dir.dx);
    final reach = rect.size.longestSide * 1.5 + period;
    final c = rect.center;
    for (var k = -reach; k <= reach; k += period) {
      final o = c + normal * k;
      canvas.drawLine(o - dir * reach, o + dir * reach, paint);
    }
    canvas.restore();
    canvas.drawRRect(
      clip,
      Paint()
        ..color = color.withValues(alpha: color.a * 0.55)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1,
    );
  }
}
