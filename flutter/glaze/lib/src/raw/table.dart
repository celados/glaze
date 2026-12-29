import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../behavior/agent.dart';
import '../behavior/change.dart';
import '../behavior/table.dart';
import '../foundation/interaction.dart';
import 'agent.dart';

/// What a [RawTable] hands its builder: the controller (sorted rows, display
/// items, order, selection, folded sections), the focus bookkeeping of the
/// items that are built, and wired headers, rows, section headers and "show
/// all" items.
///
/// Body items are a table's display lines ([TableController.items]): rows,
/// and with sections, section headers and "show all" items. Keyboard focus
/// roves over the ones that take focus (rows when the table is interactive,
/// headers of foldable sections, "show all" items) as one Tab stop.
final class RawTableParts<R, K> {
  RawTableParts._(this._host);
  final _RawTableState<R, K> _host;

  TableController<R, K> get controller => _host._c;

  /// Item focus nodes by item id ([TableItem.id]): the items that are built
  /// register theirs.
  final Map<Object?, FocusNode> nodes = {};

  /// The item holding keyboard focus, by id (reactive).
  final Signal<Object?> focusKey = signal(null, name: 'table.focusKey');

  /// The body's scroll controller (the raw table owns it).
  ScrollController get scroll => _host._scroll;

  /// A body row's height, the extent of an item [extentOf] does not cover.
  /// Set it from layout.
  double rowHeight = 36;

  /// The extent of the display item at an index, for scrolling to an item
  /// that is not built yet. Set it from layout; null: every item is
  /// [rowHeight].
  double Function(int index)? extentOf;

  /// Scroll extent above the first item (a header that scrolls away with the
  /// rows). Set it from layout.
  double leading = 0;

  /// Whether the item is a keyboard stop.
  bool focusable(TableItem<R, K> item) => switch (item) {
    TableRowItem() => _host.widget.selectionMode != TableSelectionMode.none || _host.widget.rowsFocusable,
    TableSectionItem() => _host.widget.sections?.collapsible ?? false,
    TableMoreItem() => true,
  };

  /// The one item in the Tab order (reactive): the focused one, else the
  /// first selected row on screen, else the first item that takes focus.
  late final Computed<Object?> tabStop = computed(() {
    final items = controller.items.value;
    final index = controller.itemIndex.value;
    final f = focusKey.value;
    final i = index[f];
    if (i != null && focusable(items[i])) return f;
    final picked = controller.selected.value;
    if (picked.isNotEmpty) {
      for (final item in items) {
        if (item is TableRowItem<R, K> && picked.contains(item.key) && focusable(item)) return item.id;
      }
    }
    for (final item in items) {
      if (focusable(item)) return item.id;
    }
    return null;
  }, name: 'table.tabStop');

  final Map<Object?, Computed<bool>> _stops = {};
  final Map<Object, Computed<bool>> _open = {};

  /// Whether the item with [id] holds the Tab stop (reactive). Changes only
  /// for the two items the stop leaves and lands on.
  Readable<bool> tabStopOf(Object? id) =>
      _stops[id] ??= computed(() => tabStop.value == id, name: 'table.item.tabStop');

  double _extent(int i) => extentOf?.call(i) ?? rowHeight;

  /// Scrolls the body so the item at [index] is in view (no-op when it is).
  void reveal(int index) {
    final c = scroll;
    if (!c.hasClients) return;
    final p = c.position;
    var top = leading;
    for (var i = 0; i < index; i++) {
      top += _extent(i);
    }
    final bottom = top + _extent(index);
    double? to;
    if (top < p.pixels) {
      to = top;
    } else if (bottom > p.pixels + p.viewportDimension) {
      to = bottom - p.viewportDimension;
    }
    if (to != null) c.jumpTo(to.clamp(p.minScrollExtent, p.maxScrollExtent));
  }

  /// Focuses the first item that takes focus from [index] on in [direction]
  /// (1 down, -1 up), scrolling it into view; [keyboard] makes the move a
  /// keyboard navigation (a single table whose selection follows focus
  /// selects the row).
  void focusIndex(int index, {int direction = 1, bool keyboard = true}) {
    final items = controller.items.peek();
    var i = index;
    while (i >= 0 && i < items.length && !focusable(items[i])) {
      i += direction;
    }
    if (i < 0 || i >= items.length) return;
    final target = items[i];
    reveal(i);
    if (keyboard &&
        target is TableRowItem<R, K> &&
        _host.widget.selectionFollowsFocus &&
        controller.selectionMode == TableSelectionMode.single &&
        !controller.selected.peek().contains(target.key)) {
      controller.requestSelection(
        {target.key},
        reason: TableChangeReason.listNavigation,
        source: ChangeSource.keyboard,
      );
    }
    _requestFocus(target.id);
  }

  void _requestFocus(Object? id) {
    final node = nodes[id];
    if (node != null) {
      node.requestFocus();
      return;
    }
    WidgetsBinding.instance.addPostFrameCallback((_) => nodes[id]?.requestFocus());
  }

  /// Moves focus [delta] items from the item [id], over the ones that take
  /// no focus. An item that is not built yet is scrolled to first.
  void moveFocus(Object? id, int delta) {
    final from = controller.itemIndex.peek()[id];
    if (from == null) return;
    final items = controller.items.peek();
    var to = from + delta;
    while (to >= 0 && to < items.length && !focusable(items[to])) {
      to += delta.sign;
    }
    if (to < 0 || to >= items.length) return;
    focusIndex(to, direction: delta.sign);
  }

  /// A header of the sortable column [id], wired: a press, Enter or Space
  /// asks for the sort ([TableChangeReason.headerPress]).
  Widget header({
    required String id,
    required String label,
    Readable<String?>? semanticValue,
    ValueChanged<bool>? onHoverChange,
    ValueChanged<bool>? onFocusChange,
    required Widget Function(BuildContext context, GlazeInteraction interaction) builder,
  }) => GlazePressable(
    semanticLabel: label,
    semanticValue: semanticValue,
    excludeChildSemantics: true,
    onActivate: (source) => controller.pressHeader(id, source: source),
    onHoverChange: onHoverChange,
    onFocusChange: onFocusChange,
    builder: builder,
  );

  /// A pressable body row, wired: part of the one Tab stop, Up / Down /
  /// Home / End move focus, Left goes to its section's header, a press,
  /// Enter or Space activates it (selecting it when the table selects rows;
  /// Shift extends a range, Ctrl or ⌘ with A selects all). [onPressed] runs
  /// on every activation. [selected] is the row's selection (reactive).
  /// [onContextMenu] runs on the context-menu key or Shift+F10.
  Widget row({
    required K key,
    required FocusNode node,
    Readable<bool>? selected,
    VoidCallback? onPressed,
    VoidCallback? onContextMenu,
    ValueChanged<bool>? onFocusChange,
    required Widget Function(BuildContext context, GlazeInteraction interaction) builder,
  }) => Reactive(
    builder: (context) => GlazePressable(
      focusNode: node,
      skipTraversal: !tabStopOf(key).value,
      selected: selected,
      onKeyEvent: (n, e) => _host._onKey(key, e, onContextMenu: onContextMenu),
      onFocusChange: (focused) {
        if (focused) focusKey.value = key;
        onFocusChange?.call(focused);
      },
      onPressed: onPressed,
      onActivate: (source) => controller.pressRow(key, shift: HardwareKeyboard.instance.isShiftPressed, source: source),
      builder: builder,
    ),
  );

  /// A read-only row can receive focus from "show all" without becoming
  /// another Tab or arrow stop. Navigation continues from its own position.
  Widget readOnlyRow({
    required K key,
    required FocusNode node,
    required Widget child,
    ValueChanged<bool>? onFocusChange,
  }) => Focus(
    focusNode: node,
    skipTraversal: true,
    onFocusChange: onFocusChange,
    onKeyEvent: (n, e) => _host._onKey(key, e),
    child: child,
  );

  /// The header of [section], wired when sections fold: part of the one Tab
  /// stop, a press, Enter or Space folds or unfolds it, Left folds and Right
  /// unfolds; its semantics say whether it is expanded. [label] is its
  /// accessible name.
  Widget section({
    required Object section,
    required FocusNode node,
    String? label,
    ValueChanged<bool>? onFocusChange,
    required Widget Function(BuildContext context, GlazeInteraction interaction) builder,
  }) {
    final id = TableSectionId(section);
    final open = _open[section] ??= computed(() => !controller.isCollapsed(section), name: 'table.section.open');
    return Reactive(
      builder: (context) => GlazePressable(
        focusNode: node,
        skipTraversal: !tabStopOf(id).value,
        expanded: open,
        semanticLabel: label,
        onKeyEvent: (n, e) => _host._onKey(id, e),
        onFocusChange: (focused) {
          if (focused) focusKey.value = id;
          onFocusChange?.call(focused);
        },
        onActivate: (source) => controller.toggleSection(section, source: source),
        builder: builder,
      ),
    );
  }

  /// The "show all" item of [section], wired: part of the one Tab stop; a
  /// press, Enter or Space shows the rest of the section and
  /// focuses the first row it revealed.
  Widget more({
    required Object section,
    required FocusNode node,
    String? label,
    ValueChanged<bool>? onFocusChange,
    required Widget Function(BuildContext context, GlazeInteraction interaction) builder,
  }) {
    final id = TableMoreId(section);
    return Reactive(
      builder: (context) => GlazePressable(
        focusNode: node,
        skipTraversal: !tabStopOf(id).value,
        semanticLabel: label,
        onKeyEvent: (n, e) => _host._onKey(id, e),
        onFocusChange: (focused) {
          if (focused) focusKey.value = id;
          onFocusChange?.call(focused);
        },
        onActivate: (source) {
          final at = controller.itemIndex.peek()[id];
          controller.showAll(section);
          // The item gives way to the row that was hidden first: focus
          // stays at its place instead of falling out of the table.
          if (at != null) {
            final target = controller.items.peek()[at];
            _requestFocus(target.id);
          }
        },
        builder: builder,
      ),
    );
  }
}

/// A table without a look: a [TableController] connected to focus, keys,
/// presses and semantics (sorting by header, row selection, after UI SDK).
///
/// [builder] lays out the header and the rows with [RawTableParts]. The sort
/// is the app's controlled [sort] (read, never written) or the widget's own
/// (starting at [defaultSort]); so is the selection ([selection] /
/// [defaultSelection], with [selectionMode]). [onSortChange] and
/// [onSelectionChange] are how a change is asked: they run before a user or
/// agent change is written (the app writes its own source there) and may
/// cancel or override it; a write to the app's source is never reported.
class RawTable<R, K> extends StatefulWidget {
  const RawTable({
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
    this.deselectOnPress = false,
    this.sections,
    this.collapsed,
    this.defaultCollapsed = const {},
    this.onCollapsedChange,
    this.rowsFocusable = true,
    this.selectionFollowsFocus = false,
    this.semanticLabel,
    required this.builder,
  });

  final List<TableColumnSpec<R>> columns;
  final Readable<List<R>> rows;

  /// A row's identity, stable across updates and re-sorts.
  final K Function(R row) rowKey;

  /// The controlled sort (read, never written). Null: the table owns it.
  final Readable<TableSort?>? sort;

  /// The sort at first, when uncontrolled.
  final TableSort? defaultSort;
  final GlazeChangeCallback<TableSort?, TableChangeReason>? onSortChange;
  final TableSelectionMode selectionMode;

  /// The controlled selected keys (read, never written). Null: the table owns them.
  final Readable<Set<K>>? selection;

  /// The selected keys at first, when uncontrolled.
  final Set<K> defaultSelection;
  final GlazeChangeCallback<Set<K>, TableChangeReason>? onSelectionChange;

  /// In single mode, a press on the selected row clears the selection.
  final bool deselectOnPress;

  /// How rows group into sections; null: one run of rows.
  final TableSections<R>? sections;

  /// The controlled folded sections (read, never written). Null: the table
  /// owns them, starting at [defaultCollapsed].
  final Readable<Set<Object>>? collapsed;
  final Set<Object> defaultCollapsed;

  /// A user or agent is folding or unfolding a section: called before the
  /// write, may cancel or override.
  final GlazeChangeCallback<Set<Object>, TableChangeReason>? onCollapsedChange;

  /// Whether rows take keyboard focus when rows are not selectable (they do
  /// when they are). False: the keyboard roves over section headers and
  /// "show all" items only.
  final bool rowsFocusable;

  /// In a single-selection table, moving focus to a row from the keyboard
  /// (arrows, Home, End) selects it, through [onSelectionChange] with
  /// [TableChangeReason.listNavigation].
  final bool selectionFollowsFocus;

  /// The table's accessible name.
  final String? semanticLabel;
  final Widget Function(BuildContext context, RawTableParts<R, K> parts) builder;

  @override
  State<RawTable<R, K>> createState() => _RawTableState<R, K>();
}

class _RawTableState<R, K> extends State<RawTable<R, K>> with ReactiveState<RawTable<R, K>> {
  late final WidgetInput<TableInputs<R, K>> _inputs = input(_inputsOf(widget), name: 'rawTable.inputs');
  late final TableController<R, K> _c = TableController<R, K>(
    inputs: _inputs.readable,
    initialSort: widget.defaultSort,
    initialSelection: widget.defaultSelection,
    initialCollapsed: widget.defaultCollapsed,
  );
  late final RawTableParts<R, K> _parts = RawTableParts<R, K>._(this);
  final _scroll = ScrollController();
  final _agent = RawAgentSlot();

  // A stable function: the inputs stay equal while the caller's `rowKey` is
  // replaced by an equal closure.
  K _rowKey(R row) => widget.rowKey(row);

  TableInputs<R, K> _inputsOf(RawTable<R, K> w) => TableInputs<R, K>(
    columns: w.columns,
    rows: w.rows,
    rowKey: _rowKey,
    sort: w.sort,
    onSortChange: w.onSortChange,
    selectionMode: w.selectionMode,
    selection: w.selection,
    onSelectionChange: w.onSelectionChange,
    deselectOnPress: w.deselectOnPress,
    sections: w.sections,
    collapsed: w.collapsed,
    onCollapsedChange: w.onCollapsedChange,
  );

  @override
  void initState() {
    super.initState();
    _agent.bind(
      () => AgentTarget.of(
        _c,
        kind: 'table',
        label: widget.semanticLabel,
        actions: TableController.agentActions<R, K>(sections: widget.sections?.collapsible ?? false),
      ),
    );
  }

  @override
  void didUpdateWidget(RawTable<R, K> old) {
    super.didUpdateWidget(old);
    _inputs.sync(_inputsOf(widget));
  }

  @override
  void dispose() {
    _agent.dispose();
    _scroll.dispose();
    super.dispose();
  }

  KeyEventResult _onKey(Object? id, KeyEvent e, {VoidCallback? onContextMenu}) {
    if (e is! KeyDownEvent && e is! KeyRepeatEvent) return KeyEventResult.ignored;
    final k = e.logicalKey;
    final hk = HardwareKeyboard.instance;
    if (e is KeyDownEvent &&
        k == LogicalKeyboardKey.keyA &&
        (hk.isControlPressed || hk.isMetaPressed) &&
        _c.selectionMode == TableSelectionMode.multiple) {
      _c.selectAll();
      return KeyEventResult.handled;
    }
    if (onContextMenu != null &&
        e is KeyDownEvent &&
        (k == LogicalKeyboardKey.contextMenu || (k == LogicalKeyboardKey.f10 && hk.isShiftPressed))) {
      onContextMenu();
      return KeyEventResult.handled;
    }
    final items = _c.items.peek();
    if (k == LogicalKeyboardKey.arrowDown) {
      _parts.moveFocus(id, 1);
    } else if (k == LogicalKeyboardKey.arrowUp) {
      _parts.moveFocus(id, -1);
    } else if (k == LogicalKeyboardKey.home) {
      _parts.focusIndex(0);
    } else if (k == LogicalKeyboardKey.end) {
      _parts.focusIndex(items.length - 1, direction: -1);
    } else if (k == LogicalKeyboardKey.arrowLeft || k == LogicalKeyboardKey.arrowRight) {
      final i = _c.itemIndex.peek()[id];
      final item = i == null ? null : items[i];
      final left = k == LogicalKeyboardKey.arrowLeft;
      switch (item) {
        case TableSectionItem(:final section, :final collapsed) when widget.sections?.collapsible ?? false:
          if (left == collapsed) return KeyEventResult.ignored;
          _c.setCollapsed(section, left, source: ChangeSource.keyboard);
        case TableRowItem(:final section?) when left && (widget.sections?.collapsible ?? false):
          final at = _c.itemIndex.peek()[TableSectionId(section)];
          if (at == null) return KeyEventResult.ignored;
          _parts.focusIndex(at, keyboard: false);
        default:
          return KeyEventResult.ignored;
      }
    } else {
      return KeyEventResult.ignored;
    }
    return KeyEventResult.handled;
  }

  @override
  Widget build(BuildContext context) => Semantics(
    container: true,
    explicitChildNodes: true,
    label: widget.semanticLabel,
    child: widget.builder(context, _parts),
  );
}
