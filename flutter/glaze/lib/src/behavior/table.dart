import 'package:rill/rill.dart';

import 'agent.dart';
import 'change.dart';
import 'selection.dart';

/// Why a table's sort or selection changed (UI SDK vocabulary).
enum TableChangeReason implements ChangeReason {
  /// A press, Enter or Space on a sortable column header.
  headerPress('header-press'),

  /// A press, Enter or Space on a row.
  rowPress('item-press'),

  /// Ctrl or ⌘ with A selected every row.
  listNavigation('list-navigation'),

  /// A press, Enter, Space or Left / Right on a section header folded or
  /// unfolded its section.
  sectionPress('trigger-press'),

  /// A controller call from code or an agent.
  imperative('imperative');

  const TableChangeReason(this.vocabulary);
  @override
  final String vocabulary;
  @override
  bool get isDismissal => false;
}

/// The table's sort: which column, which way.
final class TableSort {
  const TableSort(this.column, {this.descending = false});
  final String column;
  final bool descending;

  @override
  bool operator ==(Object other) => other is TableSort && other.column == column && other.descending == descending;
  @override
  int get hashCode => Object.hash(column, descending);
}

/// How many rows can be selected.
enum TableSelectionMode {
  /// Rows are not selectable (the default).
  none,

  /// A press selects one row and replaces the previous one.
  single,

  /// A press toggles a row, Shift extends a range, Ctrl or ⌘ with A selects all.
  multiple,
}

/// A column as the behavior sees it: its id, the text an agent names it by,
/// and how a row sorts (null: not sortable).
final class TableColumnSpec<R> {
  const TableColumnSpec({required this.id, required this.label, this.sortBy});
  final String id;
  final String label;
  final Comparable<Object?> Function(R row)? sortBy;

  @override
  bool operator ==(Object other) =>
      other is TableColumnSpec<R> && other.id == id && other.label == label && other.sortBy == sortBy;

  @override
  int get hashCode => Object.hash(id, label, sortBy);
}

/// How a table groups its rows into sections (a Glaze-for-Flutter extension;
/// UI SDK's table has none). Rows sort inside their section; sections keep
/// their place whatever the sort.
///
/// Keep it stable between builds (a field): equal sections keep the
/// controller's derived lists.
final class TableSections<R> {
  const TableSections({required this.of, this.order, this.limit, this.collapsible = true})
    : assert(limit == null || limit > 0, 'limit must be positive');

  /// The section of a row (compared with `==`); a stable function (a
  /// tear-off or a `static`).
  final Object Function(R row) of;

  /// The sections in display order. Sections not listed follow, in the order
  /// their first row appears in the rows. Null: first appearance only.
  final List<Object>? order;

  /// The rows a section shows before a "show all" item; null shows every row.
  /// A section whose hidden rows hold a selected row shows them all.
  final int? limit;

  /// Whether a section header folds its rows away.
  final bool collapsible;

  @override
  bool operator ==(Object other) =>
      other is TableSections<R> &&
      other.of == of &&
      _sameList(other.order, order) &&
      other.limit == limit &&
      other.collapsible == collapsible;

  @override
  int get hashCode => Object.hash(of, order == null ? null : Object.hashAll(order!), limit, collapsible);
}

bool _sameList(List<Object>? a, List<Object>? b) {
  if (identical(a, b)) return true;
  if (a == null || b == null || a.length != b.length) return false;
  for (var i = 0; i < a.length; i++) {
    if (a[i] != b[i]) return false;
  }
  return true;
}

/// The identity of a section header among a table's display items.
final class TableSectionId {
  const TableSectionId(this.section);
  final Object section;
  @override
  bool operator ==(Object other) => other is TableSectionId && other.section == section;
  @override
  int get hashCode => Object.hash(TableSectionId, section);
  @override
  String toString() => 'TableSectionId($section)';
}

/// The identity of a section's "show all" item among a table's display items.
final class TableMoreId {
  const TableMoreId(this.section);
  final Object section;
  @override
  bool operator ==(Object other) => other is TableMoreId && other.section == section;
  @override
  int get hashCode => Object.hash(TableMoreId, section);
  @override
  String toString() => 'TableMoreId($section)';
}

/// One line of a table body in display order: a section header, a row, or a
/// section's "show all" item.
sealed class TableItem<R, K> {
  const TableItem();

  /// Unique among the items and stable across updates: the row's key, a
  /// [TableSectionId] or a [TableMoreId].
  Object? get id;
}

/// A section's header line.
final class TableSectionItem<R, K> extends TableItem<R, K> {
  const TableSectionItem(this.section, {required this.count, required this.collapsed});
  final Object section;

  /// The rows in the section, hidden ones included.
  final int count;
  final bool collapsed;

  @override
  Object get id => TableSectionId(section);

  @override
  bool operator ==(Object other) =>
      other is TableSectionItem<R, K> &&
      other.section == section &&
      other.count == count &&
      other.collapsed == collapsed;
  @override
  int get hashCode => Object.hash(section, count, collapsed);
}

/// A body row.
final class TableRowItem<R, K> extends TableItem<R, K> {
  const TableRowItem(this.row, this.key, {this.section});
  final R row;
  final K key;

  /// The row's section, or null in a table without sections.
  final Object? section;

  @override
  Object? get id => key;

  @override
  bool operator ==(Object other) =>
      other is TableRowItem<R, K> && identical(other.row, row) && other.key == key && other.section == section;
  @override
  int get hashCode => Object.hash(key, section);
}

/// The line under a section's first [TableSections.limit] rows that shows
/// the rest.
final class TableMoreItem<R, K> extends TableItem<R, K> {
  const TableMoreItem(this.section, {required this.hidden, required this.count});
  final Object section;

  /// The rows it would show.
  final int hidden;

  /// The rows in the section.
  final int count;

  @override
  Object get id => TableMoreId(section);

  @override
  bool operator ==(Object other) =>
      other is TableMoreItem<R, K> && other.section == section && other.hidden == hidden && other.count == count;
  @override
  int get hashCode => Object.hash(section, hidden, count);
}

bool _sameItems<R, K>(List<TableItem<R, K>> a, List<TableItem<R, K>> b) {
  if (identical(a, b)) return true;
  if (a.length != b.length) return false;
  for (var i = 0; i < a.length; i++) {
    if (a[i] != b[i]) return false;
  }
  return true;
}

bool _sameColumns<R>(List<TableColumnSpec<R>> a, List<TableColumnSpec<R>> b) {
  if (identical(a, b)) return true;
  if (a.length != b.length) return false;
  for (var i = 0; i < a.length; i++) {
    if (a[i] != b[i]) return false;
  }
  return true;
}

/// What a table is configured with; a raw widget owns it as a rill
/// `WidgetInput`.
final class TableInputs<R, K> {
  const TableInputs({
    required this.columns,
    required this.rows,
    required this.rowKey,
    this.sort,
    this.onSortChange,
    this.selectionMode = TableSelectionMode.none,
    this.selection,
    this.onSelectionChange,
    this.deselectOnPress = false,
    this.sections,
    this.collapsed,
    this.onCollapsedChange,
  });

  final List<TableColumnSpec<R>> columns;

  /// The live rows (a readable the caller owns).
  final Readable<List<R>> rows;

  /// A row's identity, stable across updates and re-sorts. Pass a stable
  /// function (a method tear-off), or equal inputs stop being equal.
  final K Function(R row) rowKey;

  /// The controlled sort (read, never written); null: the controller owns it.
  final Readable<TableSort?>? sort;
  final GlazeChangeCallback<TableSort?, TableChangeReason>? onSortChange;
  final TableSelectionMode selectionMode;

  /// The controlled selected keys (read, never written); null: the controller
  /// owns them.
  final Readable<Set<K>>? selection;
  final GlazeChangeCallback<Set<K>, TableChangeReason>? onSelectionChange;

  /// In single mode, a press on the selected row clears the selection (an
  /// inspector that the row opened closes).
  final bool deselectOnPress;

  /// How rows group into sections; null: one run of rows.
  final TableSections<R>? sections;

  /// The controlled folded sections (read, never written); null: the
  /// controller owns them.
  final Readable<Set<Object>>? collapsed;
  final GlazeChangeCallback<Set<Object>, TableChangeReason>? onCollapsedChange;

  @override
  bool operator ==(Object other) =>
      other is TableInputs<R, K> &&
      _sameColumns(other.columns, columns) &&
      identical(other.rows, rows) &&
      other.rowKey == rowKey &&
      identical(other.sort, sort) &&
      other.onSortChange == onSortChange &&
      other.selectionMode == selectionMode &&
      identical(other.selection, selection) &&
      other.onSelectionChange == onSelectionChange &&
      other.deselectOnPress == deselectOnPress &&
      other.sections == sections &&
      identical(other.collapsed, collapsed) &&
      other.onCollapsedChange == onCollapsedChange;

  @override
  int get hashCode => Object.hash(Object.hashAll(columns), rows, sort, selectionMode, selection, sections, collapsed);
}

typedef _Why = (TableChangeReason, ChangeSource);

bool _setEquals<T>(Set<T> a, Set<T> b) => a.length == b.length && a.containsAll(b);

/// A table's behavior (UI SDK table: sorting and row selection): the sort
/// and the selected rows, each through its own change funnel, the display
/// order and the selection rules ([SelectionModel]). Pure Dart.
final class TableController<R, K> {
  TableController({
    required this._inputs,
    TableSort? initialSort,
    Set<K> initialSelection = const {},
    Set<Object> initialCollapsed = const {},
  }) : _ownSort = signal<TableSort?>(initialSort, name: 'table.ownSort'),
       _ownSelection = signal<Set<K>>({...initialSelection}, name: 'table.ownSelection'),
       _ownCollapsed = signal<Set<Object>>({...initialCollapsed}, name: 'table.ownCollapsed') {
    sort;
    sorted;
    order;
    selected;
    _selectedList;
    _selection = SelectionModel<K, _Why>(
      selection: _selectedList,
      set: _setSelection,
      // Ranges and select-all run over the rows on screen: a folded section
      // or the hidden rest of one is not swept in.
      order: () => [
        for (final item in items.peek())
          if (item is TableRowItem<R, K>) item.key,
      ],
      multiple: () => _in.selectionMode == TableSelectionMode.multiple,
      selectable: (k) => order.peek().containsKey(k),
    );
    _selection.anchorState;
  }

  final Readable<TableInputs<R, K>> _inputs;

  /// What an agent may do with a table (behavior-layer.md §9): `sort` by a
  /// column's label and a direction; `select` a row by its key; `clear` the
  /// selection; with [sections], `collapse` and `expand` a section.
  static List<AgentAction<TableController<R, K>>> agentActions<R, K>({bool sections = false}) => [
    AgentAction(
      id: 'sort',
      label: 'Sort',
      arguments: const [
        AgentArgument('column', description: "The column's label or id."),
        AgentArgument('direction', description: '"ascending" (default) or "descending".', required: false),
      ],
      enabled: (c) => c._in.columns.any((x) => x.sortBy != null),
      invoke: (c, call) => c.sortByLabel(
        call.arg<String>('column'),
        descending: call.args['direction'] == 'descending',
        source: call.source,
      ),
    ),
    AgentAction(
      id: 'select',
      label: 'Select',
      arguments: [AgentArgument('row', description: "The row's key.")],
      enabled: (c) => c._in.selectionMode != TableSelectionMode.none,
      invoke: (c, call) => c.selectRow(call.arg<K>('row'), source: call.source),
    ),
    AgentAction(
      id: 'clear',
      label: 'Clear selection',
      enabled: (c) => c._in.selectionMode != TableSelectionMode.none && c.selected.peek().isNotEmpty,
      invoke: (c, call) => c.clearSelection(source: call.source),
    ),
    if (sections)
      for (final (id, label, folded) in const [
        ('collapse', 'Collapse section', true),
        ('expand', 'Expand section', false),
      ])
        AgentAction(
          id: id,
          label: label,
          arguments: const [AgentArgument('section', description: 'The section, as it prints.')],
          enabled: (c) => c._in.sections?.collapsible ?? false,
          invoke: (c, call) {
            final name = call.args['section'];
            for (final (section, _) in c.sections.peek()) {
              if (section == name || section.toString() == name.toString()) {
                return c.setCollapsed(section, folded, reason: TableChangeReason.imperative, source: call.source);
              }
            }
            throw AgentCallError('no section "$name"');
          },
        ),
  ];

  final Signal<TableSort?> _ownSort;
  final Signal<Set<K>> _ownSelection;
  final Signal<Set<Object>> _ownCollapsed;
  final Signal<Set<Object>> _showingAll = signal(<Object>{}, name: 'table.showingAll');
  late final ChangeFunnel<TableSort?, TableChangeReason> _sortFunnel = ChangeFunnel(_ownSort);
  late final ChangeFunnel<Set<K>, TableChangeReason> _selectionFunnel = ChangeFunnel(_ownSelection, equals: _setEquals);
  late final ChangeFunnel<Set<Object>, TableChangeReason> _collapsedFunnel = ChangeFunnel(
    _ownCollapsed,
    equals: _setEquals,
  );
  late final SelectionModel<K, _Why> _selection;

  TableInputs<R, K> get _in => _inputs.peek();

  /// The active sort, or null (reactive).
  late final Computed<TableSort?> sort = computed(() {
    final inputs = _inputs.value;
    return (inputs.sort ?? _ownSort).value;
  }, name: 'table.sort');

  // The rows sorted stably by the active column, sections not yet applied.
  late final Computed<List<R>> _sortedFlat = computed(() {
    final inputs = _inputs.value;
    final rows = inputs.rows.value;
    final s = sort.value;
    if (s == null) return rows;
    final sortBy = inputs.columns.where((c) => c.id == s.column).firstOrNull?.sortBy;
    if (sortBy == null) return rows;
    final keys = [for (final r in rows) sortBy(r)];
    final order = List<int>.generate(rows.length, (i) => i)
      ..sort((a, b) {
        var c = Comparable.compare(keys[a], keys[b]);
        if (s.descending) c = -c;
        return c != 0 ? c : a - b;
      });
    return [for (final i in order) rows[i]];
  }, name: 'table.sortedFlat');

  /// The sections in display order with their rows, sorted inside each
  /// (reactive); empty without [TableInputs.sections].
  late final Computed<List<(Object, List<R>)>> sections = computed(() {
    final spec = _inputs.value.sections;
    if (spec == null) return const [];
    final rows = _inputs.value.rows.value;
    final sortedRows = _sortedFlat.value;
    // Sections keep their place whatever the sort: listed ones first, then
    // first appearance in the caller's order.
    final ids = <Object>[];
    final seen = <Object>{};
    final present = {for (final r in rows) spec.of(r)};
    for (final id in spec.order ?? const <Object>[]) {
      if (present.contains(id) && seen.add(id)) ids.add(id);
    }
    for (final r in rows) {
      final id = spec.of(r);
      if (seen.add(id)) ids.add(id);
    }
    final buckets = {for (final id in ids) id: <R>[]};
    for (final r in sortedRows) {
      buckets[spec.of(r)]!.add(r);
    }
    return [for (final id in ids) (id, buckets[id]!)];
  }, name: 'table.sections');

  /// Every row in display order: sorted stably by the active column, inside
  /// its section when there are sections (folded and hidden rows included).
  late final Computed<List<R>> sorted = computed(() {
    if (_inputs.value.sections == null) return _sortedFlat.value;
    return [for (final (_, rows) in sections.value) ...rows];
  }, name: 'table.sorted');

  /// The folded sections (reactive).
  late final Computed<Set<Object>> collapsed = computed(
    () => (_inputs.value.collapsed ?? _ownCollapsed).value,
    name: 'table.collapsed',
    equals: (a, b) => _setEquals(a, b),
  );

  /// The body lines in display order (reactive): without sections, one
  /// [TableRowItem] per row; with them, each section's [TableSectionItem],
  /// then (unless folded) its rows up to [TableSections.limit] and a
  /// [TableMoreItem] for the rest.
  late final Computed<List<TableItem<R, K>>> items = computed(
    () {
      final inputs = _inputs.value;
      final rowKey = inputs.rowKey;
      final spec = inputs.sections;
      if (spec == null) return [for (final r in sorted.value) TableRowItem<R, K>(r, rowKey(r))];
      final folded = collapsed.value;
      final all = _showingAll.value;
      final limit = spec.limit;
      final out = <TableItem<R, K>>[];
      for (final (id, rows) in sections.value) {
        final isFolded = spec.collapsible && folded.contains(id);
        out.add(TableSectionItem<R, K>(id, count: rows.length, collapsed: isFolded));
        if (isFolded) continue;
        var shown = rows.length;
        if (limit != null && rows.length > limit && !all.contains(id)) {
          // A selected row is never hidden by the limit.
          final picked = selected.value;
          final hidesPick = picked.isNotEmpty && rows.skip(limit).any((r) => picked.contains(rowKey(r)));
          if (!hidesPick) shown = limit;
        }
        for (var i = 0; i < shown; i++) {
          out.add(TableRowItem<R, K>(rows[i], rowKey(rows[i]), section: id));
        }
        if (shown < rows.length) {
          out.add(TableMoreItem<R, K>(id, hidden: rows.length - shown, count: rows.length));
        }
      }
      return out;
    },
    name: 'table.items',
    equals: (a, b) => _sameItems(a, b),
  );

  /// Display index by item id (reactive): a row's key, a [TableSectionId] or a
  /// [TableMoreId].
  late final Computed<Map<Object?, int>> itemIndex = computed(() {
    final list = items.value;
    return {for (var i = 0; i < list.length; i++) list[i].id: i};
  }, name: 'table.itemIndex');

  /// Row index by key in display order (reactive).
  late final Computed<Map<K, int>> order = computed(() {
    final rowKey = _inputs.value.rowKey;
    final rows = sorted.value;
    return {for (var i = 0; i < rows.length; i++) rowKey(rows[i]): i};
  }, name: 'table.order');

  /// The selected row keys (reactive).
  late final Computed<Set<K>> selected = computed(
    () => (_inputs.value.selection ?? _ownSelection).value,
    name: 'table.selected',
    equals: (a, b) => _setEquals(a, b),
  );
  late final Computed<List<K>> _selectedList = computed(() => selected.value.toList(), name: 'table.selectedList');

  /// Whether rows can be selected, now.
  TableSelectionMode get selectionMode => _in.selectionMode;

  /// Where Shift ranges start (reactive), committed with the selection.
  Readable<RangeAnchor<K>?> get anchor => _selection.anchorState;

  /// Whether row [key] is selected (reactive).
  bool isSelected(K key) => selected.value.contains(key);

  /// Asks for a sort through the funnel.
  ChangeOutcome requestSort(
    TableSort? next, {
    TableChangeReason reason = TableChangeReason.imperative,
    ChangeSource source = ChangeSource.programmatic,
  }) {
    _sortFunnel
      ..controlled = _in.sort
      ..onChange = _in.onSortChange;
    return _sortFunnel.request(next, reason: reason, source: source);
  }

  /// A press on the header of column [id]: ascending, then flipping
  /// descending, ascending, ... A column that is not sortable does nothing.
  ChangeOutcome pressHeader(String id, {ChangeSource source = ChangeSource.mouse}) {
    final column = _in.columns.where((c) => c.id == id).firstOrNull;
    if (column == null || column.sortBy == null) return ChangeOutcome.canceled;
    final cur = sort.peek();
    return requestSort(
      cur != null && cur.column == id ? TableSort(id, descending: !cur.descending) : TableSort(id),
      reason: TableChangeReason.headerPress,
      source: source,
    );
  }

  /// Sorts by the column whose label or id is [column] (an agent's `sort`).
  ChangeOutcome sortByLabel(String column, {bool descending = false, ChangeSource source = ChangeSource.agent}) {
    for (final c in _in.columns) {
      if (c.id != column && c.label != column) continue;
      if (c.sortBy == null) throw AgentCallError('"$column" is not sortable');
      return requestSort(
        TableSort(c.id, descending: descending),
        reason: TableChangeReason.imperative,
        source: source,
      );
    }
    throw AgentCallError('no column "$column" in [${[for (final c in _in.columns) c.label].join(', ')}]');
  }

  /// Asks for a set of selected keys through the funnel.
  ChangeOutcome requestSelection(
    Set<K> next, {
    TableChangeReason reason = TableChangeReason.imperative,
    ChangeSource source = ChangeSource.programmatic,
  }) {
    _selectionFunnel
      ..controlled = _in.selection
      ..onChange = _in.onSelectionChange;
    return _selectionFunnel.request(next, reason: reason, source: source);
  }

  bool _setSelection(List<K> next, _Why why) {
    final (reason, source) = why;
    return requestSelection(next.toSet(), reason: reason, source: source) == ChangeOutcome.committed;
  }

  /// A press, Enter or Space on the row with [key]: single mode selects it
  /// (or, with [TableInputs.deselectOnPress], clears it when it is selected);
  /// multiple mode toggles it, or extends a range with [shift].
  void pressRow(K key, {bool shift = false, ChangeSource source = ChangeSource.mouse}) {
    final mode = _in.selectionMode;
    if (mode == TableSelectionMode.none) return;
    final why = (TableChangeReason.rowPress, source);
    if (mode == TableSelectionMode.single) {
      _in.deselectOnPress ? _selection.toggle(key, why) : _selection.choose(key, why);
    } else if (shift) {
      _selection.extend(key, why);
    } else {
      _selection.toggle(key, why);
    }
  }

  /// Ctrl or ⌘ with A: every row, then none (multiple mode only).
  void selectAll({ChangeSource source = ChangeSource.keyboard}) =>
      _selection.toggleAll((TableChangeReason.listNavigation, source));

  /// Selects the row with [key] through the funnel (an agent's `select`):
  /// the selection of a single table, added to a multiple one.
  ChangeOutcome selectRow(K key, {ChangeSource source = ChangeSource.agent}) {
    final mode = _in.selectionMode;
    if (mode == TableSelectionMode.none) throw AgentCallError('rows are not selectable');
    if (!order.peek().containsKey(key)) throw AgentCallError('no row with key $key');
    return requestSelection(
      mode == TableSelectionMode.multiple ? {...selected.peek(), key} : {key},
      reason: TableChangeReason.imperative,
      source: source,
    );
  }

  /// Empties the selection through the funnel.
  ChangeOutcome clearSelection({ChangeSource source = ChangeSource.programmatic}) =>
      requestSelection(<K>{}, reason: TableChangeReason.imperative, source: source);

  /// Asks for a set of folded sections through the funnel.
  ChangeOutcome requestCollapsed(
    Set<Object> next, {
    TableChangeReason reason = TableChangeReason.imperative,
    ChangeSource source = ChangeSource.programmatic,
  }) {
    _collapsedFunnel
      ..controlled = _in.collapsed
      ..onChange = _in.onCollapsedChange;
    return _collapsedFunnel.request(next, reason: reason, source: source);
  }

  /// Whether [section] is folded (reactive).
  bool isCollapsed(Object section) => collapsed.value.contains(section);

  /// Folds or unfolds [section] ([TableChangeReason.sectionPress] from a
  /// header). Does nothing when sections do not fold.
  ChangeOutcome setCollapsed(
    Object section,
    bool folded, {
    TableChangeReason reason = TableChangeReason.sectionPress,
    ChangeSource source = ChangeSource.mouse,
  }) {
    if (!(_in.sections?.collapsible ?? false)) return ChangeOutcome.canceled;
    final cur = collapsed.peek();
    if (cur.contains(section) == folded) return ChangeOutcome.canceled;
    return requestCollapsed(folded ? {...cur, section} : ({...cur}..remove(section)), reason: reason, source: source);
  }

  /// Flips [section] between folded and unfolded.
  ChangeOutcome toggleSection(Object section, {ChangeSource source = ChangeSource.mouse}) =>
      setCollapsed(section, !collapsed.peek().contains(section), source: source);

  /// Shows every row of [section], past [TableSections.limit] (until the
  /// table is rebuilt from scratch).
  void showAll(Object section) {
    if (_showingAll.peek().contains(section)) return;
    _showingAll.value = {..._showingAll.peek(), section};
  }
}
