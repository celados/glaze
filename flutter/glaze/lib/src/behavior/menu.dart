import 'dart:async';

import 'package:rill/rill.dart';

import 'agent.dart';
import 'change.dart';
import 'open.dart';
import 'roving_order.dart';
import 'typeahead.dart';

/// Why a menu or a submenu opened or closed (UI SDK
/// `MenuOpenChangeReason`, the part Glaze implements).
enum MenuOpenReason implements ChangeReason {
  /// A press, Enter, Space or an arrow on the trigger (a submenu's trigger
  /// row too: a press, Enter, Space or the arrow toward it).
  triggerPress('trigger-press', false),

  /// The pointer rested on a submenu's trigger row.
  triggerHover('trigger-hover', false),

  /// An item was chosen, which closes the menu it is in and its parents.
  itemPress('item-press', false),

  /// A press outside the menu.
  outsidePress('outside-press', true),

  /// Escape, or a submenu's close key (ArrowLeft in left-to-right text).
  escapeKey('escape-key', true),

  /// Tab moved focus out.
  focusOut('focus-out', true),

  /// Another submenu of the same menu took over.
  submenuSwitch('submenu-switch', false),

  /// The parent menu closed.
  parentClose('parent-close', false),

  /// The system back gesture or button.
  back('back', true),

  /// A controller call from code or an agent.
  imperative('imperative', false);

  const MenuOpenReason(this.vocabulary, this.isDismissal);
  @override
  final String vocabulary;
  @override
  final bool isDismissal;
}

/// Why a checkbox item toggled or a radio group changed (UI SDK
/// `MenuCheckedChangeReason`, `MenuValueChangeReason`).
enum MenuItemChangeReason implements ChangeReason {
  /// The item was chosen: a press, Enter or Space.
  itemPress('item-press'),

  /// A controller call from code or an agent.
  imperative('imperative');

  const MenuItemChangeReason(this.vocabulary);
  @override
  final String vocabulary;
  @override
  bool get isDismissal => false;
}

/// One focusable row of a menu. Separators and group labels are not rows:
/// they are layout, the styled layer's.
sealed class MenuNode {
  const MenuNode({required this.label, this.disabled, required this.closeOnSelect, this.data});

  /// The text typeahead matches.
  final String label;

  /// Focusable but inert: it cannot run, toggle or open (UI SDK).
  final Readable<bool>? disabled;

  /// Whether choosing the row closes the menu and its parents.
  final bool closeOnSelect;

  /// The styled layer's own data for this row (icon, shortcut).
  final Object? data;

  bool get isDisabled => disabled?.peek() ?? false;
}

/// A plain action (UI SDK `MenuItem`): runs [onSelect], closes by default.
final class MenuActionNode extends MenuNode {
  const MenuActionNode({required super.label, super.disabled, super.closeOnSelect = true, super.data, this.onSelect});
  final void Function()? onSelect;
}

/// A checkbox item (UI SDK `MenuCheckboxItem`): toggles [checked] through
/// [onCheckedChange]; stays open by default.
final class MenuCheckboxNode extends MenuNode {
  const MenuCheckboxNode({
    required super.label,
    required this.checked,
    this.onCheckedChange,
    super.disabled,
    super.closeOnSelect = false,
    super.data,
  });
  final Readable<bool> checked;
  final GlazeChangeCallback<bool, MenuItemChangeReason>? onCheckedChange;
}

/// A radio group's state (UI SDK `MenuRadioGroup`): the chosen value and the
/// callback asked before it changes. Its items share one instance.
final class MenuRadioGroupState<T> {
  const MenuRadioGroupState({required this.value, this.onValueChange});
  final Readable<T> value;
  final GlazeChangeCallback<T, MenuItemChangeReason>? onValueChange;

  ChangeOutcome request(T next, {required MenuItemChangeReason reason, required ChangeSource source}) =>
      ChangeFunnel<T, MenuItemChangeReason>.controlled(
        value,
        onChange: onValueChange,
      ).request(next, reason: reason, source: source);
}

/// A radio item (UI SDK `MenuRadioItem`): chooses [value] in [group]; stays
/// open by default.
final class MenuRadioNode<T> extends MenuNode {
  const MenuRadioNode({
    required super.label,
    required this.group,
    required this.value,
    super.disabled,
    super.closeOnSelect = false,
    super.data,
  });
  final MenuRadioGroupState<T> group;
  final T value;

  /// Whether this item is the chosen one (reactive when read in a tracking
  /// scope).
  bool get checked => group.value.value == value;

  ChangeOutcome _choose(ChangeSource source) =>
      group.request(value, reason: MenuItemChangeReason.itemPress, source: source);
}

/// A submenu's trigger row (UI SDK `MenuSub` + `MenuSubTrigger`): choosing
/// it, or resting the pointer on it, opens [rows] beside it.
final class MenuSubmenuNode extends MenuNode {
  const MenuSubmenuNode({
    required super.label,
    required this.rows,
    this.open,
    this.defaultOpen = false,
    this.onOpenChange,
    super.disabled,
    super.data,
  }) : super(closeOnSelect: false);
  final List<MenuNode> rows;

  /// The submenu's open state, controlled: read, never written. Omitted, the
  /// submenu's level controller keeps its own (starting at [defaultOpen]).
  final Readable<bool>? open;

  /// The initial state when [open] is omitted; read when the submenu's
  /// controller is first made.
  final bool defaultOpen;
  final GlazeChangeCallback<bool, MenuOpenReason>? onOpenChange;
}

/// What a menu is configured with; a raw widget owns it as a rill
/// `WidgetInput`.
final class MenuInputs {
  const MenuInputs({
    this.rows = const [],
    this.open,
    this.defaultOpen = false,
    this.onOpenChange,
    this.loop = true,
    this.delay = const Duration(milliseconds: 100),
    this.disabled,
  });

  final List<MenuNode> rows;

  /// Controlled open state: read, never written.
  final Readable<bool>? open;

  /// The initial state when [open] is omitted (uncontrolled).
  final bool defaultOpen;
  final GlazeChangeCallback<bool, MenuOpenReason>? onOpenChange;

  /// Arrows wrap at the ends.
  final bool loop;

  /// How long the pointer rests on a submenu's trigger row before it opens
  /// (and on another row before an open submenu closes).
  final Duration delay;

  /// The trigger cannot open the menu.
  final Readable<bool>? disabled;

  @override
  bool operator ==(Object other) =>
      other is MenuInputs &&
      _sameRows(other.rows, rows) &&
      identical(other.open, open) &&
      other.onOpenChange == onOpenChange &&
      other.loop == loop &&
      other.delay == delay &&
      identical(other.disabled, disabled);

  @override
  int get hashCode => Object.hash(rows.length, open, loop, delay, disabled);
}

bool _sameRows(List<MenuNode> a, List<MenuNode> b) {
  if (identical(a, b)) return true;
  if (a.length != b.length) return false;
  for (var i = 0; i < a.length; i++) {
    if (!identical(a[i], b[i])) return false;
  }
  return true;
}

/// One level of a menu (the menu, or a submenu), its behavior (UI SDK Menu;
/// named apart from Flutter's `MenuController`): the open state through the change
/// funnel, the highlighted row (arrows, Home, End, typeahead, hover), choosing
/// a row (actions, checkbox and radio items through their funnels) and
/// submenus, each a child controller opened by a press, the arrow toward it
/// or the pointer resting on its row.
///
/// Disabled rows stay reachable by the arrows and the pointer (UI SDK: so
/// people can discover them) but never run, toggle or open.
final class MenuLevelController {
  MenuLevelController({required this._inputs}) : parent = null, _index = -1 {
    _init();
  }

  MenuLevelController._child(this.parent, this._index, this._inputs) {
    _init();
  }

  final Readable<MenuInputs> _inputs;

  /// What an agent may do with a menu (behavior-layer.md §9). `choose`
  /// takes a row's label, or a path through submenus (`Share/Email`), and
  /// chooses it as a press would (opening the submenus on the way).
  static final agentActions = <AgentAction<MenuLevelController>>[
    AgentAction(
      id: 'open',
      label: 'Open',
      enabled: (c) => !c.open.peek(),
      invoke: (c, call) => c.requestOpen(true, reason: MenuOpenReason.triggerPress, source: call.source),
    ),
    AgentAction(
      id: 'close',
      label: 'Close',
      enabled: (c) => c.open.peek(),
      invoke: (c, call) => c.requestOpen(false, source: call.source),
    ),
    AgentAction(
      id: 'choose',
      label: 'Choose',
      arguments: const [
        AgentArgument('label', description: "A row's label, or a path through submenus: 'Share/Email'."),
      ],
      enabled: (c) => c.open.peek(),
      invoke: (c, call) => c._choosePath(call.arg<String>('label').split('/'), call.source),
    ),
  ];

  /// The row labels of this level (the eval plane's view).
  List<String> get labels => [for (final r in rowsNow) r.label];

  bool _choosePath(List<String> path, ChangeSource source) {
    final i = rowsNow.indexWhere((r) => r.label == path.first);
    if (i < 0) throw AgentCallError('no row "${path.first}" in [${labels.join(', ')}]');
    if (rowsNow[i].isDisabled) throw AgentCallError('"${path.first}" is disabled');
    if (path.length == 1) {
      activate(i, source: source);
      return true;
    }
    openRow(i, reason: MenuOpenReason.triggerPress, source: source);
    return submenu(i)._choosePath(path.sublist(1), source);
  }

  /// The menu this submenu opens from; null for the root.
  final MenuLevelController? parent;
  final int _index;
  late final OpenState<MenuOpenReason> _state;
  final _typeahead = Typeahead();
  final _children = <int, MenuLevelController>{};
  Timer? _timer;

  void _init() {
    _state = OpenState<MenuOpenReason>(
      signal: computed(() => _inputs.value.open, name: 'menu.openSignal'),
      onChange: () => _inputs.peek().onOpenChange,
      initial: _inputs.peek().defaultOpen,
      name: parent == null ? 'menu.open' : 'menu.sub.open',
    );
  }

  /// The highlighted row, -1 for none (the menu itself has focus).
  final Signal<int> highlighted = signal(-1, name: 'menu.highlighted');

  /// Whether the menu is open (reactive).
  Readable<bool> get open => _state.open;

  /// The open signal in use (the caller's or the controller's own).
  Readable<bool> get openSignal => _state.current;

  /// The rows now (reactive when read in a tracking scope).
  List<MenuNode> get rows => _inputs.value.rows;

  /// The index of the row whose submenu is open, or -1 (reactive).
  late final Computed<int> openSubmenu = computed(() {
    final rows = _inputs.value.rows;
    for (var i = 0; i < rows.length; i++) {
      if (rows[i] is MenuSubmenuNode && submenu(i).open.value) return i;
    }
    return -1;
  }, name: 'menu.openSubmenu');

  /// A submenu's row index in [parent]; -1 for the root.
  int get parentIndex => _index;

  /// The topmost menu.
  MenuLevelController get root => parent?.root ?? this;

  /// The submenu controller of row [index] (a [MenuSubmenuNode]), made on
  /// first use.
  MenuLevelController submenu(int index) => _children.putIfAbsent(index, () {
    final child = MenuLevelController._child(
      this,
      index,
      computed(() {
        final i = _inputs.value;
        final rows = i.rows;
        final node = index < rows.length ? rows[index] : null;
        return node is MenuSubmenuNode
            ? MenuInputs(
                rows: node.rows,
                open: node.open,
                defaultOpen: node.defaultOpen,
                onOpenChange: node.onOpenChange,
                loop: i.loop,
                delay: i.delay,
              )
            : const MenuInputs();
      }, name: 'menu.sub.inputs'),
    );
    return child;
  });

  /// The rows now (not reactive).
  List<MenuNode> get rowsNow => _inputs.peek().rows;

  List<MenuNode> get _rows => _inputs.peek().rows;
  RovingOrder get _order => RovingOrder(count: _rows.length, isEnabled: (_) => true);

  // ---- open ----------------------------------------------------------------

  /// Asks to open or close. Closing also closes an open submenu (reason
  /// [MenuOpenReason.parentClose]) and clears the highlight.
  ChangeOutcome requestOpen(
    bool next, {
    MenuOpenReason reason = MenuOpenReason.imperative,
    ChangeSource source = ChangeSource.programmatic,
  }) {
    if (next && parent == null && (_inputs.peek().disabled?.peek() ?? false)) return ChangeOutcome.canceled;
    final outcome = _state.request(next, reason: reason, source: source);
    if (!openSignal.peek()) _closed(source);
    return outcome;
  }

  void _closed(ChangeSource source) {
    _cancelTimer();
    _typeahead.reset();
    for (final c in _children.values) {
      if (c.openSignal.peek()) c.requestOpen(false, reason: MenuOpenReason.parentClose, source: source);
    }
    highlighted.value = -1;
  }

  /// A press on the trigger: toggles.
  ChangeOutcome toggle({ChangeSource source = ChangeSource.mouse}) =>
      requestOpen(!openSignal.peek(), reason: MenuOpenReason.triggerPress, source: source);

  /// Closes this menu and every parent ([MenuOpenReason.itemPress] after a
  /// choice, [MenuOpenReason.focusOut] for Tab).
  ChangeOutcome closeAll({required MenuOpenReason reason, required ChangeSource source}) =>
      root.requestOpen(false, reason: reason, source: source);

  // ---- highlight -----------------------------------------------------------

  /// Highlights row [index] (-1: none).
  void highlight(int index) {
    if (index >= _rows.length) return;
    highlighted.value = index;
  }

  /// The arrows: the next or previous row, wrapping when the menu loops.
  void move(int step) {
    final current = highlighted.peek();
    if (current < 0) {
      highlight(step > 0 ? _order.first : _order.last);
      return;
    }
    highlight(_order.step(current, step, loop: _inputs.peek().loop));
  }

  /// Home.
  void first() => highlight(_order.first);

  /// End.
  void last() => highlight(_order.last);

  /// Typing a character: the next row whose label starts with the query.
  void type(String key) {
    final i = _typeahead.search(key, [for (final r in _rows) r.label], highlighted.peek());
    if (i >= 0) highlight(i);
  }

  /// Whether a typeahead query is in progress (Space continues it).
  bool get typing => _typeahead.active;

  // ---- choosing --------------------------------------------------------------

  /// Chooses row [index]: runs an action, toggles a checkbox, picks a radio,
  /// or opens a submenu (highlighting its first row). Nothing for a disabled
  /// row.
  void activate(int index, {ChangeSource source = ChangeSource.mouse}) {
    final rows = _rows;
    if (index < 0 || index >= rows.length) return;
    final node = rows[index];
    if (node.isDisabled) return;
    highlight(index);
    switch (node) {
      case MenuActionNode():
        node.onSelect?.call();
      case MenuCheckboxNode():
        ChangeFunnel<bool, MenuItemChangeReason>.controlled(
          node.checked,
          onChange: node.onCheckedChange,
        ).request(!node.checked.peek(), reason: MenuItemChangeReason.itemPress, source: source);
      case MenuRadioNode():
        node._choose(source);
      case MenuSubmenuNode():
        openRow(index, reason: MenuOpenReason.triggerPress, source: source, highlightFirst: true);
        return;
    }
    if (node.closeOnSelect) closeAll(reason: MenuOpenReason.itemPress, source: source);
  }

  /// Opens the submenu of row [index], closing another open one first
  /// ([MenuOpenReason.submenuSwitch]).
  ChangeOutcome openRow(
    int index, {
    required MenuOpenReason reason,
    required ChangeSource source,
    bool highlightFirst = false,
  }) {
    final rows = _rows;
    if (index < 0 || index >= rows.length || rows[index] is! MenuSubmenuNode || rows[index].isDisabled) {
      return ChangeOutcome.canceled;
    }
    _cancelTimer();
    _switchFrom(index, source);
    final child = submenu(index);
    final outcome = child.requestOpen(true, reason: reason, source: source);
    if (highlightFirst && child.openSignal.peek()) child.first();
    return outcome;
  }

  void _switchFrom(int keep, ChangeSource source) {
    for (final e in _children.entries) {
      if (e.key != keep && e.value.openSignal.peek()) {
        e.value.requestOpen(false, reason: MenuOpenReason.submenuSwitch, source: source);
      }
    }
  }

  /// A submenu's close key (Escape, or ArrowLeft in left-to-right text):
  /// closes this submenu and highlights its row in the parent.
  ChangeOutcome closeSubmenu({ChangeSource source = ChangeSource.keyboard}) {
    final p = parent;
    if (p == null) return ChangeOutcome.canceled;
    final outcome = requestOpen(false, reason: MenuOpenReason.escapeKey, source: source);
    if (!openSignal.peek()) p.highlight(_index);
    return outcome;
  }

  // ---- pointer -----------------------------------------------------------------

  /// The pointer moved onto row [index]: it is highlighted; resting on a
  /// submenu's row opens it after the delay, resting on another row closes
  /// an open submenu after the delay.
  void hover(int index, {ChangeSource source = ChangeSource.mouse}) {
    final rows = _rows;
    if (index < 0 || index >= rows.length) return;
    highlight(index);
    _cancelTimer();
    final node = rows[index];
    final open = openSubmenu.peek();
    if (node is MenuSubmenuNode && !node.isDisabled) {
      if (open == index) return;
      _after(() => openRow(index, reason: MenuOpenReason.triggerHover, source: source));
    } else if (open >= 0) {
      _after(() => _switchFrom(-1, source));
    }
  }

  /// The pointer reached this submenu: a pending switch away from it in the
  /// parent is dropped and its row stays highlighted there.
  void pointerEntered() {
    final p = parent;
    if (p == null) return;
    p._cancelTimer();
    p.highlight(_index);
    p.pointerEntered();
  }

  void _after(void Function() run) {
    final delay = _inputs.peek().delay;
    if (delay == Duration.zero) {
      run();
      return;
    }
    _timer = Timer(delay, () {
      _timer = null;
      run();
    });
  }

  void _cancelTimer() {
    _timer?.cancel();
    _timer = null;
  }

  void dispose() {
    _cancelTimer();
    _typeahead.dispose();
    for (final c in _children.values) {
      c.dispose();
    }
  }
}
