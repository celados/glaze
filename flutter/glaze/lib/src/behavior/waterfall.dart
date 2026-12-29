// A waterfall's behavior after vercel-labs/ui (UI SDK) packages/core/src/
// components/waterfall/waterfall-api.ts (the treegrid: rows move like a tree's,
// cells are entered with Right and left with Left, Up and Down keep the
// column; selection and expansion through their own change funnels, the
// visible rows, reveal, expand all), commit
// b4dbe88209ecf4dc555225f630268095f510ad49, Apache-2.0; see NOTICE.
// Changed: state is rill signals and one funnel per key; the focused row and
// cell are controller state the raw widget follows (UI SDK reads the DOM);
// the key reducer is a function of the key and where it came from, not of a
// DOM event; spans are Dart values; times use waterfall_time.dart.
import 'package:rill/rill.dart';

import 'agent.dart';
import 'change.dart';
import 'typeahead.dart';
import 'waterfall_time.dart';

export 'waterfall_time.dart' show TimeRange, TimeSpan, WaterfallTickData, spanRange, percentAt, spanPlacement;

/// Why the selected span changed (UI SDK `WaterfallValueChangeReason`).
enum WaterfallValueReason implements ChangeReason {
  /// A press on a row or one of its cells, or Enter or Space on it.
  itemPress('item-press'),

  /// A controller call from code or an agent.
  imperative('imperative');

  const WaterfallValueReason(this.vocabulary);
  @override
  final String vocabulary;
  @override
  bool get isDismissal => false;
}

/// Why spans expanded or collapsed (UI SDK `WaterfallExpandedChangeReason`).
enum WaterfallExpandedReason implements ChangeReason {
  /// A press on a span's indicator.
  triggerPress('trigger-press'),

  /// Right or Left on a row expanded or collapsed it.
  listNavigation('list-navigation'),

  /// A controller call from code or an agent.
  imperative('imperative');

  const WaterfallExpandedReason(this.vocabulary);
  @override
  final String vocabulary;
  @override
  bool get isDismissal => false;
}

/// One span of a waterfall: a [value] that identifies it (unique in the
/// waterfall), the [label] its row shows and typeahead matches, when it
/// [start]s and how long it lasts ([duration]) in milliseconds on one clock,
/// and the spans it started ([children]).
class WaterfallSpan implements TimeSpan {
  const WaterfallSpan({
    required this.value,
    required this.label,
    required this.start,
    required this.duration,
    this.children = const [],
  });

  final String value;
  final String label;
  @override
  final double start;
  @override
  final double duration;
  @override
  final List<WaterfallSpan> children;
}

/// A row that shows: its span, where it nests and its place among its
/// siblings (UI SDK `WaterfallDataRow`, with the treegrid numbers).
final class WaterfallRow {
  const WaterfallRow({
    required this.item,
    required this.parent,
    required this.level,
    required this.index,
    required this.setSize,
    required this.posInSet,
  });

  final WaterfallSpan item;

  /// The value of the span it is nested in, or null at the top level.
  final String? parent;

  /// Its depth, 1 at the top level.
  final int level;

  /// Its place among the rows that show, from 0.
  final int index;

  /// How many siblings it has, itself included (`aria-setsize`).
  final int setSize;

  /// Its place among its siblings, from 1 (`aria-posinset`).
  final int posInSet;

  String get value => item.value;

  /// Whether its span has children.
  bool get hasChildren => item.children.isNotEmpty;
}

/// The rows that show when only the spans in [expanded] are open, in order
/// (UI SDK `visibleWaterfallRows`).
List<WaterfallRow> visibleWaterfallRows(List<WaterfallSpan> items, Set<String> expanded) {
  final rows = <WaterfallRow>[];
  void visit(List<WaterfallSpan> list, String? parent, int level) {
    for (var i = 0; i < list.length; i++) {
      final span = list[i];
      rows.add(
        WaterfallRow(
          item: span,
          parent: parent,
          level: level,
          index: rows.length,
          setSize: list.length,
          posInSet: i + 1,
        ),
      );
      if (span.children.isNotEmpty && expanded.contains(span.value)) visit(span.children, span.value, level + 1);
    }
  }

  visit(items, null, 1);
  return rows;
}

/// A moment drawn across the rows (a mark), placed on the axis.
final class WaterfallMarkData {
  const WaterfallMarkData(this.time, this.label, this.position, this.outside);

  final double time;
  final String label;

  /// Where it sits between the range's start and end, 0 to 100.
  final double position;

  /// Its time is outside the range, so it does not show.
  final bool outside;
}

/// The cell that holds the keyboard focus: a row's value and a column, 0 for
/// the row itself, 1 for its name (row header), then the extra columns, the
/// last the bar.
typedef WaterfallFocus = (String row, int column);

/// A key the reducer ([WaterfallController.handleKey]) understands.
enum WaterfallKey { arrowUp, arrowDown, arrowLeft, arrowRight, home, end, pageUp, pageDown, enter, space }

bool _sameItems(List<WaterfallSpan> a, List<WaterfallSpan> b) {
  if (identical(a, b)) return true;
  if (a.length != b.length) return false;
  for (var i = 0; i < a.length; i++) {
    if (!identical(a[i], b[i])) return false;
  }
  return true;
}

/// What a waterfall is configured with; a raw widget owns it as a rill
/// `WidgetInput`.
final class WaterfallInputs {
  const WaterfallInputs({
    required this.items,
    this.value,
    this.onValueChange,
    this.expanded,
    this.onExpandedChange,
    this.range,
    this.format,
    this.barLabel,
    this.maxTicks = 5,
    this.columns = 0,
  });

  final List<WaterfallSpan> items;

  /// The controlled selected span (read, never written); null: the controller
  /// owns it.
  final Readable<String?>? value;
  final GlazeChangeCallback<String?, WaterfallValueReason>? onValueChange;

  /// The controlled expanded spans (read, never written); null: the controller
  /// owns them.
  final Readable<Set<String>>? expanded;
  final GlazeChangeCallback<Set<String>, WaterfallExpandedReason>? onExpandedChange;

  /// The stretch of time the axis shows; null or a null value: from the
  /// earliest start to the latest end.
  final Readable<TimeRange?>? range;

  /// How times read on the axis and to screen readers; null: the default
  /// (`340 ms`, `1.25 sec`). Pass a stable function (a tear-off), or equal
  /// inputs stop being equal.
  final String Function(double ms)? format;

  /// What screen readers hear for a span's bar; null: "Starts at 120 ms,
  /// lasts 340 ms". Pass a stable function.
  final String Function(WaterfallSpan span, double start, double duration)? barLabel;

  /// The most ticks the axis shows.
  final int maxTicks;

  /// How many columns there are between the name and the bar.
  final int columns;

  @override
  bool operator ==(Object other) =>
      other is WaterfallInputs &&
      _sameItems(other.items, items) &&
      identical(other.value, value) &&
      other.onValueChange == onValueChange &&
      identical(other.expanded, expanded) &&
      other.onExpandedChange == onExpandedChange &&
      identical(other.range, range) &&
      other.format == format &&
      other.barLabel == barLabel &&
      other.maxTicks == maxTicks &&
      other.columns == columns;

  @override
  int get hashCode => Object.hash(Object.hashAll(items), value, expanded, range, format, maxTicks, columns);
}

bool _setEquals<T>(Set<T> a, Set<T> b) => a.length == b.length && a.containsAll(b);

final class _Node {
  _Node(this.span, this.parent, this.level, this.posInSet, this.setSize, this.ancestors);
  final WaterfallSpan span;
  final String? parent;
  final int level;
  final int posInSet;
  final int setSize;

  /// Root first.
  final List<String> ancestors;
}

/// The spans by value, in order, and the range they cover; rebuilt when the
/// items change.
final class _Tree {
  _Tree(List<WaterfallSpan> items) : range = spanRange(items) {
    void visit(List<WaterfallSpan> list, String? parent, int level, List<String> ancestors) {
      for (var i = 0; i < list.length; i++) {
        final span = list[i];
        nodes[span.value] = _Node(span, parent, level, i + 1, list.length, ancestors);
        if (span.children.isNotEmpty) visit(span.children, span.value, level + 1, [...ancestors, span.value]);
      }
    }

    visit(items, null, 1, const []);
  }

  final nodes = <String, _Node>{};
  final TimeRange range;
}

/// A waterfall's behavior (UI SDK Waterfall): the selected span and the
/// expanded spans, each through its own change funnel, the visible rows, the
/// focused row or cell, the keyboard reducer of a treegrid, the time axis and
/// where each span sits on it. Pure Dart.
final class WaterfallController {
  WaterfallController({required this._inputs, String? initialValue, Set<String> initialExpanded = const {}})
    : _ownValue = signal<String?>(initialValue, name: 'waterfall.ownValue'),
      _ownExpanded = signal<Set<String>>({...initialExpanded}, name: 'waterfall.ownExpanded') {
    _tree;
    expanded;
    value;
    rows;
    order;
    range;
    ticks;
    tabStop;
  }

  final Readable<WaterfallInputs> _inputs;

  /// What an agent may do with a waterfall (behavior-layer.md §9): `select` a
  /// span by its value, `expand` or `collapse` one, `expandAll`,
  /// `collapseAll`.
  static final agentActions = <AgentAction<WaterfallController>>[
    AgentAction(
      id: 'select',
      label: 'Select',
      arguments: [AgentArgument('span', description: "The span's value.")],
      invoke: (c, call) => c.selectSpan(call.arg<String>('span'), source: call.source),
    ),
    AgentAction(
      id: 'expand',
      label: 'Expand',
      arguments: [AgentArgument('span', description: 'The value of a span with children.')],
      enabled: (c) => c._tree.peek().nodes.values.any((n) => n.span.children.isNotEmpty),
      invoke: (c, call) => c.openSpan(call.arg<String>('span'), true, source: call.source),
    ),
    AgentAction(
      id: 'collapse',
      label: 'Collapse',
      arguments: [AgentArgument('span', description: 'The value of an expanded span.')],
      enabled: (c) => c.expanded.peek().isNotEmpty,
      invoke: (c, call) => c.openSpan(call.arg<String>('span'), false, source: call.source),
    ),
    AgentAction(
      id: 'expandAll',
      label: 'Expand all',
      enabled: (c) => c._tree.peek().nodes.values.any((n) => n.span.children.isNotEmpty),
      invoke: (c, call) => c.expandAll(source: call.source),
    ),
    AgentAction(
      id: 'collapseAll',
      label: 'Collapse all',
      enabled: (c) => c.expanded.peek().isNotEmpty,
      invoke: (c, call) => c.collapseAll(source: call.source),
    ),
  ];

  WaterfallInputs get _in => _inputs.peek();

  final Signal<String?> _ownValue;
  final Signal<Set<String>> _ownExpanded;
  final Signal<WaterfallFocus?> _focus = signal<WaterfallFocus?>(null, name: 'waterfall.focus');
  late final ChangeFunnel<String?, WaterfallValueReason> _valueFunnel = ChangeFunnel(_ownValue);
  late final ChangeFunnel<Set<String>, WaterfallExpandedReason> _expandedFunnel = ChangeFunnel(
    _ownExpanded,
    equals: _setEquals,
  );
  final Typeahead _typeahead = Typeahead();

  /// The spans by value; rebuilt only when the items change.
  late final Computed<_Tree> _tree = computed(() => _Tree(_inputs.value.items), name: 'waterfall.tree');

  /// The selected span's value, or null (reactive).
  late final Computed<String?> value = computed(
    () => (_inputs.value.value ?? _ownValue).value,
    name: 'waterfall.value',
  );

  /// The expanded spans (reactive).
  late final Computed<Set<String>> expanded = computed(
    () => (_inputs.value.expanded ?? _ownExpanded).value,
    name: 'waterfall.expanded',
    equals: _setEquals,
  );

  /// The rows that show, in order (reactive).
  late final Computed<List<WaterfallRow>> rows = computed(
    () => visibleWaterfallRows(_inputs.value.items, expanded.value),
    name: 'waterfall.rows',
  );

  /// A visible row's index by span value (reactive).
  late final Computed<Map<String, int>> order = computed(() {
    final list = rows.value;
    return {for (var i = 0; i < list.length; i++) list[i].value: i};
  }, name: 'waterfall.order');

  /// The stretch of time the axis shows (reactive): the `range` input, or the
  /// earliest start to the latest end.
  late final Computed<TimeRange> range = computed(
    () => _inputs.value.range?.value ?? _tree.value.range,
    name: 'waterfall.range',
  );

  /// The ticks of the axis: round times inside [range], at most `maxTicks`
  /// (reactive).
  late final Computed<List<WaterfallTickData>> ticks = computed(() {
    final inputs = _inputs.value;
    return waterfallTicks(range.value, inputs.maxTicks, format: inputs.format);
  }, name: 'waterfall.ticks');

  /// The row or cell that last held focus (reactive), or null before any did.
  /// Keyboard moves write it and a raw widget moves focus to follow; a focus
  /// that landed by a press or Tab is noted with [noteFocus].
  Readable<WaterfallFocus?> get focus => _focus;

  /// The one cell in the Tab order (reactive): where focus was last, else the
  /// selected row, else the first. A cell a collapse hides gives it up.
  late final Computed<WaterfallFocus?> tabStop = computed(() {
    final index = order.value;
    final f = _focus.value;
    if (f != null && index.containsKey(f.$1)) return f;
    final selected = value.value;
    if (selected != null && index.containsKey(selected)) return (selected, 0);
    final list = rows.value;
    return list.isEmpty ? null : (list.first.value, 0);
  }, name: 'waterfall.tabStop');

  /// Whether the cell at [at] holds the Tab stop (reactive). Changes only for
  /// the two cells the stop leaves and lands on. Creates a readable: call it
  /// once per cell widget (again when its place changes), not per frame.
  Readable<bool> tabStopAt(WaterfallFocus at) => computed(() => tabStop.value == at, name: 'waterfall.item.tabStop');

  /// How many cells a row has: its name, the extra columns and the bar.
  int get cellCount => _in.columns + 2;

  /// The span with [value], or null.
  WaterfallSpan? span(String value) => _tree.peek().nodes[value]?.span;

  /// Whether the span with [value] has children.
  bool isBranch(String value) => span(value)?.children.isNotEmpty ?? false;

  /// Whether [value] is selected (reactive).
  bool isSelected(String value) => this.value.value == value;

  /// Whether [value] is expanded (reactive).
  bool isExpanded(String value) => expanded.value.contains(value);

  /// Where [span] starts and how much of the axis it covers, in percent
  /// (reactive: reads [range]).
  ({double start, double size}) placement(WaterfallSpan span) => spanPlacement(span, range.value);

  /// Whether [span] lies wholly outside the range (reactive).
  bool outside(WaterfallSpan span) {
    final (start, end) = range.value;
    return span.start + (span.duration > 0 ? span.duration : 0) < start || span.start > end;
  }

  /// [time] as the waterfall's format and the range's scale show it.
  String formatMs(double time, {double? scale}) {
    final r = range.value;
    return formatTime(
      time,
      format: _inputs.value.format,
      scale: scale ?? (r.$1.abs() > r.$2.abs() ? r.$1.abs() : r.$2.abs()),
    );
  }

  /// A moment placed on the axis (reactive).
  WaterfallMarkData markState(double time) {
    final r = range.value;
    return WaterfallMarkData(time, formatMs(time), percentAt(time, r), time < r.$1 || time > r.$2);
  }

  /// What screen readers hear for [span]'s bar.
  String barLabelOf(WaterfallSpan span) {
    final custom = _inputs.peek().barLabel;
    if (custom != null) return custom(span, span.start, span.duration);
    final format = _inputs.peek().format;
    return 'Starts at ${formatTime(span.start, format: format)}, lasts ${formatTime(span.duration, format: format)}';
  }

  // ---------------------------------------------------------------- changes

  /// Asks for the selected span through the funnel (null: nothing).
  ChangeOutcome requestValue(
    String? next, {
    WaterfallValueReason reason = WaterfallValueReason.imperative,
    ChangeSource source = ChangeSource.programmatic,
  }) {
    _valueFunnel
      ..controlled = _in.value
      ..onChange = _in.onValueChange;
    return _valueFunnel.request(next, reason: reason, source: source);
  }

  /// Asks for exactly these expanded spans through the funnel. When a commit
  /// hides the focused row, focus goes to the outermost collapsed span
  /// holding it, as UI SDK does.
  ChangeOutcome requestExpanded(
    Set<String> next, {
    WaterfallExpandedReason reason = WaterfallExpandedReason.imperative,
    ChangeSource source = ChangeSource.programmatic,
  }) {
    _expandedFunnel
      ..controlled = _in.expanded
      ..onChange = _in.onExpandedChange;
    late ChangeOutcome outcome;
    batch(() {
      outcome = _expandedFunnel.request({...next}, reason: reason, source: source);
      if (outcome == ChangeOutcome.committed || outcome == ChangeOutcome.overridden) _keepFocusShown();
    });
    return outcome;
  }

  // The focused row a collapse hid goes to the outermost collapsed ancestor.
  void _keepFocusShown() {
    final f = _focus.peek();
    if (f == null) return;
    final open = expanded.peek();
    final ancestors = _tree.peek().nodes[f.$1]?.ancestors ?? const <String>[];
    if (ancestors.every(open.contains)) return;
    _focus.value = (ancestors.firstWhere((a) => !open.contains(a)), 0);
  }

  /// Expands or collapses the span with [value]. A span without children, or
  /// one that already is, changes nothing ([ChangeOutcome.unchanged]).
  ChangeOutcome setOpen(
    String value,
    bool open, {
    WaterfallExpandedReason reason = WaterfallExpandedReason.imperative,
    ChangeSource source = ChangeSource.programmatic,
  }) {
    final current = expanded.peek();
    if (!isBranch(value) || current.contains(value) == open) return ChangeOutcome.unchanged;
    return requestExpanded(open ? {...current, value} : ({...current}..remove(value)), reason: reason, source: source);
  }

  /// Expands a collapsed span, or collapses an expanded one.
  ChangeOutcome toggle(
    String value, {
    WaterfallExpandedReason reason = WaterfallExpandedReason.imperative,
    ChangeSource source = ChangeSource.programmatic,
  }) => setOpen(value, !expanded.peek().contains(value), reason: reason, source: source);

  /// Expands every span with children.
  ChangeOutcome expandAll({ChangeSource source = ChangeSource.programmatic}) => requestExpanded({
    for (final n in _tree.peek().nodes.values)
      if (n.span.children.isNotEmpty) n.span.value,
  }, source: source);

  /// Collapses every span.
  ChangeOutcome collapseAll({ChangeSource source = ChangeSource.programmatic}) =>
      requestExpanded(<String>{}, source: source);

  /// Opens a span's ancestors and moves focus to its row. Nothing happens for
  /// an unknown value or when the expansion is refused.
  void reveal(String value) {
    final node = _tree.peek().nodes[value];
    if (node == null) return;
    final open = expanded.peek();
    final hidden = [
      for (final a in node.ancestors)
        if (!open.contains(a)) a,
    ];
    if (hidden.isNotEmpty) {
      final outcome = requestExpanded({...open, ...hidden});
      if (outcome != ChangeOutcome.committed && outcome != ChangeOutcome.overridden) return;
    }
    moveFocus(value, 0);
  }

  /// Selects the span with [value] through the funnel (an agent's `select`).
  ChangeOutcome selectSpan(String value, {ChangeSource source = ChangeSource.agent}) {
    if (span(value) == null) throw AgentCallError('no span with value "$value"');
    return requestValue(value, source: source);
  }

  /// Expands or collapses the span with [value] (an agent's `expand` and
  /// `collapse`).
  ChangeOutcome openSpan(String value, bool open, {ChangeSource source = ChangeSource.agent}) {
    if (span(value) == null) throw AgentCallError('no span with value "$value"');
    if (!isBranch(value)) throw AgentCallError('"$value" has no children');
    return setOpen(value, open, source: source);
  }

  /// A press on the row with [value] or one of its cells: selects it.
  ChangeOutcome pressRow(String value, {ChangeSource source = ChangeSource.mouse}) {
    if (span(value) == null) return ChangeOutcome.unchanged;
    return requestValue(value, reason: WaterfallValueReason.itemPress, source: source);
  }

  /// A press on a span's indicator: focus goes to the row and the span
  /// toggles; the row's press does not select it.
  ChangeOutcome pressIndicator(String value, {ChangeSource source = ChangeSource.mouse}) {
    moveFocus(value, 0);
    return toggle(value, reason: WaterfallExpandedReason.triggerPress, source: source);
  }

  // ------------------------------------------------------------------ focus

  /// Focus landed on [row]'s [column] by a press or Tab (the platform's).
  void noteFocus(String row, int column) {
    final f = _focus.peek();
    if (f != null && f.$1 == row && f.$2 == column) return;
    _focus.value = (row, column);
  }

  /// Moves focus to [row]'s [column] (0: the row); a raw widget follows.
  void moveFocus(String row, int column) {
    if (!_tree.peek().nodes.containsKey(row)) return;
    noteFocus(row, column.clamp(0, cellCount));
  }

  /// The keyboard reducer of a treegrid (UI SDK, Keyboard): [key] pressed on
  /// [row]'s [column] (0: the row). Returns whether it was handled (the key is
  /// consumed).
  ///
  /// Up and Down move a row and keep the column; Page Up and Down move
  /// [pageSize] rows; Home and End go to the first and last row, in a cell to
  /// the row's first and last cell, with [control] to the column's. Right (Left
  /// in [rtl]) on a collapsed row expands it, else moves into the next cell;
  /// Left in a cell moves back, then to the row, then collapses it, then to
  /// its parent. Enter and Space select the row; Space continues a typeahead
  /// query instead while one is going.
  bool handleKey(
    WaterfallKey key, {
    required String row,
    int column = 0,
    bool control = false,
    int pageSize = 10,
    bool rtl = false,
    ChangeSource source = ChangeSource.keyboard,
  }) {
    final list = rows.peek();
    final at = order.peek()[row];
    if (at == null) return false;
    final last = list.length - 1;
    void toRow(int to) => moveFocus(list[to.clamp(0, last)].value, column);
    final cells = cellCount;
    final forward = rtl ? WaterfallKey.arrowLeft : WaterfallKey.arrowRight;
    switch (key) {
      case WaterfallKey.arrowDown when !control:
        toRow(at + 1);
      case WaterfallKey.arrowUp when !control:
        toRow(at - 1);
      case WaterfallKey.pageDown:
        toRow(at + pageSize);
      case WaterfallKey.pageUp:
        toRow(at - pageSize);
      case WaterfallKey.home:
        if (column > 0 && !control) {
          moveFocus(row, 1);
        } else {
          toRow(0);
        }
      case WaterfallKey.end:
        if (column > 0 && !control) {
          moveFocus(row, cells);
        } else {
          toRow(last);
        }
      case WaterfallKey.arrowLeft || WaterfallKey.arrowRight when !control:
        if (key == forward) {
          if (column == 0 && isBranch(row) && !expanded.peek().contains(row)) {
            setOpen(row, true, reason: WaterfallExpandedReason.listNavigation, source: source);
          } else if (column < cells) {
            moveFocus(row, column + 1);
          }
        } else if (column > 1) {
          moveFocus(row, column - 1);
        } else if (column == 1) {
          moveFocus(row, 0);
        } else if (expanded.peek().contains(row)) {
          setOpen(row, false, reason: WaterfallExpandedReason.listNavigation, source: source);
        } else {
          final parent = list[at].parent;
          if (parent == null) return false;
          moveFocus(parent, 0);
        }
      case WaterfallKey.space when _typeahead.active:
        return typeahead(' ', row: row);
      case WaterfallKey.enter || WaterfallKey.space when !control:
        requestValue(row, reason: WaterfallValueReason.itemPress, source: source);
      default:
        return false;
    }
    return true;
  }

  /// Typing [char] on [row]: focus goes to the next row whose label starts
  /// with what has been typed. Returns whether a row matched.
  bool typeahead(String char, {required String row}) {
    final list = rows.peek();
    final at = order.peek()[row] ?? -1;
    final found = _typeahead.search(char, [for (final r in list) r.item.label], at);
    if (found == -1) return false;
    moveFocus(list[found].value, 0);
    return true;
  }

  /// Stops the typeahead timer.
  void dispose() => _typeahead.dispose();
}
