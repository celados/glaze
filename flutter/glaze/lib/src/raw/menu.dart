import 'package:flutter/gestures.dart';
import 'package:flutter/semantics.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../behavior/agent.dart';
import '../behavior/change.dart';
import '../behavior/menu.dart';
import '../foundation/interaction.dart';
import '../foundation/placement.dart';
import 'keep_in_view.dart';
import 'popup.dart';
import 'follow.dart';
import 'agent.dart';

/// What a [RawMenu] hands its trigger builder.
final class RawMenuTrigger {
  RawMenuTrigger._(this.controller, this.focusNode);

  /// The menu's behavior.
  final MenuLevelController controller;

  /// Give it to the trigger button's `focusNode`: focus returns to it when
  /// the menu closes.
  final FocusNode focusNode;

  /// The open state (reactive).
  Readable<bool> get open => controller.open;

  /// Opens or closes through the change funnel (reason
  /// [MenuOpenReason.triggerPress]): the trigger's `onPressed`. Opened from
  /// the keyboard (Enter or Space on the trigger), the first row is
  /// highlighted; by pointer, none is.
  ChangeOutcome toggle() {
    final keyboard = GlazeModality.keyboard.peek();
    final outcome = controller.toggle(source: keyboard ? ChangeSource.keyboard : ChangeSource.mouse);
    if (keyboard && controller.openSignal.peek()) controller.first();
    return outcome;
  }
}

/// What a [RawMenu] hands its content builder: one menu level (the menu or
/// a submenu). Place a [RawMenuItem] for every row of [controller].
final class RawMenuList {
  RawMenuList._(this.controller, this._layer);

  /// This level's behavior: `rows`, `highlighted`, `openSubmenu`.
  final MenuLevelController controller;
  final _MenuLayerState _layer;

  /// Whether this is a submenu.
  bool get nested => controller.parent != null;

  /// A submenu's row in its parent; null for the menu.
  MenuSubmenuNode? get submenu {
    final p = controller.parent;
    if (p == null) return null;
    final rows = p.rowsNow;
    final i = controller.parentIndex;
    final node = i < rows.length ? rows[i] : null;
    return node is MenuSubmenuNode ? node : null;
  }
}

/// A menu without a look (UI SDK Menu): a [MenuLevelController] connected to a
/// trigger, an anchored popup per level and the rows.
///
/// It owns the trigger's focus node, the portal and the controller. The
/// trigger asks to open; ArrowDown / ArrowUp on it open on the first / last
/// row. In a level, the arrows move the highlight (wrapping with [loop],
/// disabled rows included, as UI SDK keeps them discoverable), Home and End
/// go to the ends, typing finds a row, Enter and Space choose, the arrow
/// toward a submenu opens it and the arrow back (or Escape) closes it,
/// Escape on the menu and a press outside close it, Tab closes every level.
/// The pointer resting on a row highlights it, and on a submenu's row opens
/// it after [delay]. Focus follows the highlight; it returns to the trigger
/// when the menu closes with focus inside. Every change goes through the
/// controller's funnels: [onOpenChange] and the rows' callbacks may cancel or
/// override it.
class RawMenu extends StatefulWidget {
  const RawMenu({
    super.key,
    required this.rows,
    this.open,
    this.defaultOpen = false,
    this.onOpenChange,
    this.disabled,
    this.loop = true,
    this.delay = const Duration(milliseconds: 100),
    this.side = GlazeSide.bottom,
    this.align = GlazeAlign.start,
    this.sideOffset = 6,
    this.alignOffset = 0,
    this.matchAnchorWidth = true,
    this.semanticLabel,
    this.returnFocus,
    this.onExited,
    required this.triggerBuilder,
    required this.contentBuilder,
  });

  final List<MenuNode> rows;

  /// Controlled open state: read, never written.
  final Readable<bool>? open;

  /// The initial state when [open] is omitted (uncontrolled).
  final bool defaultOpen;
  final GlazeChangeCallback<bool, MenuOpenReason>? onOpenChange;
  final Readable<bool>? disabled;
  final bool loop;
  final Duration delay;
  final GlazeSide side;
  final GlazeAlign align;
  final double sideOffset;
  final double alignOffset;
  final bool matchAnchorWidth;

  /// The menu's accessible name.
  final String? semanticLabel;

  /// Gets focus back when the menu closes with focus inside. Default: the
  /// trigger's node (a menu opened at a point has no trigger to return to).
  final FocusNode? returnFocus;

  /// The menu has closed and left.
  final VoidCallback? onExited;

  final Widget Function(BuildContext context, RawMenuTrigger trigger) triggerBuilder;

  /// One level's look (the menu's and each submenu's): a surface around a
  /// [RawMenuItem] per row.
  final Widget Function(BuildContext context, RawMenuList list) contentBuilder;

  @override
  State<RawMenu> createState() => _RawMenuState();
}

class _RawMenuState extends State<RawMenu> with ReactiveState<RawMenu> {
  final _triggerFocus = FocusNode(debugLabel: 'RawMenu trigger');
  final _group = Object();
  late final WidgetInput<MenuInputs> _inputs = input(_inputsOf(widget), name: 'rawMenu.inputs');
  late final MenuLevelController _c = MenuLevelController(inputs: _inputs.readable);
  late final RawMenuTrigger _trigger = RawMenuTrigger._(_c, _triggerFocus);

  MenuInputs _inputsOf(RawMenu w) => MenuInputs(
    rows: w.rows,
    open: w.open,
    defaultOpen: w.defaultOpen,
    onOpenChange: w.onOpenChange,
    loop: w.loop,
    delay: w.delay,
    disabled: w.disabled,
  );

  final _agent = RawAgentSlot();

  @override
  void initState() {
    super.initState();
    _agent.bind(
      () => AgentTarget.of(_c, kind: 'menu', label: widget.semanticLabel, actions: MenuLevelController.agentActions),
    );
  }

  @override
  void didUpdateWidget(RawMenu old) {
    super.didUpdateWidget(old);
    _inputs.sync(_inputsOf(widget));
  }

  @override
  void dispose() {
    _agent.dispose();
    _c.dispose();
    _triggerFocus.dispose();
    super.dispose();
  }

  KeyEventResult _triggerKey(FocusNode node, KeyEvent event) {
    if (event is! KeyDownEvent) return KeyEventResult.ignored;
    final key = event.logicalKey;
    if (key == LogicalKeyboardKey.arrowDown || key == LogicalKeyboardKey.arrowUp) {
      if (!_c.openSignal.peek()) {
        _c.requestOpen(true, reason: MenuOpenReason.triggerPress, source: ChangeSource.keyboard);
        if (_c.openSignal.peek()) key == LogicalKeyboardKey.arrowUp ? _c.last() : _c.first();
      }
      return KeyEventResult.handled;
    }
    return KeyEventResult.ignored;
  }

  void _dismiss(PopupDismissal how) => _c.requestOpen(
    false,
    reason: switch (how) {
      PopupDismissal.escapeKey => MenuOpenReason.escapeKey,
      PopupDismissal.outsidePress => MenuOpenReason.outsidePress,
    },
    source: how == PopupDismissal.escapeKey ? ChangeSource.keyboard : ChangeSource.mouse,
  );

  @override
  Widget build(BuildContext context) => Reactive(
    builder: (context) {
      _inputs.readable.value;
      return RawPopup(
        open: _c.openSignal,
        anchorFocus: widget.returnFocus ?? _triggerFocus,
        onExited: widget.onExited,
        side: widget.side,
        align: widget.align,
        sideOffset: widget.sideOffset,
        alignOffset: widget.alignOffset,
        matchAnchorWidth: widget.matchAnchorWidth,
        groupId: _group,
        onDismiss: _dismiss,
        anchor: (context, _) => Focus(
          canRequestFocus: false,
          skipTraversal: true,
          onKeyEvent: _triggerKey,
          child: widget.triggerBuilder(context, _trigger),
        ),
        content: (context, _) => _MenuLayer(
          controller: _c,
          group: _group,
          semanticLabel: widget.semanticLabel,
          contentBuilder: widget.contentBuilder,
        ),
      );
    },
  );
}

/// One level's list: focus nodes per row, focus following the highlight, the
/// keys, and the pointer reaching a submenu.
class _MenuLayer extends StatefulWidget {
  const _MenuLayer({
    required this.controller,
    required this.group,
    required this.semanticLabel,
    required this.contentBuilder,
  });
  final MenuLevelController controller;
  final Object group;
  final String? semanticLabel;
  final Widget Function(BuildContext context, RawMenuList list) contentBuilder;

  @override
  State<_MenuLayer> createState() => _MenuLayerState();
}

class _MenuLayerState extends State<_MenuLayer> with ReactiveState<_MenuLayer>, RawFollow<_MenuLayer> {
  final _self = FocusNode(debugLabel: 'RawMenu list', skipTraversal: true);
  final _focus = <FocusNode>[];
  late RawMenuList _list = RawMenuList._(widget.controller, this);

  MenuLevelController get _c => widget.controller;

  @override
  void initState() {
    super.initState();
    _bind();
  }

  @override
  void didUpdateWidget(_MenuLayer old) {
    super.didUpdateWidget(old);
    if (!identical(old.controller, widget.controller)) {
      _list = RawMenuList._(widget.controller, this);
      _bind();
    }
  }

  void _bind() => bindFollows(_c, () {
    // Focus follows the highlight; with none, the list itself holds it
    // (opened by pointer). The first apply runs after the rows mounted.
    followOn(() => _c.highlighted.value, (i, _) {
      final node = i >= 0 && i < _focus.length ? _focus[i] : _self;
      final context = node.context;
      if (context == null) return;
      if (!node.hasPrimaryFocus) node.requestFocus();
      if (node != _self && GlazeModality.keyboard.peek()) keepInView(context);
    });
  });

  FocusNode _nodeFor(int index) {
    while (_focus.length <= index) {
      _focus.add(FocusNode(debugLabel: 'RawMenu row ${_focus.length}', skipTraversal: true));
    }
    return _focus[index];
  }

  @override
  void dispose() {
    stopFollows();
    for (final n in _focus) {
      n.dispose();
    }
    _self.dispose();
    super.dispose();
  }

  KeyEventResult _onKey(FocusNode node, KeyEvent event) {
    if (event is! KeyDownEvent && event is! KeyRepeatEvent) return KeyEventResult.ignored;
    final c = _c;
    final key = event.logicalKey;
    final rtl = Directionality.of(context) == TextDirection.rtl;
    final toward = rtl ? LogicalKeyboardKey.arrowLeft : LogicalKeyboardKey.arrowRight;
    final back = rtl ? LogicalKeyboardKey.arrowRight : LogicalKeyboardKey.arrowLeft;
    final current = c.highlighted.peek();
    if (key == LogicalKeyboardKey.tab) {
      c.closeAll(reason: MenuOpenReason.focusOut, source: ChangeSource.keyboard);
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.escape) {
      if (c.parent != null) {
        c.closeSubmenu();
      } else {
        c.requestOpen(false, reason: MenuOpenReason.escapeKey, source: ChangeSource.keyboard);
      }
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.arrowDown) {
      c.move(1);
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.arrowUp) {
      c.move(-1);
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.home) {
      c.first();
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.end) {
      c.last();
      return KeyEventResult.handled;
    }
    if (key == toward && current >= 0 && c.rowsNow[current] is MenuSubmenuNode) {
      c.openRow(current, reason: MenuOpenReason.triggerPress, source: ChangeSource.keyboard, highlightFirst: true);
      return KeyEventResult.handled;
    }
    if (key == back && c.parent != null) {
      c.closeSubmenu();
      return KeyEventResult.handled;
    }
    final typing = c.typing;
    if (current >= 0 &&
        event is KeyDownEvent &&
        (key == LogicalKeyboardKey.enter ||
            key == LogicalKeyboardKey.numpadEnter ||
            (key == LogicalKeyboardKey.space && !typing))) {
      c.activate(current, source: ChangeSource.keyboard);
      return KeyEventResult.handled;
    }
    final hk = HardwareKeyboard.instance;
    if (!hk.isControlPressed && !hk.isMetaPressed && !hk.isAltPressed) {
      var ch = event.character;
      if (ch == null && key.keyLabel.length == 1) ch = key.keyLabel;
      if (ch != null && ch.length == 1 && ch.codeUnitAt(0) > 0x20) {
        c.type(ch);
        return KeyEventResult.handled;
      }
      if (key == LogicalKeyboardKey.space && typing) {
        c.type(' ');
        return KeyEventResult.handled;
      }
    }
    return KeyEventResult.ignored;
  }

  @override
  Widget build(BuildContext context) => MouseRegion(
    onEnter: (_) => _c.pointerEntered(),
    child: Focus(
      focusNode: _self,
      onKeyEvent: _onKey,
      child: Semantics(
        role: SemanticsRole.menu,
        label: widget.semanticLabel,
        explicitChildNodes: true,
        child: Builder(builder: (context) => widget.contentBuilder(context, _list)),
      ),
    ),
  );
}

/// What a [RawMenuItem] hands its builder.
final class RawMenuItemState {
  RawMenuItemState._(this.node, this.index, this.highlighted, this.checked, this.submenuOpen);

  /// The row's data.
  final MenuNode node;
  final int index;

  /// Whether the row is highlighted (reactive).
  final Readable<bool> highlighted;

  /// A checkbox or radio row's state (reactive); null for others.
  final Readable<bool>? checked;

  /// A submenu row: whether its submenu is open (reactive); null for others.
  final Readable<bool>? submenuOpen;
}

/// One row of a [RawMenuList]: focus, the press, the pointer resting on it,
/// semantics by kind (item, checkbox item, radio item; a submenu row reports
/// its expanded state) and, for a [MenuSubmenuNode], the submenu's popup
/// beside it, built with the same content builder.
class RawMenuItem extends StatefulWidget {
  const RawMenuItem({super.key, required this.list, required this.index, this.onFocusChange, required this.builder});

  final RawMenuList list;
  final int index;
  final ValueChanged<bool>? onFocusChange;
  final Widget Function(BuildContext context, GlazeInteraction state, RawMenuItemState item) builder;

  @override
  State<RawMenuItem> createState() => _RawMenuItemState();
}

class _RawMenuItemState extends State<RawMenuItem> with ReactiveState<RawMenuItem> {
  late RawMenuItemState _item = _make();

  MenuLevelController get _c => widget.list.controller;
  MenuNode get _node => _c.rowsNow[widget.index];

  RawMenuItemState _make() {
    final c = widget.list.controller;
    final i = widget.index;
    final node = c.rowsNow[i];
    return RawMenuItemState._(
      node,
      i,
      computed(() => c.highlighted.value == i, name: 'menu.row.highlighted'),
      switch (node) {
        MenuCheckboxNode() => node.checked,
        MenuRadioNode() => computed(() => node.checked, name: 'menu.row.checked'),
        _ => null,
      },
      node is MenuSubmenuNode ? computed(() => c.openSubmenu.value == i, name: 'menu.row.submenuOpen') : null,
    );
  }

  @override
  void didUpdateWidget(RawMenuItem old) {
    super.didUpdateWidget(old);
    if (!identical(old.list.controller, widget.list.controller) ||
        old.index != widget.index ||
        !identical(_item.node, _c.rowsNow[widget.index])) {
      _item = _make();
    }
  }

  ChangeSource _kind(PointerEvent e) => switch (e.kind) {
    PointerDeviceKind.touch => ChangeSource.touch,
    PointerDeviceKind.stylus || PointerDeviceKind.invertedStylus => ChangeSource.stylus,
    _ => ChangeSource.mouse,
  };

  @override
  Widget build(BuildContext context) {
    final node = _node;
    final focus = widget.list._layer._nodeFor(widget.index);
    final role = switch (node) {
      MenuCheckboxNode() => SemanticsRole.menuItemCheckbox,
      MenuRadioNode() => SemanticsRole.menuItemRadio,
      _ => SemanticsRole.menuItem,
    };
    final row = MouseRegion(
      onEnter: (e) => _c.hover(widget.index, source: _kind(e)),
      child: GlazePressable(
        focusNode: focus,
        skipTraversal: true,
        activation: GlazeActivation.pointer,
        disabled: node.disabled,
        focusableWhenDisabled: true,
        semanticLabel: node.label,
        semanticsRole: role,
        isButton: false,
        checked: _item.checked,
        expanded: _item.submenuOpen,
        excludeChildSemantics: true,
        onActivate: (source) => _c.activate(widget.index, source: source),
        onFocusChange: (focused) {
          if (focused && _c.highlighted.peek() != widget.index) _c.highlight(widget.index);
          widget.onFocusChange?.call(focused);
        },
        builder: (context, s) => widget.builder(context, s, _item),
      ),
    );
    if (node is! MenuSubmenuNode) return row;
    final layer = widget.list._layer;
    final child = _c.submenu(widget.index);
    final rtl = Directionality.of(context) == TextDirection.rtl;
    return RawPopup(
      open: child.openSignal,
      anchorFocus: focus,
      side: rtl ? GlazeSide.left : GlazeSide.right,
      align: GlazeAlign.start,
      sideOffset: 2,
      alignOffset: -4,
      // The root asks to close for every level (one tap region group).
      dismissible: false,
      onDismiss: _ignore,
      groupId: layer.widget.group,
      anchor: (context, _) => row,
      content: (context, _) => _MenuLayer(
        controller: child,
        group: layer.widget.group,
        semanticLabel: node.label,
        contentBuilder: layer.widget.contentBuilder,
      ),
    );
  }
}

void _ignore(PopupDismissal _) {}
