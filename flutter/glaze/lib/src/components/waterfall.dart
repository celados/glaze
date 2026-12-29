import 'dart:math' as math;

import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../behavior/change.dart';
import '../behavior/waterfall.dart';
import '../foundation/fluid_hover.dart';
import '../foundation/paint.dart';
import '../icons/icon.dart';
import '../motion/motion.dart';
import '../raw/waterfall.dart';
import '../theme/theme.dart';
import '../tokens/tokens.g.dart';

/// A status a span's bar can carry: the bar takes that role's `primary`
/// color instead of the neutral one.
enum GlazeWaterfallTone { danger, warning, success, info }

/// One span of a [GlazeWaterfall]: a request, a trace span, a build step.
///
/// [value] identifies it (unique in the waterfall); [label] is its row's name
/// (and what typeahead matches); [start] and [duration] are milliseconds on
/// one clock shared by every span; [children] are the spans it started.
/// [cells] hold the text of the waterfall's [GlazeWaterfall.columns], one per
/// column; [tone] colors the bar.
///
/// Keep spans stable between builds (build the list once): a waterfall treats
/// a list of the same span objects as unchanged.
class GlazeWaterfallSpan extends WaterfallSpan {
  const GlazeWaterfallSpan({
    required super.value,
    required super.label,
    required super.start,
    required super.duration,
    this._children = const [],
    this.tone,
    this.cells = const [],
  });

  final List<GlazeWaterfallSpan> _children;

  /// The spans it started.
  @override
  List<GlazeWaterfallSpan> get children => _children;

  final GlazeWaterfallTone? tone;
  final List<String> cells;
}

/// A column between the name and the timeline: a muted, end-aligned column of
/// tabular figures (a size, a status, a count). Each span's [GlazeWaterfallSpan.cells]
/// supplies its text.
@immutable
class GlazeWaterfallColumn {
  const GlazeWaterfallColumn({required this.label, this.width = 72});
  final String label;

  /// The column's width in logical pixels, padding included.
  final double width;
}

/// A moment drawn across every row as a dashed line, with its [label] in the
/// header (DOMContentLoaded).
@immutable
class GlazeWaterfallMark {
  const GlazeWaterfallMark({required this.time, required this.label});

  /// The moment, in milliseconds on the spans' clock. A mark outside the range
  /// does not show.
  final double time;
  final String label;
}

/// UI SDK's Waterfall (a trace or a page's requests as bars on one time axis,
/// spans that expand to show what they started) in Glaze's neutral look:
/// no outer border, a header with a hairline under it, rows of `size.control`
/// under one fluid hover highlight (`colors.hover`), the selected row on
/// `colors.active`, round-time gridlines through the rows, dashed marks, and
/// each span as a 6px pill on the timeline. A brand never fills a selection;
/// the selected row's bar takes the foreground ink instead.
///
/// - Behavior (`WaterfallController` through [RawWaterfall]): a treegrid with
///   one Tab stop. Up and Down move between rows keeping the column; Right
///   expands a row, then moves into its cells (the name, the [columns], the
///   bar), Left goes back, collapses, then goes to the parent; Home and End;
///   Page Up and Down; Enter and Space select; typing finds a row by its
///   label. A press on a row's cell selects it and focuses the cell; a press
///   on its chevron expands without selecting.
/// - [value] (the selected span's value) and [expanded] (the expanded spans)
///   are controlled readables (read, never written), or the waterfall's own
///   when null (starting at [defaultValue] / [defaultExpanded]).
///   [onValueChange] and [onExpandedChange] are how a change is asked: they
///   run before a user or agent change is written (the app writes its own
///   source there) and may cancel or override it (`details.reason` is a [WaterfallValueReason]
///   or [WaterfallExpandedReason]); the app's own writes are not reported.
/// - [range] zooms and pans the axis: bars, ticks and marks follow without
///   rebuilding any row. Without it the axis runs from the earliest start to
///   the latest end.
/// - Rows are built lazily, so a trace of thousands of spans costs the rows in
///   view. Give the waterfall a height; in unbounded height it is as tall as
///   its rows.
/// - Screen readers hear a table of rows with their level and place among
///   siblings, expanded and selected state, and each bar's start and duration
///   ([barLabel], else "Starts at 120 ms, lasts 340 ms"). The axis is hidden
///   from them.
///
/// A span's bar is [GlazeWaterfallSpan.tone] or the neutral muted ink; the
/// selected row's neutral bar turns to the foreground ink.
class GlazeWaterfall extends StatelessWidget {
  const GlazeWaterfall({
    super.key,
    required this.items,
    this.value,
    this.defaultValue,
    this.onValueChange,
    this.expanded,
    this.defaultExpanded = const {},
    this.onExpandedChange,
    this.range,
    this.format,
    this.barLabel,
    this.nameLabel = 'Name',
    this.timelineLabel = 'Timeline',
    this.columns = const [],
    this.marks = const [],
    this.maxTicks = 5,
    this.header = true,
    this.nameWidth = 220,
    this.semanticLabel,
  });

  /// The top-level spans.
  final List<GlazeWaterfallSpan> items;

  /// The selected span's value, controlled (read, never written); null keeps
  /// the waterfall's own.
  final Readable<String?>? value;

  /// The selected span at first, when uncontrolled.
  final String? defaultValue;

  /// A user or agent is selecting: called before the write, may cancel or
  /// override. Not called for writes to the app's own source.
  final GlazeChangeCallback<String?, WaterfallValueReason>? onValueChange;

  /// The values of the expanded spans, controlled (read, never written); null
  /// keeps the waterfall's own (all collapsed unless [defaultExpanded]).
  final Readable<Set<String>>? expanded;

  /// The expanded spans at first, when uncontrolled.
  final Set<String> defaultExpanded;

  /// A user or agent is expanding or collapsing: called before the write, may
  /// cancel or override. Not called for writes to the app's own source.
  final GlazeChangeCallback<Set<String>, WaterfallExpandedReason>? onExpandedChange;

  /// The stretch of time the axis shows, `(start, end)` in milliseconds
  /// (live): change it to zoom or pan. Null, or a null value: from the earliest
  /// start to the latest end.
  final Readable<(double, double)?>? range;

  /// How times read on the axis and to screen readers; null: `340 ms`,
  /// `1.25 sec`, `1.5 min` by scale.
  final String Function(double ms)? format;

  /// What screen readers hear for a span's bar, from the span and its start
  /// and duration in milliseconds; null: "Starts at 120 ms, lasts 340 ms".
  final String Function(GlazeWaterfallSpan span, double start, double duration)? barLabel;

  /// The header over the name column.
  final String nameLabel;

  /// The accessible name of the timeline column header (the axis itself is
  /// hidden from screen readers).
  final String timelineLabel;

  /// The columns between the name and the timeline.
  final List<GlazeWaterfallColumn> columns;

  /// Moments drawn across the rows.
  final List<GlazeWaterfallMark> marks;

  /// The most ticks the axis shows (round times, so it may show fewer).
  final int maxTicks;

  /// Whether the header row shows (names, columns, the axis' labels).
  final bool header;

  /// The name column's width, in logical pixels.
  final double nameWidth;

  /// The waterfall's accessible name.
  final String? semanticLabel;

  @override
  Widget build(BuildContext context) => RawWaterfall(
    items: items,
    value: value,
    defaultValue: defaultValue,
    onValueChange: onValueChange,
    expanded: expanded,
    defaultExpanded: defaultExpanded,
    onExpandedChange: onExpandedChange,
    range: range,
    format: format,
    barLabel: barLabel == null ? null : (s, start, duration) => barLabel!(s as GlazeWaterfallSpan, start, duration),
    maxTicks: maxTicks,
    columns: columns.length,
    semanticLabel: semanticLabel,
    builder: (context, parts) => _WaterfallLook(
      parts: parts,
      columns: columns,
      marks: marks,
      nameLabel: nameLabel,
      timelineLabel: timelineLabel,
      header: header,
      nameWidth: nameWidth,
    ),
  );
}

/// The inset of the timeline's time axis from its cell's edges: a bar at the
/// end of the range does not touch the edge, a label has room to clamp.
double _inset(GlazeThemeData t) => t.size.itemPx;

Color _toneColor(GlazeThemeData t, GlazeWaterfallTone tone) => switch (tone) {
  GlazeWaterfallTone.danger => t.danger.primary,
  GlazeWaterfallTone.warning => t.warning.primary,
  GlazeWaterfallTone.success => t.success.primary,
  GlazeWaterfallTone.info => t.info.primary,
};

const _tabular = TextStyle(fontFeatures: [FontFeature.tabularFigures()]);

/// The look over a [RawWaterfall]: the header, the rows and the fluid hover.
class _WaterfallLook extends StatefulWidget {
  const _WaterfallLook({
    required this.parts,
    required this.columns,
    required this.marks,
    required this.nameLabel,
    required this.timelineLabel,
    required this.header,
    required this.nameWidth,
  });

  final RawWaterfallParts parts;
  final List<GlazeWaterfallColumn> columns;
  final List<GlazeWaterfallMark> marks;
  final String nameLabel;
  final String timelineLabel;
  final bool header;
  final double nameWidth;

  @override
  State<_WaterfallLook> createState() => _WaterfallLookState();
}

class _WaterfallLookState extends State<_WaterfallLook> with ReactiveState<_WaterfallLook> {
  final _hover = GlobalKey<GlazeFluidHoverState>();

  /// The lit row by value (hover or keyboard), so it survives expansion.
  final Signal<String?> litValue = signal(null, name: 'waterfall.litValue');
  late final void Function() _stop;

  @override
  void initState() {
    super.initState();
    // The lit row follows its value when rows are added or removed above it:
    // after layout, move the highlight to the value's new index.
    _stop = watch(() => widget.parts.controller.order.value, (_, _, _) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted) return;
        final value = litValue.peek();
        if (value == null) return;
        _hover.currentState?.setActive(widget.parts.controller.order.peek()[value]);
      });
    });
  }

  @override
  void dispose() {
    _stop();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final parts = widget.parts;
    final height = t.size.control;
    parts.rowHeight = height;
    return DefaultTextStyle(
      style: t.text.control.copyWith(color: t.colors.mutedForeground),
      maxLines: 1,
      overflow: TextOverflow.ellipsis,
      softWrap: false,
      child: LayoutBuilder(
        builder: (context, box) {
          final bounded = box.hasBoundedHeight;
          Widget body = parts.rowList(
            shrinkWrap: !bounded,
            onScroll: (dy) => _hover.currentState?.scrolled(dy),
            itemBuilder: (context, row) => _Row(
              key: ValueKey(row.value),
              look: this,
              parts: parts,
              row: row,
              columns: widget.columns,
              marks: widget.marks,
              nameWidth: widget.nameWidth,
            ),
          );
          body = GlazeFluidHover(
            key: _hover,
            highlight: GlazeFluidLook(color: t.colors.hover, radius: t.shape.menuItem),
            onActiveChange: (i) {
              final rows = parts.controller.rows.peek();
              litValue.value = i == null || i >= rows.length ? null : rows[i].value;
            },
            child: body,
          );
          return Column(
            mainAxisSize: bounded ? MainAxisSize.max : MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              if (widget.header)
                _Header(
                  parts: parts,
                  columns: widget.columns,
                  marks: widget.marks,
                  nameLabel: widget.nameLabel,
                  timelineLabel: widget.timelineLabel,
                  nameWidth: widget.nameWidth,
                  height: widget.marks.isEmpty ? height : height + t.text.caption.fontSize! * t.text.caption.height!,
                ),
              if (bounded) Expanded(child: body) else body,
            ],
          );
        },
      ),
    );
  }
}

/// The header row: caption text, muted, a 1px hairline under it. The timeline
/// cell draws the axis' tick labels and the marks' labels.
class _Header extends StatelessWidget {
  const _Header({
    required this.parts,
    required this.columns,
    required this.marks,
    required this.nameLabel,
    required this.timelineLabel,
    required this.nameWidth,
    required this.height,
  });

  final RawWaterfallParts parts;
  final List<GlazeWaterfallColumn> columns;
  final List<GlazeWaterfallMark> marks;
  final String nameLabel;
  final String timelineLabel;
  final double nameWidth;
  final double height;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final style = t.text.caption.copyWith(color: t.colors.mutedForeground);
    return parts.headerRow(
      child: SizedBox(
        height: height,
        child: DecoratedBox(
          decoration: BoxDecoration(
            border: Border(bottom: BorderSide(color: t.colors.border)),
          ),
          child: DefaultTextStyle.merge(
            style: style,
            child: Row(
              children: [
                SizedBox(
                  width: nameWidth,
                  child: parts.columnHeader(
                    label: nameLabel,
                    child: Padding(
                      padding: EdgeInsets.symmetric(horizontal: t.size.itemPx),
                      child: Align(alignment: Alignment.centerLeft, child: Text(nameLabel)),
                    ),
                  ),
                ),
                for (final c in columns)
                  SizedBox(
                    width: c.width,
                    child: parts.columnHeader(
                      label: c.label,
                      child: Padding(
                        padding: EdgeInsets.symmetric(horizontal: t.size.px),
                        child: Align(alignment: Alignment.centerRight, child: Text(c.label)),
                      ),
                    ),
                  ),
                Expanded(
                  child: parts.columnHeader(
                    label: timelineLabel,
                    child: ReactivePaint(
                      painter: _AxisPainter(
                        controller: parts.controller,
                        marks: marks,
                        style: style,
                        gridColor: t.colors.border,
                        markColor: t.colors.mutedForeground,
                        inset: _inset(t),
                      ),
                      child: const SizedBox.expand(),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// A 1px vertical line from [top] to [bottom] at [x]; dashed (3 on, 3 off)
/// when [dash].
void _vline(Canvas canvas, double x, double top, double bottom, Color color, {bool dash = false}) {
  final paint = Paint()..color = color;
  if (!dash) {
    canvas.drawRect(Rect.fromLTRB(x - 0.5, top, x + 0.5, bottom), paint);
    return;
  }
  for (var y = top; y < bottom; y += 6) {
    canvas.drawRect(Rect.fromLTRB(x - 0.5, y, x + 0.5, math.min(y + 3, bottom)), paint);
  }
}

/// The header's timeline cell: tick labels (caption, muted, tabular figures)
/// centered on their ticks and clamped to the cell's edges, the marks' lines
/// and labels. With marks the header has two lines, tick labels above and mark
/// labels below (the marks' lines start under them), so a tick label is
/// never dropped for a mark; a label, tick or mark, that would run into the
/// one before keeps only its line.
class _AxisPainter extends ReactivePainter {
  _AxisPainter({
    required this.controller,
    required this.marks,
    required this.style,
    required this.gridColor,
    required this.markColor,
    required this.inset,
  });

  final WaterfallController controller;
  final List<GlazeWaterfallMark> marks;
  final TextStyle style;
  final Color gridColor;
  final Color markColor;
  final double inset;

  TextPainter _text(String text) => TextPainter(
    text: TextSpan(text: text, style: style.merge(_tabular)),
    textDirection: TextDirection.ltr,
    maxLines: 1,
  )..layout();

  @override
  void paint(Canvas canvas, Size size) {
    final width = size.width - 2 * inset;
    if (width <= 0) return;
    double x(double percent) => inset + width * percent / 100;
    // With marks the header has two lines: tick labels above, mark labels below.
    final two = marks.isNotEmpty;
    final taken = <Rect>[];
    double lineTop(TextPainter tp, int line) => two ? 8.0 + line * (tp.height + 2) : (size.height - tp.height) / 2;
    for (final mark in marks) {
      final m = controller.markState(mark.time);
      if (m.outside) continue;
      final at = x(m.position);
      final tp = _text(mark.label);
      // The line starts under the labels, so it never crosses a tick label or
      // another mark's label; the label sits at its head.
      _vline(canvas, at, lineTop(tp, 1) + tp.height + 2, size.height, markColor, dash: true);
      var left = at + 4;
      if (left + tp.width > size.width - 2) left = math.max(2, at - 4 - tp.width);
      final top = lineTop(tp, 1);
      final box = Rect.fromLTWH(left, top, tp.width, tp.height).inflate(4);
      // A mark's label that would run into an earlier mark's keeps only its line.
      if (!taken.any((r) => r.overlaps(box))) {
        tp.paint(canvas, Offset(left, top));
        taken.add(box);
      }
      tp.dispose();
    }
    // A tick label that would run into the one before keeps only its gridline
    // (a narrow axis shows every other label instead of a jumble).
    double? lastRight;
    for (final tick in controller.ticks.value) {
      final tp = _text(tick.label);
      final left = (x(tick.position) - tp.width / 2)
          .clamp(inset, math.max(inset, size.width - inset - tp.width))
          .toDouble();
      if (lastRight == null || left >= lastRight + 8) {
        tp.paint(canvas, Offset(left, lineTop(tp, 0)));
        lastRight = left + tp.width;
      }
      tp.dispose();
    }
  }
}

/// A body row: the name (indent, chevron, label), the extra columns and the
/// timeline cell with the row's bar. Built once per row object; the tone, the
/// fill, the chevron and the bar follow the row's state without a rebuild.
class _Row extends StatefulWidget {
  const _Row({
    super.key,
    required this.look,
    required this.parts,
    required this.row,
    required this.columns,
    required this.marks,
    required this.nameWidth,
  });

  final _WaterfallLookState look;
  final RawWaterfallParts parts;
  final WaterfallRow row;
  final List<GlazeWaterfallColumn> columns;
  final List<GlazeWaterfallMark> marks;
  final double nameWidth;

  @override
  State<_Row> createState() => _RowState();
}

class _RowState extends State<_Row> with TickerProviderStateMixin, ReactiveState<_Row> {
  WaterfallController get _c => widget.parts.controller;
  GlazeWaterfallSpan get _span => widget.row.item as GlazeWaterfallSpan;

  late final Computed<bool> _lit = computed(
    () => widget.look.litValue.value == widget.row.value,
    name: 'waterfall.row.lit',
  );
  late final Computed<bool> _selected = computed(() => _c.isSelected(widget.row.value), name: 'waterfall.row.selected');
  late final Computed<bool> _open = computed(() => _c.isExpanded(widget.row.value), name: 'waterfall.row.open');
  late final Computed<bool> _strong = computed(() => _lit.value || _selected.value, name: 'waterfall.row.strong');
  late final GlazeMotion<double> _glow = motionDouble(_strong.peek() ? 1 : 0, name: 'waterfall.row.glow');
  late final GlazeMotion<double> _turn = motionDouble(_open.peek() ? 1 : 0, name: 'waterfall.row.turn');
  late final Computed<Matrix4> _rotation = computed(
    () => Matrix4.rotationZ(_turn.value.value * math.pi / 2),
    name: 'waterfall.row.rotation',
  );
  late final List<void Function()> _stops;
  bool _reduced = false;

  @override
  void initState() {
    super.initState();
    _stops = [
      watch(() => _strong.value, (strong, _, _) {
        _glow.animateTo(strong ? 1 : 0, GlazeTransition.fade);
      }),
      watch(() => _open.value, (open, _, _) {
        _turn.animateTo(open ? 1 : 0, const GlazeTransition.spring(GlazeMotionTokens.fast), reduced: _reduced);
      }),
    ];
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _reduced = glazeReducedMotion(context);
  }

  @override
  void dispose() {
    for (final stop in _stops) {
      stop();
    }
    _glow.dispose();
    _turn.dispose();
    super.dispose();
  }

  void _focusWithin(bool focused) {
    final fluid = GlazeFluidScope.maybeOf(context);
    if (focused) {
      fluid?.setActive(widget.row.index);
      return;
    }
    // Focus left this row: if it left the waterfall, put the highlight out
    // (decided after focus settled on its next node).
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      if (!widget.parts.nodes.values.any((n) => n.hasPrimaryFocus)) fluid?.setActive(null);
    });
  }

  Widget _nameCell(BuildContext context, GlazeThemeData t) {
    final row = widget.row;
    final span = _span;
    return SizedBox(
      width: widget.nameWidth,
      child: widget.parts.cell(
        row: row,
        column: 1,
        label: span.label,
        builder: (context, cell) => ReactivePaint(
          painter: _CellRingPainter(cell.focusVisible, t.brand.focusRing, t.shape.menuItem),
          child: Padding(
            padding: EdgeInsets.only(left: t.size.itemPx + (row.level - 1) * 16, right: t.size.itemPx),
            child: Row(
              spacing: 4,
              children: [
                if (row.hasChildren)
                  widget.parts.indicator(
                    value: row.value,
                    child: ReactiveTransform(
                      alignment: Alignment.center,
                      transform: _rotation,
                      child: Reactive(builder: (context) => GlazeIcon(iconChevronRight, size: 16, color: _tone(t))),
                    ),
                  )
                else
                  const SizedBox.square(dimension: 16),
                Expanded(child: Text(span.label)),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Color _tone(GlazeThemeData t) => Color.lerp(t.colors.mutedForeground, t.colors.foreground, _glow.value.value)!;

  Widget _cell(BuildContext context, GlazeThemeData t, int index) {
    final column = widget.columns[index];
    final cells = _span.cells;
    final text = index < cells.length ? cells[index] : '';
    return SizedBox(
      width: column.width,
      child: widget.parts.cell(
        row: widget.row,
        column: 2 + index,
        builder: (context, cell) => ReactivePaint(
          painter: _CellRingPainter(cell.focusVisible, t.brand.focusRing, t.shape.menuItem),
          child: Padding(
            padding: EdgeInsets.symmetric(horizontal: t.size.px),
            child: Align(
              alignment: Alignment.centerRight,
              child: DefaultTextStyle.merge(style: _tabular, child: Text(text)),
            ),
          ),
        ),
      ),
    );
  }

  Widget _barCell(BuildContext context, GlazeThemeData t) {
    final span = _span;
    final tone = span.tone;
    return Expanded(
      child: widget.parts.cell(
        row: widget.row,
        column: widget.columns.length + 2,
        label: _c.barLabelOf(span),
        builder: (context, cell) => ReactivePaint(
          painter: _TimelinePainter(
            controller: _c,
            span: span,
            marks: widget.marks,
            selected: cell.selected,
            focusVisible: cell.focusVisible,
            tone: tone == null ? null : _toneColor(t, tone),
            neutral: t.colors.mutedForeground,
            strong: t.colors.foreground,
            gridColor: t.colors.border,
            focusRing: t.brand.focusRing,
            inset: _inset(t),
          ),
          child: const SizedBox.expand(),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final cells = Row(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        _nameCell(context, t),
        for (var i = 0; i < widget.columns.length; i++) _cell(context, t, i),
        _barCell(context, t),
      ],
    );
    return GlazeFluidItem(
      index: widget.row.index,
      child: widget.parts.row(
        row: widget.row,
        onFocusWithinChange: _focusWithin,
        builder: (context, row) => ReactivePaint(
          painter: _RowPainter(row.selected, row.focusVisible, t.colors.active, t.brand.focusRing, t.shape.menuItem),
          child: Reactive(
            builder: (context) => DefaultTextStyle.merge(
              style: TextStyle(color: _tone(t)),
              child: cells,
            ),
          ),
        ),
      ),
    );
  }
}

/// The selected row's fill (`colors.active`) and the keyboard ring on the row
/// itself (1px inset `brand.focusRing`), as the listbox's rows.
class _RowPainter extends ReactivePainter {
  _RowPainter(this.selected, this.focusVisible, this.fill, this.ring, this.radius);
  final Readable<bool> selected;
  final Readable<bool> focusVisible;
  final Color fill;
  final Color ring;
  final double radius;

  @override
  void paint(Canvas canvas, Size size) {
    final box = rrectOf(Offset.zero & size, radius);
    if (selected.value) canvas.drawRRect(box, Paint()..color = fill);
    if (focusVisible.value) paintInnerRing(canvas, box, ring);
  }
}

/// The keyboard ring of a cell that holds focus.
class _CellRingPainter extends ReactivePainter {
  _CellRingPainter(this.focusVisible, this.ring, this.radius);
  final Readable<bool> focusVisible;
  final Color ring;
  final double radius;

  @override
  void paint(Canvas canvas, Size size) {
    if (focusVisible.value) paintInnerRing(canvas, rrectOf(Offset.zero & size, radius), ring);
  }
}

/// A row's timeline cell: the ticks' gridlines (1px `colors.border`), the
/// marks' dashed lines and the span's bar, a 6px pill (radius 3, at least 2px
/// wide) centered in the row. It reads the controller's range and ticks and
/// the row's selection while it paints, so a zoom or a selection repaints it
/// and rebuilds nothing. A span wholly outside the range draws no bar. The bar
/// is the status [tone] when the span has one, else `mutedForeground`
/// (`foreground` on the selected row); keyboard focus on the cell rings the
/// bar.
class _TimelinePainter extends ReactivePainter {
  _TimelinePainter({
    required this.controller,
    required this.span,
    required this.marks,
    required this.selected,
    required this.focusVisible,
    required this.tone,
    required this.neutral,
    required this.strong,
    required this.gridColor,
    required this.focusRing,
    required this.inset,
  });

  final WaterfallController controller;
  final WaterfallSpan span;
  final List<GlazeWaterfallMark> marks;
  final Readable<bool> selected;
  final Readable<bool> focusVisible;
  final Color? tone;
  final Color neutral;
  final Color strong;
  final Color gridColor;
  final Color focusRing;
  final double inset;

  static const double barHeight = 6;
  static const double minWidth = 2;

  @override
  void paint(Canvas canvas, Size size) {
    final width = size.width - 2 * inset;
    if (width <= 0) return;
    double x(double percent) => inset + width * percent / 100;
    for (final tick in controller.ticks.value) {
      _vline(canvas, x(tick.position), 0, size.height, gridColor);
    }
    for (final mark in marks) {
      final m = controller.markState(mark.time);
      if (!m.outside) _vline(canvas, x(m.position), 0, size.height, neutral, dash: true);
    }
    final showFocus = focusVisible.value;
    if (controller.outside(span)) {
      if (showFocus) paintInnerRing(canvas, rrectOf(Offset.zero & size, 4), focusRing);
      return;
    }
    final place = controller.placement(span);
    final w = math.max(minWidth, width * place.size / 100);
    final left = math.min(x(place.start), inset + width - w);
    final bar = rrectOf(Rect.fromLTWH(left, (size.height - barHeight) / 2, w, barHeight), 3);
    canvas.drawRRect(bar, Paint()..color = tone ?? (selected.value ? strong : neutral));
    if (showFocus) {
      final around = Rect.fromLTWH(left, (size.height - barHeight) / 2, w, barHeight).inflate(3);
      paintInnerRing(canvas, rrectOf(around, 6), focusRing);
    }
  }
}
