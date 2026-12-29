import 'package:flutter/gestures.dart' show PointerDeviceKind;
import 'package:flutter/semantics.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../behavior/agent.dart';
import '../behavior/change.dart';
import '../behavior/waterfall.dart';
import '../foundation/interaction.dart';
import 'agent.dart';
import 'follow.dart';
import 'keep_in_view.dart';

/// What a [RawWaterfallParts.row] hands its builder: the row, and its state as
/// readables a painter or a small `Reactive` reads.
final class RawWaterfallRowState {
  RawWaterfallRowState._(this.row, this.selected, this.expanded, this.focused, this.focusVisible);

  final WaterfallRow row;

  /// The row is the selected span.
  final Readable<bool> selected;

  /// The row is a span with children that is expanded.
  final Readable<bool> expanded;

  /// The row itself (not one of its cells) holds focus.
  final Readable<bool> focused;

  /// The row itself holds focus after keyboard input.
  final Readable<bool> focusVisible;
}

/// What a [RawWaterfallParts.cell] hands its builder.
final class RawWaterfallCellState {
  RawWaterfallCellState._(this.selected, this.focused, this.focusVisible);

  /// The cell's row is the selected span.
  final Readable<bool> selected;

  /// The cell holds focus.
  final Readable<bool> focused;

  /// The cell holds focus after keyboard input.
  final Readable<bool> focusVisible;
}

/// What a [RawWaterfall] hands its builder: the controller, wired rows and
/// cells (focus, keys, presses, semantics) and the lazily built list of rows.
final class RawWaterfallParts {
  RawWaterfallParts._(this._host);
  final _RawWaterfallState _host;

  WaterfallController get controller => _host._c;

  /// The rows' scroll controller (the raw waterfall owns it).
  ScrollController get scroll => _host._scroll;

  /// A row's height, for scrolling to a row that is not built yet and for the
  /// size of a page. Set it from layout.
  double rowHeight = 36;

  /// The row and cell nodes that are built, by span value and column.
  final Map<WaterfallFocus, FocusNode> nodes = {};

  /// The rows that show, built lazily (a `ListView.builder` of [rowHeight]
  /// extents, keyed by span value, rebuilt when the rows change, not when the
  /// range or the selection does). [itemBuilder] makes one row: wrap it with
  /// [row]. [onScroll] gets each scroll delta (a fluid hover follows it).
  /// Pass [shrinkWrap] when the height is unbounded.
  Widget rowList({
    required Widget Function(BuildContext context, WaterfallRow row) itemBuilder,
    bool shrinkWrap = false,
    ValueChanged<double>? onScroll,
    Widget? empty,
  }) {
    Widget list = Reactive(
      builder: (context) {
        final rows = controller.rows.value;
        if (rows.isEmpty) return empty ?? const SizedBox.shrink();
        final sliver = SliverFixedExtentList(
          itemExtent: rowHeight,
          delegate: SliverChildBuilderDelegate(
            (context, i) {
              final row = rows[i];
              return KeyedSubtree(key: ValueKey<String>(row.value), child: itemBuilder(context, row));
            },
            childCount: rows.length,
            addSemanticIndexes: false,
            addAutomaticKeepAlives: false,
            findChildIndexCallback: (key) {
              if (key is! ValueKey<String>) return null;
              return controller.order.peek()[key.value];
            },
          ),
        );
        // A scroll view's own semantics node would sit between the table and
        // its rows, which Flutter's table role does not allow (rows are the
        // table's children): the scroll view leaves its semantics out. Focus
        // scrolls rows into view, as a screen reader's focus does.
        return Scrollable(
          controller: scroll,
          excludeFromSemantics: true,
          viewportBuilder: (context, offset) => shrinkWrap
              ? ShrinkWrappingViewport(offset: offset, slivers: [sliver])
              : Viewport(offset: offset, slivers: [sliver]),
        );
      },
    );
    if (onScroll != null) {
      list = NotificationListener<ScrollUpdateNotification>(
        onNotification: (n) {
          if (n.metrics.axis == Axis.vertical && n.depth == 0) onScroll(n.scrollDelta ?? 0);
          return false;
        },
        child: list,
      );
    }
    return list;
  }

  /// The header row: [child] lays out the column headers ([columnHeader]).
  Widget headerRow({required Widget child}) => Semantics(container: true, role: SemanticsRole.row, child: child);

  /// A column header named [label]. Its [child] may be decorative (the axis):
  /// it is left out of semantics.
  Widget columnHeader({required String label, required Widget child}) =>
      Semantics(container: true, role: SemanticsRole.columnHeader, label: label, excludeSemantics: true, child: child);

  /// A body row, wired: its focus node (column 0), one Tab stop for the whole
  /// waterfall, the keyboard reducer for the row and its cells, and the row's
  /// semantics (selected, expanded with expand and collapse actions, level and
  /// place among its siblings). [builder] lays out the cells with [cell].
  /// [onFocusWithinChange] is called when focus enters or leaves the row.
  Widget row({
    required WaterfallRow row,
    ValueChanged<bool>? onFocusWithinChange,
    required Widget Function(BuildContext context, RawWaterfallRowState state) builder,
  }) => _RawItem(
    host: _host,
    row: row,
    column: 0,
    onFocusWithinChange: onFocusWithinChange,
    builder: (context, item) {
      final state = RawWaterfallRowState._(row, item.selected, item.expanded, item.primary, item.focusVisible);
      return builder(context, state);
    },
    semantics: (item, child) => Reactive(
      builder: (context) {
        final c = controller;
        final value = row.value;
        return Semantics(
          container: true,
          role: SemanticsRole.row,
          selected: item.selected.value,
          expanded: row.hasChildren ? item.expanded.value : null,
          value: 'level ${row.level}, ${row.posInSet} of ${row.setSize}',
          onTap: () => c.pressRow(value, source: ChangeSource.accessibility),
          // One action at a time, from the state: Flutter rejects both.
          onExpand: row.hasChildren && !item.expanded.value
              ? () => c.setOpen(
                  value,
                  true,
                  reason: WaterfallExpandedReason.triggerPress,
                  source: ChangeSource.accessibility,
                )
              : null,
          onCollapse: row.hasChildren && item.expanded.value
              ? () => c.setOpen(
                  value,
                  false,
                  reason: WaterfallExpandedReason.triggerPress,
                  source: ChangeSource.accessibility,
                )
              : null,
          child: child,
        );
      },
    ),
  );

  /// A cell of [row] in [column] (1: the name, then the extra columns, the
  /// bar last): focusable, a press selects the row and focuses the cell.
  /// [label] is what screen readers hear, replacing the cell's own text (the
  /// bar's start and duration; null reads the cell's text).
  Widget cell({
    required WaterfallRow row,
    required int column,
    String? label,
    required Widget Function(BuildContext context, RawWaterfallCellState state) builder,
  }) => _RawItem(
    host: _host,
    row: row,
    column: column,
    builder: (context, item) =>
        builder(context, RawWaterfallCellState._(item.selected, item.primary, item.focusVisible)),
    semantics: (item, child) => Semantics(
      container: true,
      role: SemanticsRole.cell,
      label: label,
      excludeSemantics: label != null,
      onTap: () => controller.pressRow(row.value, source: ChangeSource.accessibility),
      child: child,
    ),
  );

  /// The indicator of a span with children: a press expands or collapses it
  /// without selecting the row, and focus goes to the row.
  Widget indicator({required String value, required Widget child}) => GestureDetector(
    behavior: HitTestBehavior.opaque,
    excludeFromSemantics: true,
    onTapUp: (d) => controller.pressIndicator(value, source: _sourceOf(d.kind)),
    child: child,
  );
}

ChangeSource _sourceOf(PointerDeviceKind kind) => switch (kind) {
  PointerDeviceKind.touch => ChangeSource.touch,
  PointerDeviceKind.stylus || PointerDeviceKind.invertedStylus => ChangeSource.stylus,
  _ => ChangeSource.mouse,
};

/// A waterfall without a look (UI SDK Waterfall): a [WaterfallController]
/// connected to focus, keys, presses and semantics. The treegrid keyboard of
/// UI SDK: one Tab stop; Up and Down move between rows keeping the column;
/// Right expands a row, then moves into its cells; Left goes back, collapses,
/// then goes to the parent; Home and End; Page Up and Down; Enter and Space
/// select; typing finds a row by its label.
///
/// [builder] lays out the header and rows with [RawWaterfallParts]. The
/// selection is the app's controlled [value] (read, never written) or the
/// widget's own, starting at [defaultValue]; so are the expanded spans
/// ([expanded] / [defaultExpanded]). [onValueChange] and [onExpandedChange]
/// are how a change is asked: they run before a user or agent change is
/// written (the app writes its own source there) and may cancel or override
/// it; a write to the app's source is never reported. [range] zooms the axis.
class RawWaterfall extends StatefulWidget {
  const RawWaterfall({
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
    this.maxTicks = 5,
    this.columns = 0,
    this.semanticLabel,
    required this.builder,
  });

  final List<WaterfallSpan> items;

  /// The controlled selected span (read, never written). Null: the waterfall
  /// owns it.
  final Readable<String?>? value;

  /// The selected span at first, when uncontrolled.
  final String? defaultValue;
  final GlazeChangeCallback<String?, WaterfallValueReason>? onValueChange;

  /// The controlled expanded spans (read, never written). Null: the waterfall
  /// owns them.
  final Readable<Set<String>>? expanded;

  /// The expanded spans at first, when uncontrolled.
  final Set<String> defaultExpanded;
  final GlazeChangeCallback<Set<String>, WaterfallExpandedReason>? onExpandedChange;

  /// The stretch of time the axis shows (live); null, or a null value: the
  /// earliest start to the latest end.
  final Readable<TimeRange?>? range;
  final String Function(double ms)? format;
  final String Function(WaterfallSpan span, double start, double duration)? barLabel;
  final int maxTicks;

  /// The columns between the name and the bar.
  final int columns;

  /// The waterfall's accessible name.
  final String? semanticLabel;
  final Widget Function(BuildContext context, RawWaterfallParts parts) builder;

  @override
  State<RawWaterfall> createState() => _RawWaterfallState();
}

class _RawWaterfallState extends State<RawWaterfall> with ReactiveState<RawWaterfall>, RawFollow<RawWaterfall> {
  late final WidgetInput<WaterfallInputs> _inputs = input(_inputsOf(widget), name: 'rawWaterfall.inputs');
  late final WaterfallController _c = WaterfallController(
    inputs: _inputs.readable,
    initialValue: widget.defaultValue,
    initialExpanded: widget.defaultExpanded,
  );
  late final RawWaterfallParts _parts = RawWaterfallParts._(this);
  final _scroll = ScrollController();
  final _agent = RawAgentSlot();

  // Stable functions: the inputs stay equal while the caller's closures are
  // replaced by equal ones.
  String _format(double ms) => widget.format!(ms);
  String _barLabel(WaterfallSpan span, double start, double duration) => widget.barLabel!(span, start, duration);

  WaterfallInputs _inputsOf(RawWaterfall w) => WaterfallInputs(
    items: w.items,
    value: w.value,
    onValueChange: w.onValueChange,
    expanded: w.expanded,
    onExpandedChange: w.onExpandedChange,
    range: w.range,
    format: w.format == null ? null : _format,
    barLabel: w.barLabel == null ? null : _barLabel,
    maxTicks: w.maxTicks,
    columns: w.columns,
  );

  @override
  void initState() {
    super.initState();
    bindFollows(_c, () {
      followOn(() => _c.focus.value, (f, _) => _focusTo(f));
    });
    _agent.bind(
      () =>
          AgentTarget.of(_c, kind: 'waterfall', label: widget.semanticLabel, actions: WaterfallController.agentActions),
    );
  }

  @override
  void didUpdateWidget(RawWaterfall old) {
    super.didUpdateWidget(old);
    _inputs.sync(_inputsOf(widget));
    if (old.semanticLabel != widget.semanticLabel) {
      _agent.bind(
        () => AgentTarget.of(
          _c,
          kind: 'waterfall',
          label: widget.semanticLabel,
          actions: WaterfallController.agentActions,
        ),
      );
    }
  }

  @override
  void dispose() {
    stopFollows();
    _agent.dispose();
    _c.dispose();
    _scroll.dispose();
    super.dispose();
  }

  // Focus follows the controller: a row that is built takes it at once (and is
  // scrolled into view); one that is not is scrolled to first.
  void _focusTo(WaterfallFocus? f) {
    if (f == null) return;
    final node = _parts.nodes[f];
    if (node != null) {
      if (!node.hasPrimaryFocus) node.requestFocus();
      final context = node.context;
      if (context != null && context.mounted && _scroll.hasClients) {
        keepInView(context);
      }
      return;
    }
    final index = _c.order.peek()[f.$1];
    if (index == null || !_scroll.hasClients) return;
    final position = _scroll.position;
    final top = index * _parts.rowHeight;
    if (top < position.pixels) {
      _scroll.jumpTo(top.clamp(0, position.maxScrollExtent));
    } else if (top + _parts.rowHeight > position.pixels + position.viewportDimension) {
      _scroll.jumpTo((top + _parts.rowHeight - position.viewportDimension).clamp(0, position.maxScrollExtent));
    }
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _parts.nodes[f]?.requestFocus();
    });
  }

  int get _pageSize {
    if (!_scroll.hasClients || _parts.rowHeight <= 0) return 10;
    final view = _scroll.position.viewportDimension;
    return view > _parts.rowHeight ? (view / _parts.rowHeight).floor() - 1 : 10;
  }

  KeyEventResult _onKey(BuildContext context, String value, KeyEvent e) {
    if (e is! KeyDownEvent && e is! KeyRepeatEvent) return KeyEventResult.ignored;
    final hk = HardwareKeyboard.instance;
    if (hk.isAltPressed) return KeyEventResult.ignored;
    final control = hk.isControlPressed || hk.isMetaPressed;
    // The column of the node that holds focus: the keys of every cell of a row
    // reach the row's handler.
    var column = 0;
    for (final entry in _parts.nodes.entries) {
      if (entry.key.$1 == value && entry.value.hasPrimaryFocus) column = entry.key.$2;
    }
    final k = e.logicalKey;
    final key = switch (k) {
      LogicalKeyboardKey.arrowUp => WaterfallKey.arrowUp,
      LogicalKeyboardKey.arrowDown => WaterfallKey.arrowDown,
      LogicalKeyboardKey.arrowLeft => WaterfallKey.arrowLeft,
      LogicalKeyboardKey.arrowRight => WaterfallKey.arrowRight,
      LogicalKeyboardKey.home => WaterfallKey.home,
      LogicalKeyboardKey.end => WaterfallKey.end,
      LogicalKeyboardKey.pageUp => WaterfallKey.pageUp,
      LogicalKeyboardKey.pageDown => WaterfallKey.pageDown,
      LogicalKeyboardKey.enter || LogicalKeyboardKey.numpadEnter => WaterfallKey.enter,
      LogicalKeyboardKey.space => WaterfallKey.space,
      _ => null,
    };
    if (key != null) {
      // Enter and Space select on key down only.
      if (e is KeyRepeatEvent && (key == WaterfallKey.enter || key == WaterfallKey.space)) {
        return KeyEventResult.handled;
      }
      final handled = _c.handleKey(
        key,
        row: value,
        column: column,
        control: control,
        pageSize: _pageSize,
        rtl: Directionality.of(context) == TextDirection.rtl,
      );
      return handled ? KeyEventResult.handled : KeyEventResult.ignored;
    }
    final ch = e.character;
    if (e is KeyDownEvent && ch != null && ch.runes.length == 1 && !control && ch.trim().isNotEmpty) {
      return _c.typeahead(ch, row: value) ? KeyEventResult.handled : KeyEventResult.ignored;
    }
    return KeyEventResult.ignored;
  }

  @override
  Widget build(BuildContext context) => Semantics(
    container: true,
    role: SemanticsRole.table,
    label: widget.semanticLabel,
    child: widget.builder(context, _parts),
  );
}

/// What a row or cell reads of itself while it builds.
final class _ItemState {
  _ItemState(this.selected, this.expanded, this.primary, this.focusVisible);
  final Readable<bool> selected;
  final Readable<bool> expanded;
  final Readable<bool> primary;
  final Readable<bool> focusVisible;
}

/// A focusable row (column 0) or cell: owns a node registered with the host,
/// reports focus that lands by a press or Tab, takes the Tab stop only while
/// it is the controller's, and (the row) handles the keys.
class _RawItem extends StatefulWidget {
  const _RawItem({
    required this.host,
    required this.row,
    required this.column,
    this.onFocusWithinChange,
    required this.builder,
    required this.semantics,
  });

  final _RawWaterfallState host;
  final WaterfallRow row;
  final int column;
  final ValueChanged<bool>? onFocusWithinChange;
  final Widget Function(BuildContext context, _ItemState item) builder;
  final Widget Function(_ItemState item, Widget child) semantics;

  @override
  State<_RawItem> createState() => _RawItemState();
}

class _RawItemState extends State<_RawItem> with ReactiveState<_RawItem> {
  final _node = FocusNode(debugLabel: 'RawWaterfall item');
  final Signal<bool> _primary = signal(false, name: 'waterfall.item.primary');
  late final Computed<bool> _focusVisible = computed(
    () => _primary.value && GlazeModality.keyboard.value,
    name: 'waterfall.item.focusVisible',
  );
  late final Computed<bool> _selected = computed(
    () => widget.host._c.value.value == widget.row.value,
    name: 'waterfall.item.selected',
  );
  late final Computed<bool> _expanded = computed(
    () => widget.host._c.expanded.value.contains(widget.row.value),
    name: 'waterfall.item.expanded',
  );
  late final _ItemState _item = _ItemState(_selected, _expanded, _primary, _focusVisible);
  late WaterfallFocus _at = (widget.row.value, widget.column);
  late Readable<bool> _stop = widget.host._c.tabStopAt(_at);

  @override
  void initState() {
    super.initState();
    widget.host._parts.nodes[_at] = _node;
    _node
      ..debugLabel = 'waterfall:${_at.$1}:${_at.$2}'
      ..addListener(_changed);
  }

  @override
  void didUpdateWidget(_RawItem old) {
    super.didUpdateWidget(old);
    final at = (widget.row.value, widget.column);
    if (at != _at) {
      final nodes = widget.host._parts.nodes;
      if (identical(nodes[_at], _node)) nodes.remove(_at);
      _at = at;
      _stop = widget.host._c.tabStopAt(at);
      nodes[_at] = _node;
      _node.debugLabel = 'waterfall:${_at.$1}:${_at.$2}';
    }
  }

  @override
  void dispose() {
    final nodes = widget.host._parts.nodes;
    if (identical(nodes[_at], _node)) nodes.remove(_at);
    _node.removeListener(_changed);
    _node.dispose();
    super.dispose();
  }

  void _changed() {
    final primary = _node.hasPrimaryFocus;
    if (primary == _primary.peek()) return;
    _primary.value = primary;
    if (primary) widget.host._c.noteFocus(widget.row.value, widget.column);
  }

  @override
  Widget build(BuildContext context) {
    final host = widget.host;
    final child = widget.builder(context, _item);
    final focus = Reactive(
      builder: (context) => Focus(
        focusNode: _node,
        skipTraversal: !_stop.value,
        onFocusChange: widget.onFocusWithinChange,
        onKeyEvent: widget.column == 0 ? (n, e) => host._onKey(context, widget.row.value, e) : null,
        child: widget.column == 0
            ? child
            : GestureDetector(
                behavior: HitTestBehavior.opaque,
                excludeFromSemantics: true,
                onTapDown: (_) => _node.requestFocus(),
                onTapUp: (d) => host._c.pressRow(widget.row.value, source: _sourceOf(d.kind)),
                child: child,
              ),
      ),
    );
    return widget.semantics(_item, focus);
  }
}
