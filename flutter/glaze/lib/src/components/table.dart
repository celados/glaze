import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/rendering.dart';
import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../behavior/change.dart';
import '../behavior/table.dart';
import '../foundation/fluid_hover.dart';
import '../foundation/surface.dart';
import '../icons/icon.dart';
import '../motion/motion.dart';
import '../raw/table.dart';
import '../theme/text.dart';
import '../theme/theme.dart';
import '../tokens/tokens.g.dart';

/// Where a column's content sits in its cell. Numbers go [end].
enum GlazeTableAlign {
  start(Alignment.centerLeft, MainAxisAlignment.start),
  end(Alignment.centerRight, MainAxisAlignment.end),
  center(Alignment.center, MainAxisAlignment.center);

  const GlazeTableAlign(this.alignment, this.main);
  final Alignment alignment;
  final MainAxisAlignment main;
}

/// What a cell and a row's actions know about their row, as readables: read
/// them in the leaf that paints them (a `Reactive`), so a hover repaints that
/// leaf and the row's cells are not rebuilt.
final class GlazeTableRowState {
  const GlazeTableRowState({required this.lit, required this.selected, required this.focused});

  /// The fluid highlight is on the row: the pointer is over it or it holds
  /// keyboard focus.
  final Readable<bool> lit;

  /// The row is selected ([GlazeTable.selection]).
  final Readable<bool> selected;

  /// Focus is on the row or inside it (one of its actions).
  final Readable<bool> focused;
}

/// Builds a cell (or a row's actions) for [row]; [state] is the row's live
/// state.
typedef GlazeTableCellBuilder<R> = Widget Function(BuildContext context, R row, GlazeTableRowState state);

/// One column of a [GlazeTable].
///
/// Keep the columns stable between builds (a `static final` or a field): a
/// row skips rebuilding while its row object and the column objects are the
/// same instances, so a list rebuilt on every build rebuilds every row.
@immutable
class GlazeTableColumn<R> {
  const GlazeTableColumn({
    required this.id,
    required this.label,
    required this.cell,
    this.width,
    this.flex = 1,
    this.minWidth,
    this.priority = 0,
    this.align = GlazeTableAlign.start,
    this.sortBy,
    this.semanticLabel,
  });

  /// Names the column in [GlazeTableSort.column]; unique in the table.
  final String id;
  final String label;

  /// The cell's content. It sits in the table's body text style (muted ink,
  /// foreground while the row is lit; tabular figures when [align] is
  /// [GlazeTableAlign.end]); content that sets its own color opts out. Read
  /// the row's state ([GlazeTableRowState]) inside a `Reactive` in the cell.
  final GlazeTableCellBuilder<R> cell;

  /// A fixed width in logical pixels, cell padding included; null takes a
  /// share of the rest by [flex].
  final double? width;
  final int flex;

  /// The narrowest a [flex] column may get before columns start to hide; null
  /// counts as 0. Give the name column a minimum and the highest [priority]:
  /// the other columns hide first, and it truncates last.
  final double? minWidth;

  /// Which columns stay when the table is too narrow for every column's
  /// [width] or [minWidth]: the lowest priority hides first (the rightmost
  /// among equals); the last column never hides.
  final int priority;
  final GlazeTableAlign align;

  /// The sort key of a row. Null: the column is not sortable.
  final Comparable<Object?> Function(R row)? sortBy;

  /// The header's accessible name when [label] does not say it.
  final String? semanticLabel;
}

/// The table's sort: which column, which way.
typedef GlazeTableSort = TableSort;

/// How a [GlazeTable] groups its rows (a Glaze-for-Flutter extension): a
/// header line per section with its row count, foldable, the rows sorted
/// inside it, and optionally only the first [limit] rows with a "show all"
/// line under them. Headers and "show all" lines light under the fluid
/// highlight and take part in keyboard navigation (Up / Down / Home / End;
/// Left folds, Right unfolds, Left on a row goes to its header).
///
/// Keep it stable between builds (a field), like the columns.
@immutable
class GlazeTableSections<R> {
  const GlazeTableSections({
    required this.of,
    required this.label,
    this.order,
    this.limit,
    this.collapsible = true,
    this.collapsed,
    this.defaultCollapsed = const {},
    this.onCollapsedChange,
    this.trailing,
    this.moreLabel,
  });

  /// The section of a row (compared with `==`); a stable function.
  final Object Function(R row) of;

  /// The header's text for a section.
  final String Function(Object section) label;

  /// The sections in display order; unlisted ones follow in order of first
  /// appearance in the rows. Null: first appearance only.
  final List<Object>? order;

  /// Rows shown per section before a "show all" line; null shows all. A
  /// section whose hidden rows hold a selected row shows them all.
  final int? limit;

  /// Whether a header press folds its section.
  final bool collapsible;

  /// The folded sections, controlled (read, never written); null keeps the
  /// table's own, starting at [defaultCollapsed].
  final Readable<Set<Object>>? collapsed;
  final Set<Object> defaultCollapsed;

  /// A user or agent is folding or unfolding a section: called before the
  /// write, may cancel or override ([TableChangeReason.sectionPress]).
  final GlazeChangeCallback<Set<Object>, TableChangeReason>? onCollapsedChange;

  /// Content at the end of a section's header (a status, a button).
  final Widget Function(BuildContext context, Object section)? trailing;

  /// The "show all" line's text; default `Show all <count>`.
  final String Function(int hidden, int count)? moreLabel;

  TableSections<R> get _spec => TableSections<R>(of: of, order: order, limit: limit, collapsible: collapsible);
}

/// The message that stands in for the body rows when there are none (FF
/// TableEmpty): pass it as [GlazeTable.empty]. It holds [rows] body rows of
/// height, so filling the table does not shift what sits under it.
class GlazeTableEmpty extends StatelessWidget {
  const GlazeTableEmpty({super.key, this.title, this.description, this.action, this.rows = 3});

  /// One short line saying what belongs here.
  final String? title;

  /// One line on how rows get here.
  final String? description;

  /// The control that creates the first row, e.g. a button.
  final Widget? action;
  final int rows;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    return ConstrainedBox(
      constraints: BoxConstraints(minHeight: rows * _rowHeight(t)),
      child: Center(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 16),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            spacing: 4,
            children: [
              if (title != null)
                Text(title!, textAlign: TextAlign.center, style: t.text.control.weight(GlazeWeight.semibold)),
              if (description != null)
                Text(
                  description!,
                  textAlign: TextAlign.center,
                  style: t.text.control.copyWith(color: t.colors.mutedForeground),
                ),
              if (action != null) Padding(padding: const EdgeInsets.only(top: 8), child: action),
            ],
          ),
        ),
      ),
    );
  }
}

/// Fluid Functionalism Table (src/components/table.tsx,
/// src/stylex/table.ts, src/motion/fluid/table.ts) as a data-driven, sortable
/// list: a header, then body rows under one fluid hover highlight.
///
/// - The highlight (`colors.hover`) glides between body lines on the `fast`
///   spring; header rows never light up. The lit row lifts its text from
///   muted to foreground and the rules above and below it fade out (80ms).
/// - Rows are 36px (compact: 28px) and numbered by [rowKey]: the highlight
///   and keyboard focus follow a row through re-sorts and updates.
/// - A header of a column with [GlazeTableColumn.sortBy] is a button: click,
///   Enter or Space sorts ascending, then flips descending, ascending, ...
///   (a Glaze-for-Flutter extension; the web table has none). The active
///   direction shows as a chevron; hovering another header previews one.
/// - With [onRowPressed] rows are pressable: click or Enter. Body lines are
///   one Tab stop; arrows, Home and End move between them.
///
/// Glaze-for-Flutter extensions for dense desktop lists:
///
/// - [sections] groups rows under foldable headers with counts, sorts inside
///   each section and can show only the first few rows of each.
/// - [actions] builds per-row controls that show while the row is lit or
///   holds focus, on a scrim at the row's end over the last columns (they
///   take no column width). Pressing one never presses the row. Tab from the
///   focused row reaches them.
/// - [GlazeTableColumn.priority] and [GlazeTableColumn.minWidth] decide which
///   columns hide when the table gets narrow.
/// - [padding] insets the table's frame from its box while the scroll
///   viewport keeps the whole box: the scrollbar sits at the box's edge and
///   the wheel scrolls over the padding too.
/// - [endInset] keeps the rows clear of a non-modal panel over the table's
///   end (an inspector), following its motion.
/// - [onRowContextMenu] hears a secondary click, the context-menu key and
///   Shift+F10 on a row.
///
/// Behavior: UI SDK's table sorting and selection through [RawTable] and its
/// `TableController`. [sort] is the controlled sort (read, never written): a
/// header press asks [onSortChange], which runs before the write, may cancel
/// or override it (`details.reason` is a [TableChangeReason]) and is where the
/// app writes its own source (`sort: s, onSortChange: (v, _) => s.value = v`).
/// Without [sort] the table owns it, starting at [defaultSort]. Rows are selectable when
/// [selectionMode] is not [TableSelectionMode.none]: a press, Enter or Space
/// selects (single), toggles (multiple) or, with Shift, extends a range;
/// Ctrl or Cmd with A selects all. [selection] holds the selected keys (controlled, read
/// only; else the table's own, starting at [defaultSelection]) and
/// [onSelectionChange] runs before a change. The selected rows carry
/// [selectedFillOf] (`colors.accent` deepened light, `colors.active` dark): a single, controlled selection is how a list marks the
/// row an inspector shows ([deselectOnPress]: pressing it again closes it;
/// [selectionFollowsFocus]: the arrows move it).
///
/// [rows] is live. Rows should be immutable values: a row whose object is
/// unchanged is not rebuilt, so one latency tick rebuilds one row.
///
/// The body scrolls under the header. In unbounded height the table is as tall
/// as its rows (no laziness); give it a height for a long list, and [hug] to
/// end a short one at its last row.
class GlazeTable<R, K> extends StatelessWidget {
  /// A selected row's fill. Light `colors.active` (7% ink) on a card's white
  /// is too faint to find the row an inspector shows at a glance, so light
  /// takes `colors.accent` under one more `colors.hover` step (about
  /// macOS's unfocused selection); dark keeps `colors.active`, already
  /// distinct.
  static Color selectedFillOf(GlazeThemeData t) =>
      t.isDark ? t.colors.active : Color.alphaBlend(t.colors.hover, t.colors.accent);

  const GlazeTable({
    super.key,
    required this.columns,
    required this.rows,
    required this.rowKey,
    this.sort,
    this.defaultSort,
    this.onSortChange,
    this.selectionMode = TableSelectionMode.none,
    this.selection,
    this.defaultSelection = const {},
    this.onSelectionChange,
    this.selectionFollowsFocus = false,
    this.deselectOnPress = false,
    this.onRowPressed,
    this.onRowContextMenu,
    this.actions,
    this.sections,
    this.endInset,
    this.padding,
    this.surface,
    this.size,
    this.stickyHeader = true,
    this.hug = false,
    this.semanticLabel,
    this.empty,
  });

  final List<GlazeTableColumn<R>> columns;
  final Readable<List<R>> rows;

  /// A row's identity, stable across updates and re-sorts.
  final K Function(R row) rowKey;

  /// The sort, controlled: header presses ask [onSortChange]; the table never
  /// writes it. Null keeps the table's own (unsorted unless [defaultSort]);
  /// with no sort the rows keep the order of [rows].
  final Readable<GlazeTableSort?>? sort;

  /// The sort at first, when uncontrolled.
  final GlazeTableSort? defaultSort;

  /// A user or agent is sorting: called before the write, may cancel or
  /// override. Not called for writes to the app's own source.
  final GlazeChangeCallback<GlazeTableSort?, TableChangeReason>? onSortChange;

  /// Whether and how rows can be selected.
  final TableSelectionMode selectionMode;

  /// The selected row keys, controlled (read, never written); null keeps the
  /// table's own.
  final Readable<Set<K>>? selection;

  /// The selected keys at first, when uncontrolled.
  final Set<K> defaultSelection;

  /// A user or agent is changing the selection: called before the write, may
  /// cancel or override. Not called for writes to the app's own source.
  final GlazeChangeCallback<Set<K>, TableChangeReason>? onSelectionChange;

  /// In [TableSelectionMode.single], moving between rows with the keyboard
  /// selects the row focus lands on ([TableChangeReason.listNavigation]): an
  /// inspector follows the arrows.
  final bool selectionFollowsFocus;

  /// In [TableSelectionMode.single], a press on the selected row clears the
  /// selection: the row that opened an inspector closes it.
  final bool deselectOnPress;

  /// Called on every row activation (click, Enter, Space); rows are pressable
  /// with it or with a [selectionMode].
  final void Function(R row)? onRowPressed;

  /// A secondary click on a row (at the pointer), or the context-menu key or
  /// Shift+F10 on a focused row (at the row's start, under it): open a context
  /// menu there. [position] is global.
  final void Function(R row, Offset position)? onRowContextMenu;

  /// A row's actions, built once per row object like its cells: shown while
  /// the row is lit or focus is in it, on a scrim at the row's end that
  /// covers the last columns instead of taking a column. A press on them is
  /// theirs, never the row's.
  final GlazeTableCellBuilder<R>? actions;

  /// Groups the rows into sections ([GlazeTableSections]).
  final GlazeTableSections<R>? sections;

  /// Room the table leaves at its end for a panel over it (a non-modal
  /// inspector): the rows and the header narrow by it, columns hide by
  /// priority, and it follows the readable frame by frame (pass the panel's
  /// animated width).
  final Readable<double>? endInset;

  /// Outer content padding. The table's own box (and so its scroll viewport
  /// and scrollbar) fills its parent; the frame (the card fill, a hairline
  /// border and the container radius), the header and the rows are inset by
  /// it ([endInset] then extends its end). The frame closes under the last row when [hug]; rows scrolled into
  /// the bottom padding are clipped at the frame's edge. Null draws no frame
  /// and no padding (the app's own container does). Only in bounded height:
  /// unbounded, the padding insets the framed, fully-grown table.
  final EdgeInsets? padding;

  /// The color the table sits on, for the actions' scrim; null: the surface
  /// of the enclosing [GlazeElevation].
  final Color? surface;

  /// Pins the rows to one step of the density ladder; null follows the theme.
  final GlazeSizeName? size;

  /// Keeps the header in view while the body scrolls (default); false scrolls
  /// it away with the rows.
  final bool stickyHeader;

  /// In bounded height, the table is as tall as its lines up to that height
  /// and scrolls inside only past it: a short list ends at its last row (and
  /// a frame around a loose-height table closes under it) instead of filling
  /// the space with an empty body. Under tight height it still fills; with
  /// no rows the [empty] slot keeps the whole height.
  final bool hug;
  final String? semanticLabel;

  /// Shown under the header when there are no rows ([GlazeTableEmpty]).
  final Widget? empty;

  @override
  Widget build(BuildContext context) {
    final sections = this.sections;
    return RawTable<R, K>(
      columns: [for (final c in columns) TableColumnSpec<R>(id: c.id, label: c.label, sortBy: c.sortBy)],
      rows: rows,
      rowKey: rowKey,
      sort: sort,
      defaultSort: defaultSort,
      onSortChange: onSortChange,
      selectionMode: selectionMode,
      selection: selection,
      defaultSelection: defaultSelection,
      onSelectionChange: onSelectionChange,
      sections: sections?._spec,
      collapsed: sections?.collapsed,
      defaultCollapsed: sections?.defaultCollapsed ?? const {},
      onCollapsedChange: sections?.onCollapsedChange,
      rowsFocusable: onRowPressed != null || actions != null || onRowContextMenu != null,
      selectionFollowsFocus: selectionFollowsFocus,
      deselectOnPress: deselectOnPress,
      semanticLabel: semanticLabel,
      builder: (context, parts) => _TableLook<R, K>(parts: parts, table: this),
    );
  }
}

double _rowHeight(GlazeThemeData t) {
  final s = t.text.control;
  return (s.fontSize! * s.height! + 2 * t.size.cellPy).roundToDouble();
}

/// Space above a section header that follows other lines.
const double _sectionGap = 8;

/// The width of the actions' scrim fade.
const double _scrimFade = 24;

/// What the header, lines and the table share: the raw table's controller and
/// focus bookkeeping, plus the hover's lit line.
class _Model<R, K> {
  _Model(this.parts);

  final RawTableParts<R, K> parts;

  TableController<R, K> get controller => parts.controller;
  Computed<GlazeTableSort?> get sort => parts.controller.sort;
  Computed<List<TableItem<R, K>>> get items => parts.controller.items;
  Computed<Map<Object?, int>> get itemIndex => parts.controller.itemIndex;
  Map<Object?, FocusNode> get nodes => parts.nodes;

  /// The lit line by identity (hover or keyboard), so it survives re-sorts.
  final Signal<Object?> litKey = signal(null, name: 'table.litKey');
  late final Computed<int?> litIndex = computed(() {
    final k = litKey.value;
    return k == null ? null : itemIndex.value[k];
  }, name: 'table.litIndex');

  /// The header's bottom rule is the line above line 0.
  late final Computed<bool> headRuleHidden = computed(() => litIndex.value == 0, name: 'table.headRule');
}

/// Hides columns by priority until the rest fit [width].
List<GlazeTableColumn<R>> _fit<R>(List<GlazeTableColumn<R>> columns, double width) {
  if (!width.isFinite || columns.length < 2) return columns;
  double need(GlazeTableColumn<R> c) => c.width ?? c.minWidth ?? 0;
  var total = 0.0;
  for (final c in columns) {
    total += need(c);
  }
  if (total <= width) return columns;
  final shown = [...columns];
  while (total > width && shown.length > 1) {
    var drop = shown.length - 1;
    for (var i = shown.length - 1; i >= 0; i--) {
      if (shown[i].priority < shown[drop].priority) drop = i;
    }
    total -= need(shown.removeAt(drop));
  }
  return shown;
}

/// The look over a [RawTable]: the header, the lines and the fluid hover.
class _TableLook<R, K> extends StatefulWidget {
  const _TableLook({required this.parts, required this.table});

  final RawTableParts<R, K> parts;
  final GlazeTable<R, K> table;

  @override
  State<_TableLook<R, K>> createState() => _TableLookState<R, K>();
}

class _TableLookState<R, K> extends State<_TableLook<R, K>> with ReactiveState<_TableLook<R, K>> {
  late final _Model<R, K> _model = _Model(widget.parts);
  final _hover = GlobalKey<GlazeFluidHoverState>();
  late final void Function() _stop;

  GlazeThemeData? _pinFrom;
  GlazeSizeName? _pinSize;
  GlazeThemeData? _pinned;

  // The columns that fit, kept as one instance while the same ones fit so a
  // resize does not rebuild the rows' cells.
  List<GlazeTableColumn<R>>? _shown;
  // The table under the width, reused while the same columns fit: a resize
  // (an inspector sliding in) only lays the rows out again.
  Widget? _laid;
  bool? _laidBounded;

  @override
  void initState() {
    super.initState();
    // The lit line follows its id through re-sorts and updates: after layout,
    // move the highlight to the id's new index (a no-op when it is there).
    _stop = watch(() => _model.itemIndex.value, (_, _, _) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted) return;
        final key = _model.litKey.peek();
        if (key == null) return;
        _hover.currentState?.setActive(_model.itemIndex.peek()[key]);
      });
    });
  }

  @override
  void dispose() {
    _stop();
    super.dispose();
  }

  GlazeThemeData _theme(BuildContext context) {
    final base = GlazeTheme.of(context);
    final size = widget.table.size;
    if (size == null || size == base.sizeName) return base;
    if (!identical(_pinFrom, base) || _pinSize != size) {
      _pinFrom = base;
      _pinSize = size;
      _pinned = base.copyWith(size: size);
    }
    return _pinned!;
  }

  @override
  Widget build(BuildContext context) {
    final t = _theme(context);
    final pinned = !identical(t, GlazeTheme.maybeOf(context));
    Widget table = Builder(builder: _table);
    if (pinned) table = GlazeTheme(data: t, child: table);
    final inset = widget.table.endInset;
    if (inset != null && widget.table.padding == null) {
      final inner = table;
      table = Reactive(
        builder: (context) => Padding(
          padding: EdgeInsetsDirectional.only(end: inset.value.clamp(0, double.infinity)),
          child: inner,
        ),
      );
    }
    return table;
  }

  List<GlazeTableColumn<R>> _columnsFor(double width) {
    final fit = _fit(widget.table.columns, width);
    final prev = _shown;
    if (prev != null && prev.length == fit.length) {
      var same = true;
      for (var i = 0; i < fit.length; i++) {
        if (!identical(prev[i], fit[i])) {
          same = false;
          break;
        }
      }
      if (same) return prev;
    }
    return _shown = identical(fit, widget.table.columns) ? fit : List.unmodifiable(fit);
  }

  // The frame: the card's fill and hairline border, under the lines.
  Widget _frame(GlazeThemeData t, Widget child) => DecoratedBox(
    decoration: BoxDecoration(
      color: t.colors.card,
      border: Border.all(color: t.colors.border, width: _frameLine),
      borderRadius: BorderRadius.circular(t.shape.container),
    ),
    child: child,
  );

  Widget _framed(
    BuildContext context,
    GlazeThemeData t,
    BoxConstraints box,
    Widget body,
    bool bounded,
    double height,
    double Function(TableItem<R, K>, int) extent,
    EdgeInsets pad,
  ) {
    if (!bounded) {
      return Padding(
        padding: pad,
        child: _frame(
          t,
          ClipRRect(borderRadius: BorderRadius.circular(math.max(0.0, t.shape.container - _frameLine)), child: body),
        ),
      );
    }
    return Stack(
      fit: StackFit.expand,
      children: [
        Reactive(
          builder: (context) {
            final items = _model.items.value;
            final room = box.maxHeight - pad.bottom;
            var bottom = room;
            if (widget.table.hug && items.isNotEmpty) {
              var sum = height;
              for (var i = 0; i < items.length; i++) {
                sum += extent(items[i], i);
              }
              bottom = math.min(room, pad.top + 2 * _frameLine + sum);
            }
            return Positioned(
              left: pad.left,
              top: pad.top,
              right: pad.right,
              height: math.max(0.0, bottom - pad.top),
              child: _frame(t, const SizedBox.expand()),
            );
          },
        ),
        body,
      ],
    );
  }

  Widget _table(BuildContext context) {
    // A real rebuild (theme, inputs): lay out afresh.
    _laid = null;
    final t = GlazeTheme.of(context);
    final height = _rowHeight(t);
    final parts = widget.parts..rowHeight = height;
    final table = widget.table;
    final sticky = table.stickyHeader;
    final surface = table.surface ?? t.surface(GlazeElevation.of(context));

    double extent(TableItem<R, K> item, int index) =>
        item is TableSectionItem<R, K> && index > 0 ? height + _sectionGap : height;
    parts
      ..leading = sticky ? 0 : height
      ..extentOf = table.sections == null
          ? null
          : (i) {
              final items = _model.items.peek();
              return i < items.length ? extent(items[i], i) : height;
            };

    final radius = math.max(0.0, t.shape.container - _frameLine);

    // The frame's outer height under [room] (the box less the bottom
    // padding): the lines' own height when [hug], else all of it.
    double frameBottom(EdgeInsets pad, List<TableItem<R, K>> items, double room) {
      if (!table.hug || items.isEmpty) return room;
      var sum = height;
      for (var i = 0; i < items.length; i++) {
        sum += extent(items[i], i);
      }
      return math.min(room, pad.top + 2 * _frameLine + sum);
    }

    Widget lay(List<GlazeTableColumn<R>> columns, bool bounded, EdgeInsets? pad) {
      final framed = pad != null && bounded;
      final line = framed ? _frameLine : 0.0;
      final header = _Header<R, K>(model: _model, columns: columns, height: height);
      Widget body = Reactive(
        builder: (context) {
          final items = _model.items.value;
          if (items.isEmpty) {
            final empty = table.empty ?? const SizedBox.shrink();
            return framed
                ? Padding(padding: EdgeInsets.fromLTRB(pad.left + line, 0, pad.right + line, 0), child: empty)
                : empty;
          }
          final offset = sticky ? 0 : 1;
          return ListView.builder(
            controller: parts.scroll,
            padding: framed
                ? EdgeInsets.fromLTRB(pad.left + line, sticky ? 0 : pad.top + line, pad.right + line, pad.bottom)
                : EdgeInsets.zero,
            shrinkWrap: !bounded,
            itemExtent: table.sections == null ? height : null,
            itemExtentBuilder: table.sections == null
                ? null
                : (i, _) {
                    if (i >= items.length + offset) return null;
                    if (i < offset) return height;
                    return extent(items[i - offset], i - offset);
                  },
            itemCount: items.length + offset,
            findChildIndexCallback: (key) {
              if (key is! ValueKey<Object?>) return null;
              final i = _model.itemIndex.peek()[key.value];
              return i == null ? null : i + offset;
            },
            itemBuilder: (context, i) {
              if (i < offset) return header;
              final index = i - offset;
              return switch (items[index]) {
                TableRowItem<R, K>(:final row, key: final id) => _Row<R, K>(
                  key: ValueKey<Object?>(id),
                  model: _model,
                  id: id,
                  index: index,
                  row: row,
                  columns: columns,
                  table: table,
                  surface: surface,
                ),
                final TableSectionItem<R, K> item => _Section<R, K>(
                  key: ValueKey<Object?>(item.id),
                  model: _model,
                  id: item.id,
                  index: index,
                  item: item,
                  spec: table.sections!,
                  gap: index > 0 ? _sectionGap : 0,
                ),
                final TableMoreItem<R, K> item => _More<R, K>(
                  key: ValueKey<Object?>(item.id),
                  model: _model,
                  id: item.id,
                  index: index,
                  item: item,
                  spec: table.sections!,
                ),
              };
            },
          );
        },
      );
      body = NotificationListener<ScrollUpdateNotification>(
        onNotification: (n) {
          if (n.metrics.axis == Axis.vertical && n.depth == 0) {
            _hover.currentState?.scrolled(n.scrollDelta ?? 0);
          }
          return false;
        },
        child: body,
      );
      body = GlazeFluidHover(
        key: _hover,
        highlight: GlazeFluidLook(color: t.colors.hover, radius: 0),
        onActiveChange: (i) {
          final item = i == null ? null : _model.items.peek().elementAtOrNull(i);
          _model.litKey.value = item?.id;
        },
        child: body,
      );
      if (framed) {
        // The rows paint inside the frame (a paint-only clip: hit testing
        // keeps the whole viewport, so the wheel works over the padding), and
        // the scrollbar sits outside the clip, at the box's edge.
        final scrolled = body;
        body = Reactive(
          builder: (context) {
            final items = _model.items.value;
            final held = sticky || items.isEmpty;
            final origin = held ? pad.top + line + height : 0.0;
            return RawScrollbar(
              controller: parts.scroll,
              thickness: 6,
              radius: const Radius.circular(3),
              thumbColor: t.colors.mutedForeground.withValues(alpha: 0.5),
              child: _PaintClip(
                rrectOf: (size) {
                  final bottom = frameBottom(pad, items, size.height + origin - pad.bottom) - line - origin;
                  return RRect.fromRectAndCorners(
                    Rect.fromLTRB(
                      pad.left + line,
                      held ? 0 : pad.top + line,
                      math.max(pad.left + line, size.width - pad.right - line),
                      math.max(held ? 0 : pad.top + line, bottom),
                    ),
                    topLeft: held ? Radius.zero : Radius.circular(radius),
                    topRight: held ? Radius.zero : Radius.circular(radius),
                    bottomLeft: Radius.circular(radius),
                    bottomRight: Radius.circular(radius),
                  );
                },
                child: ScrollConfiguration(
                  behavior: ScrollConfiguration.of(context).copyWith(scrollbars: false),
                  child: scrolled,
                ),
              ),
            );
          },
        );
      }
      return Column(
        mainAxisSize: bounded ? MainAxisSize.max : MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Reactive(
            builder: (context) {
              if (!(sticky || _model.items.value.isEmpty)) return const SizedBox.shrink();
              if (!framed) return header;
              return Padding(
                padding: EdgeInsets.fromLTRB(pad.left + line, pad.top + line, pad.right + line, 0),
                child: ClipRRect(
                  borderRadius: BorderRadius.vertical(top: Radius.circular(radius)),
                  child: header,
                ),
              );
            },
          ),
          if (bounded) Expanded(child: body) else body,
        ],
      );
    }

    return DefaultTextStyle(
      style: t.text.control.copyWith(color: t.colors.foreground),
      maxLines: 1,
      overflow: TextOverflow.ellipsis,
      softWrap: false,
      child: LayoutBuilder(
        builder: (context, box) {
          final bounded = box.hasBoundedHeight;
          final base = table.padding;
          if (base != null) {
            // Framed: [endInset] extends the padding's end (the viewport keeps
            // the whole box), frame by frame; the lines lay out afresh.
            final inset = table.endInset;
            return Reactive(
              builder: (context) {
                final pad = base.copyWith(right: base.right + (inset?.value.clamp(0, double.infinity) ?? 0));
                final columns = _columnsFor(math.max(0.0, box.maxWidth - pad.horizontal - 2 * _frameLine));
                return _framed(context, t, box, lay(columns, bounded, pad), bounded, height, extent, pad);
              },
            );
          }
          final prev = _shown;
          final columns = _columnsFor(box.maxWidth);
          final laid = _laid;
          final body = laid != null && identical(prev, columns) && _laidBounded == bounded
              ? laid
              : (_laid = lay(columns, bounded, null));
          _laidBounded = bounded;
          if (!bounded || !table.hug) return body;
          // The lines' own height (they are fixed extents), capped by the box.
          return Reactive(
            builder: (context) {
              final items = _model.items.value;
              if (items.isEmpty) return body;
              var extentSum = height;
              for (var i = 0; i < items.length; i++) {
                extentSum += extent(items[i], i);
              }
              return SizedBox(height: extentSum < box.maxHeight ? extentSum : box.maxHeight, child: body);
            },
          );
        },
      ),
    );
  }
}

/// The frame's hairline border width: the lines sit inside it.
const _frameLine = 1.0;

/// Clips what the child paints to a rounded rectangle without touching hit
/// testing: a scroll view keeps its whole viewport, the rows show only inside
/// the frame.
class _PaintClip extends SingleChildRenderObjectWidget {
  const _PaintClip({required this.rrectOf, required super.child});

  final RRect Function(Size size) rrectOf;

  @override
  RenderObject createRenderObject(BuildContext context) => _RenderPaintClip(rrectOf);

  @override
  void updateRenderObject(BuildContext context, _RenderPaintClip renderObject) => renderObject
    ..rrectOf = rrectOf
    ..markNeedsPaint();
}

class _RenderPaintClip extends RenderProxyBox {
  _RenderPaintClip(this.rrectOf);

  RRect Function(Size size) rrectOf;

  @override
  void paint(PaintingContext context, Offset offset) {
    final child = this.child;
    if (child == null) return;
    layer = context.pushClipRRect(
      needsCompositing,
      offset,
      Offset.zero & size,
      rrectOf(size),
      super.paint,
      oldLayer: layer as ClipRRectLayer?,
    );
  }
}

Widget _slot(GlazeTableColumn<dynamic> c, Widget child) =>
    c.width != null ? SizedBox(width: c.width, child: child) : Expanded(flex: c.flex, child: child);

Color _rule(GlazeThemeData t) => t.colors.accent.withValues(alpha: t.colors.accent.a * 0.4);

/// The header row: sortable headers are buttons.
class _Header<R, K> extends StatefulWidget {
  const _Header({required this.model, required this.columns, required this.height});
  final _Model<R, K> model;
  final List<GlazeTableColumn<R>> columns;
  final double height;

  @override
  State<_Header<R, K>> createState() => _HeaderState<R, K>();
}

class _HeaderState<R, K> extends State<_Header<R, K>> with TickerProviderStateMixin, ReactiveState<_Header<R, K>> {
  late final GlazeMotion<double> _hide = motionDouble(
    widget.model.headRuleHidden.peek() ? 1 : 0,
    name: 'table.head.rule',
  );
  late final void Function() _stop;

  @override
  void initState() {
    super.initState();
    _stop = watch(() => widget.model.headRuleHidden.value, (hidden, _, _) {
      _hide.animateTo(hidden ? 1 : 0, GlazeTransition.fade);
    });
  }

  @override
  void dispose() {
    _stop();
    _hide.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final cells = Row(
      children: [
        for (final c in widget.columns)
          _slot(c, _HeaderCell<R, K>(key: ValueKey(c.id), model: widget.model, column: c)),
      ],
    );
    return Semantics(
      container: true,
      explicitChildNodes: true,
      child: SizedBox(
        height: widget.height,
        child: Reactive(
          builder: (context) {
            final rule = _rule(t);
            return DecoratedBox(
              decoration: BoxDecoration(
                border: Border(
                  bottom: BorderSide(color: rule.withValues(alpha: rule.a * (1 - _hide.value.value))),
                ),
              ),
              child: DefaultTextStyle.merge(style: const TextStyle(), child: cells),
            );
          },
        ),
      ),
    );
  }
}

class _HeaderCell<R, K> extends StatefulWidget {
  const _HeaderCell({super.key, required this.model, required this.column});
  final _Model<R, K> model;
  final GlazeTableColumn<R> column;

  @override
  State<_HeaderCell<R, K>> createState() => _HeaderCellState<R, K>();
}

class _HeaderCellState<R, K> extends State<_HeaderCell<R, K>>
    with TickerProviderStateMixin, ReactiveState<_HeaderCell<R, K>> {
  final Signal<bool> _hovered = signal(false, name: 'table.head.hovered');
  final Signal<bool> _focused = signal(false, name: 'table.head.focused');
  late final Computed<bool> _active = computed(
    () => widget.model.sort.value?.column == widget.column.id,
    name: 'table.head.active',
  );
  late final Computed<bool> _desc = computed(
    () => _active.value && widget.model.sort.value!.descending,
    name: 'table.head.desc',
  );
  late final Computed<bool> _shown = computed(
    () => _active.value || _hovered.value || _focused.value,
    name: 'table.head.shown',
  );
  late final Computed<String?> _value = computed(
    () => !_active.value ? null : (_desc.value ? 'sorted descending' : 'sorted ascending'),
    name: 'table.head.value',
  );
  late final GlazeMotion<double> _glow = motionDouble(_shown.peek() ? 1 : 0, name: 'table.head.glow');
  late final void Function() _stop;

  @override
  void initState() {
    super.initState();
    _stop = watch(() => _shown.value, (shown, _, _) {
      _glow.animateTo(shown ? 1 : 0, GlazeTransition.fade);
    });
  }

  @override
  void dispose() {
    _stop();
    _glow.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final c = widget.column;
    final label = Text(
      c.label,
      style: t.text.control.weight(GlazeWeight.semibold).copyWith(color: t.colors.foreground),
    );
    Widget pad(Widget child) => Padding(
      padding: EdgeInsets.symmetric(horizontal: t.size.px),
      child: child,
    );

    if (c.sortBy == null) {
      return Semantics(
        label: c.semanticLabel,
        child: pad(Align(alignment: c.align.alignment, child: label)),
      );
    }

    // The chevron's slot is always there, so the label never shifts; numbers
    // keep the label flush with their right edge by putting it first.
    final glyph = Reactive(
      builder: (context) {
        final ink = _active.value ? t.colors.foreground : t.colors.mutedForeground;
        return GlazeIcon(
          _desc.value ? iconChevronDown : iconChevronUp,
          size: 14,
          color: ink.withValues(alpha: ink.a * _glow.value.value),
        );
      },
    );
    final content = Row(
      mainAxisSize: MainAxisSize.min,
      spacing: 2,
      children: c.align == GlazeTableAlign.end ? [glyph, Flexible(child: label)] : [Flexible(child: label), glyph],
    );

    return widget.model.parts.header(
      id: c.id,
      label: c.semanticLabel ?? c.label,
      semanticValue: _value,
      onHoverChange: (h) => _hovered.value = h,
      onFocusChange: (f) => _focused.value = f,
      builder: (context, state) => Reactive(
        builder: (context) => DecoratedBox(
          decoration: BoxDecoration(
            border: state.focusVisible.value ? Border.all(color: t.brand.focusRing) : null,
            borderRadius: BorderRadius.circular(t.shape.bg),
          ),
          child: SizedBox.expand(
            child: pad(Align(alignment: c.align.alignment, child: content)),
          ),
        ),
      ),
    );
  }
}

bool _sameColumns(List<GlazeTableColumn<dynamic>> a, List<GlazeTableColumn<dynamic>> b) {
  if (identical(a, b)) return true;
  if (a.length != b.length) return false;
  for (var i = 0; i < a.length; i++) {
    if (!identical(a[i], b[i])) return false;
  }
  return true;
}

/// A body line: a row, a section header or a "show all" line. Each is a
/// fluid-hover target at its display [index] and keeps its id across moves.
abstract class _Line<R, K> extends StatefulWidget {
  const _Line({super.key, required this.model, required this.id, required this.index});
  final _Model<R, K> model;
  final Object? id;
  final int index;
}

/// The lit tone and the rule under a line, and its focus node.
abstract class _LineState<R, K, W extends _Line<R, K>> extends State<W>
    with TickerProviderStateMixin, ReactiveState<W> {
  late final Computed<bool> lit = computed(() => widget.model.litKey.value == widget.id, name: 'table.line.lit');
  late final Computed<bool> _ruleHidden = computed(() {
    final lit = widget.model.litIndex.value;
    final me = widget.model.itemIndex.value[widget.id];
    return lit != null && me != null && (me == lit || me == lit - 1);
  }, name: 'table.line.ruleHidden');
  late final GlazeMotion<double> glow = motionDouble(lit.peek() ? 1 : 0, name: 'table.line.glow');
  late final GlazeMotion<double> _hide = motionDouble(_ruleHidden.peek() ? 1 : 0, name: 'table.line.rule');
  final List<void Function()> _stops = [];
  final node = FocusNode(debugLabel: 'GlazeTable line');

  @override
  void initState() {
    super.initState();
    widget.model.nodes[widget.id] = node;
    _stops
      ..add(
        watch(() => lit.value, (lit, _, _) {
          glow.animateTo(lit ? 1 : 0, GlazeTransition.fade);
        }),
      )
      ..add(
        watch(() => _ruleHidden.value, (hidden, _, _) {
          _hide.animateTo(hidden ? 1 : 0, GlazeTransition.fade);
        }),
      );
  }

  @override
  void dispose() {
    for (final stop in _stops) {
      stop();
    }
    glow.dispose();
    _hide.dispose();
    if (identical(widget.model.nodes[widget.id], node)) widget.model.nodes.remove(widget.id);
    node.dispose();
    super.dispose();
  }

  /// The line's box: its rule under it, [fill] (reactive) under [child], the
  /// text lifting from muted to foreground while lit.
  Widget lineBox(GlazeThemeData t, Widget child, {Readable<bool>? fill}) {
    final muted = t.colors.mutedForeground, ink = t.colors.foreground;
    final rule = _rule(t);
    return Reactive(
      builder: (context) => DecoratedBox(
        decoration: BoxDecoration(
          color: (fill?.value ?? false) ? GlazeTable.selectedFillOf(t) : null,
          border: Border(
            bottom: BorderSide(color: rule.withValues(alpha: rule.a * (1 - _hide.value.value))),
          ),
        ),
        child: DefaultTextStyle.merge(
          style: TextStyle(color: Color.lerp(muted, ink, glow.value.value)),
          child: child,
        ),
      ),
    );
  }

  /// Keyboard focus lights the line; focus leaving the table puts the
  /// highlight out (decided after focus settled on its next node).
  void focusChanged(bool focused) {
    final model = widget.model;
    if (focused) {
      GlazeFluidScope.maybeOf(context)?.setActive(model.itemIndex.peek()[widget.id]);
      return;
    }
    final scope = GlazeFluidScope.maybeOf(context);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      final cur = FocusManager.instance.primaryFocus;
      final inTable = cur != null && cur.context?.findAncestorStateOfType<_LineState<R, K, _Line<R, K>>>() != null;
      if (!inTable) scope?.setActive(null);
    });
  }
}

/// A body row. Its cells and actions are built once per row object: the tone,
/// the rule and the actions' reveal animate around them, and a re-sort only
/// moves the widget.
class _Row<R, K> extends _Line<R, K> {
  const _Row({
    super.key,
    required super.model,
    required super.id,
    required super.index,
    required this.row,
    required this.columns,
    required this.table,
    required this.surface,
  });

  final R row;
  final List<GlazeTableColumn<R>> columns;
  final GlazeTable<R, K> table;
  final Color surface;

  @override
  State<_Row<R, K>> createState() => _RowState<R, K>();
}

class _RowState<R, K> extends _LineState<R, K, _Row<R, K>> {
  late final Computed<bool> _selected = computed(
    () => widget.model.controller.selected.value.contains(widget.id),
    name: 'table.row.selected',
  );
  final Signal<bool> _focusWithin = signal(false, name: 'table.row.focusWithin');
  late final Computed<bool> _revealed = computed(() => lit.value || _focusWithin.value, name: 'table.row.revealed');
  late final GlazeMotion<double> _reveal = motionDouble(0, name: 'table.row.reveal');
  late final GlazeTableRowState _state = GlazeTableRowState(lit: lit, selected: _selected, focused: _focusWithin);

  // The built cells and actions, reused until the row object, the columns,
  // the builders or the theme change.
  Widget? _cells;
  Widget? _actions;

  @override
  void initState() {
    super.initState();
    _stops.add(
      watch(() => _revealed.value, (shown, _, _) {
        _reveal.animateTo(shown ? 1 : 0, GlazeTransition.fade);
      }),
    );
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _cells = null;
    _actions = null;
  }

  @override
  void didUpdateWidget(_Row<R, K> old) {
    super.didUpdateWidget(old);
    if (!identical(old.row, widget.row) || !_sameColumns(old.columns, widget.columns)) _cells = null;
    if (!identical(old.row, widget.row) || old.table.actions != widget.table.actions) _actions = null;
  }

  @override
  void dispose() {
    _reveal.dispose();
    super.dispose();
  }

  Widget _buildCells(BuildContext context, GlazeThemeData t) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (final c in widget.columns)
          _slot(
            c,
            Padding(
              padding: EdgeInsets.symmetric(horizontal: t.size.px),
              child: Align(
                alignment: c.align.alignment,
                child: c.align == GlazeTableAlign.end
                    ? DefaultTextStyle.merge(
                        style: const TextStyle(fontFeatures: [FontFeature.tabularFigures()]),
                        child: c.cell(context, widget.row, _state),
                      )
                    : c.cell(context, widget.row, _state),
              ),
            ),
          ),
      ],
    );
  }

  Widget _buildActions(BuildContext context, GlazeThemeData t, Widget actions) {
    final rtl = Directionality.of(context) == TextDirection.rtl;
    final scrim = IgnorePointer(
      child: ReactivePaint(
        painter: _ScrimPainter(
          surface: widget.surface,
          active: GlazeTable.selectedFillOf(t),
          hover: t.colors.hover,
          selected: _selected,
          glow: glow.value,
          rtl: rtl,
        ),
      ),
    );
    final content = Stack(
      children: [
        Positioned.fill(child: scrim),
        Padding(
          padding: EdgeInsetsDirectional.only(start: _scrimFade, end: t.size.px),
          child: Align(widthFactor: 1, alignment: AlignmentDirectional.centerEnd, child: actions),
        ),
      ],
    );
    // Hidden actions take no pointer (a touch reaches the row) and stay out
    // of the Tab order unless this row holds the table's stop.
    final stop = widget.model.parts.tabStopOf(widget.id);
    return Reactive(
      builder: (context) {
        final shown = _reveal.value.value;
        return ExcludeFocusTraversal(
          excluding: !stop.value && !_focusWithin.value,
          child: IgnorePointer(
            ignoring: shown == 0 && !_revealed.value,
            child: Opacity(opacity: shown, child: content),
          ),
        );
      },
    );
  }

  void _contextMenuAtRow() {
    final menu = widget.table.onRowContextMenu;
    final box = context.findRenderObject() as RenderBox?;
    if (menu == null || box == null || !box.hasSize) return;
    final t = GlazeTheme.of(context);
    final rtl = Directionality.of(context) == TextDirection.rtl;
    final at = Offset(rtl ? box.size.width - t.size.px : t.size.px, box.size.height);
    menu(widget.row, box.localToGlobal(at));
  }

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final table = widget.table;
    _cells ??= _buildCells(context, t);
    final actionsBuilder = table.actions;
    if (actionsBuilder != null) _actions ??= _buildActions(context, t, actionsBuilder(context, widget.row, _state));
    final selectable = table.selectionMode != TableSelectionMode.none;
    final inner = lineBox(t, _cells!, fill: selectable ? _selected : null);

    final onPressed = table.onRowPressed;
    final interactive = onPressed != null || selectable || actionsBuilder != null || table.onRowContextMenu != null;
    Widget row;
    if (!interactive) {
      row = Semantics(container: true, child: inner);
      if (table.sections?.limit != null) {
        row = widget.model.parts.readOnlyRow(key: widget.id as K, node: node, onFocusChange: focusChanged, child: row);
      }
    } else {
      row = widget.model.parts.row(
        key: widget.id as K,
        node: node,
        selected: selectable ? _selected : null,
        onPressed: onPressed == null ? null : () => onPressed(widget.row),
        onContextMenu: table.onRowContextMenu == null ? null : _contextMenuAtRow,
        onFocusChange: focusChanged,
        builder: (context, _) => inner,
      );
    }
    final actions = _actions;
    if (actions != null) {
      // The actions sit over the row, not inside its pressable: a press on
      // them never reaches the row, and Enter on one is theirs.
      row = Focus(
        canRequestFocus: false,
        skipTraversal: true,
        onFocusChange: (f) => _focusWithin.value = f,
        child: Stack(
          children: [
            row,
            PositionedDirectional(end: 0, top: 0, bottom: 0, child: actions),
          ],
        ),
      );
    }
    final menu = table.onRowContextMenu;
    if (menu != null) {
      row = GestureDetector(onSecondaryTapUp: (d) => menu(widget.row, d.globalPosition), child: row);
    }
    return GlazeFluidItem(index: widget.index, child: row);
  }
}

/// The actions' backdrop: the row's own color (the surface, the selection's
/// tint, the lit tone) fading in over the last columns.
class _ScrimPainter extends ReactivePainter {
  _ScrimPainter({
    required this.surface,
    required this.active,
    required this.hover,
    required this.selected,
    required this.glow,
    required this.rtl,
  });

  final Color surface;
  final Color active;
  final Color hover;
  final Readable<bool> selected;
  final Readable<double> glow;
  final bool rtl;

  @override
  void paint(Canvas canvas, Size size) {
    var bg = surface;
    if (selected.value) bg = Color.alphaBlend(active, bg);
    final g = glow.value;
    if (g > 0) bg = Color.alphaBlend(hover.withValues(alpha: hover.a * g), bg);
    final fade = _scrimFade.clamp(0, size.width).toDouble();
    final clear = bg.withValues(alpha: 0);
    final from = rtl ? size.width : 0.0;
    final to = rtl ? size.width - fade : fade;
    canvas
      ..drawRect(
        Rect.fromLTRB(rtl ? to : from, 0, rtl ? from : to, size.height),
        Paint()..shader = ui.Gradient.linear(Offset(from, 0), Offset(to, 0), [clear, bg]),
      )
      ..drawRect(
        Rect.fromLTRB(rtl ? 0 : fade, 0, rtl ? size.width - fade : size.width, size.height),
        Paint()..color = bg,
      );
  }
}

/// A section's header line: a chevron when it folds, the label, the row
/// count, and the section's trailing content.
class _Section<R, K> extends _Line<R, K> {
  const _Section({
    super.key,
    required super.model,
    required super.id,
    required super.index,
    required this.item,
    required this.spec,
    required this.gap,
  });

  final TableSectionItem<R, K> item;
  final GlazeTableSections<R> spec;
  final double gap;

  @override
  State<_Section<R, K>> createState() => _SectionState<R, K>();
}

class _SectionState<R, K> extends _LineState<R, K, _Section<R, K>> {
  late final GlazeMotion<double> _turn = motionDouble(widget.item.collapsed ? 1 : 0, name: 'table.section.turn');

  @override
  void didUpdateWidget(_Section<R, K> old) {
    super.didUpdateWidget(old);
    if (old.item.collapsed != widget.item.collapsed) {
      _turn.animateTo(widget.item.collapsed ? 1 : 0, GlazeTransition.fade);
    }
  }

  @override
  void dispose() {
    _turn.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final spec = widget.spec;
    final item = widget.item;
    final label = spec.label(item.section);
    final trailing = spec.trailing?.call(context, item.section);
    final content = Padding(
      padding: EdgeInsets.symmetric(horizontal: t.size.px),
      child: Row(
        spacing: 8,
        children: [
          Expanded(
            child: Row(
              spacing: 6,
              children: [
                if (spec.collapsible)
                  Reactive(
                    builder: (context) => Transform.rotate(
                      // Down when open, pointing at the label (start) when folded.
                      angle: _turn.value.value * (Directionality.of(context) == TextDirection.rtl ? 1 : -1) * 1.5707963,
                      child: GlazeIcon(iconChevronDown, size: 14, color: t.colors.mutedForeground),
                    ),
                  ),
                Flexible(
                  child: Text(
                    label,
                    style: t.text.control.weight(GlazeWeight.semibold).copyWith(color: t.colors.foreground),
                  ),
                ),
                Text(
                  '${item.count}',
                  style: t.text.control.copyWith(
                    color: t.colors.mutedForeground,
                    fontFeatures: const [FontFeature.tabularFigures()],
                  ),
                ),
              ],
            ),
          ),
          ?trailing,
        ],
      ),
    );
    final box = lineBox(t, content);
    final Widget line = spec.collapsible
        ? widget.model.parts.section(
            section: item.section,
            node: node,
            label: '$label, ${item.count}',
            onFocusChange: focusChanged,
            builder: (context, _) => box,
          )
        : Semantics(container: true, header: true, child: box);
    return Padding(
      padding: EdgeInsets.only(top: widget.gap),
      child: GlazeFluidItem(index: widget.index, child: line),
    );
  }
}

/// The line under a section's first rows that shows the rest.
class _More<R, K> extends _Line<R, K> {
  const _More({
    super.key,
    required super.model,
    required super.id,
    required super.index,
    required this.item,
    required this.spec,
  });

  final TableMoreItem<R, K> item;
  final GlazeTableSections<R> spec;

  @override
  State<_More<R, K>> createState() => _MoreState<R, K>();
}

class _MoreState<R, K> extends _LineState<R, K, _More<R, K>> {
  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final item = widget.item;
    final text = widget.spec.moreLabel?.call(item.hidden, item.count) ?? 'Show all ${item.count}';
    final content = Padding(
      padding: EdgeInsets.symmetric(horizontal: t.size.px),
      child: Row(
        spacing: 4,
        children: [
          Flexible(child: Text(text)),
          GlazeIcon(iconChevronDown, size: 14, color: t.colors.mutedForeground),
        ],
      ),
    );
    final box = lineBox(t, content);
    return GlazeFluidItem(
      index: widget.index,
      child: widget.model.parts.more(
        section: item.section,
        node: node,
        label: text,
        onFocusChange: focusChanged,
        builder: (context, _) => box,
      ),
    );
  }
}
