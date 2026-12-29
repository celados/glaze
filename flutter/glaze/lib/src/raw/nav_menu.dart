import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../behavior/agent.dart';
import '../behavior/change.dart';
import '../behavior/nav_menu.dart';
import '../foundation/interaction.dart';
import '../foundation/roving.dart';
import 'agent.dart';

/// What a [RawNavMenu] hands its link builder.
final class RawNavLink<T> {
  const RawNavLink._(this.value, this.index, this.current, this.interaction, this.controller);
  final T value;

  /// The link's position among the links (gaps are not counted).
  final int index;

  /// Whether the link is the current route (reactive).
  final Readable<bool> current;
  final GlazeInteraction interaction;
  final NavMenuController<T> controller;
}

/// What a [RawNavMenu] hands its layout builder.
final class RawNavMenuParts<T> {
  RawNavMenuParts._(this._host);
  final _RawNavMenuState<T> _host;

  NavMenuController<T> get controller => _host._c;

  /// Whether focus is on one of the links now (not reactive).
  bool get hasFocus => _host._nodes.any((n) => n.hasFocus);

  /// The link at [index], wired: focus, Enter and press, semantics.
  /// [onFocusChange] hears focus entering or leaving this link; [semanticValue]
  /// is announced as its value.
  Widget link(int index, {ValueChanged<bool>? onFocusChange, Readable<String?>? semanticValue}) =>
      _host._link(index, onFocusChange, semanticValue);

  /// The navigation's semantics node and roving focus over the links:
  /// arrows of both axes, Home and End move focus, wrapping.
  Widget list(Widget child) => Semantics(
    container: true,
    explicitChildNodes: true,
    label: _host.widget.semanticLabel,
    child: GlazeRovingFocus(nodes: () => _host._nodes, child: child),
  );
}

typedef RawNavLinkBuilder<T> = Widget Function(BuildContext context, RawNavLink<T> link);
typedef RawNavMenuBuilder<T> = Widget Function(BuildContext context, RawNavMenuParts<T> parts);

/// A navigation list without a look: a [NavMenuController] connected to focus
/// nodes, keys, presses and semantics (a flat list of links with a current
/// one, after UI SDK Navigation menu's links).
///
/// The current route is the caller's controlled [value] or the widget's own
/// (seeded from [defaultValue]). A press, tap or Enter on a link asks for its
/// route: [onValueChange] runs before the write and may cancel or override
/// it, [onActivate] after it for every activation (even of the current
/// link). One Tab stop (the current link, else the first).
class RawNavMenu<T> extends StatefulWidget {
  const RawNavMenu({
    super.key,
    required this.links,
    this.value,
    this.defaultValue,
    this.onValueChange,
    this.onActivate,
    this.semanticLabel,
    required this.linkBuilder,
    required this.builder,
  });

  final List<NavMenuLink<T>> links;
  final Readable<T?>? value;
  final T? defaultValue;
  final GlazeChangeCallback<T?, NavMenuChangeReason>? onValueChange;
  final void Function(T value, ChangeSource source)? onActivate;

  /// The navigation's accessible name.
  final String? semanticLabel;
  final RawNavLinkBuilder<T> linkBuilder;
  final RawNavMenuBuilder<T> builder;

  @override
  State<RawNavMenu<T>> createState() => _RawNavMenuState<T>();
}

class _RawNavMenuState<T> extends State<RawNavMenu<T>> with ReactiveState<RawNavMenu<T>> {
  late final WidgetInput<NavMenuInputs<T>> _inputs = input(_inputsOf(widget), name: 'rawNavMenu.inputs');
  late final NavMenuController<T> _c = NavMenuController<T>(inputs: _inputs.readable, initial: widget.defaultValue);
  late final RawNavMenuParts<T> _parts = RawNavMenuParts<T>._(this);
  final _nodes = <FocusNode>[];
  final _current = <Readable<bool>>[];
  final _stop = <Readable<bool>>[];
  // A link's content, built once per configuration: a press or a live
  // `semanticValue` rebuilds the pressable around it, not the content.
  final _built = <int, Widget>{};
  final _agent = RawAgentSlot();

  NavMenuInputs<T> _inputsOf(RawNavMenu<T> w) =>
      NavMenuInputs<T>(links: w.links, value: w.value, onValueChange: w.onValueChange, onActivate: w.onActivate);

  @override
  void initState() {
    super.initState();
    _prepare();
    _agent.bind(
      () => AgentTarget.of(
        _c,
        kind: 'nav-menu',
        label: widget.semanticLabel,
        actions: NavMenuController.agentActions<T>(),
      ),
    );
  }

  @override
  void didUpdateWidget(RawNavMenu<T> old) {
    super.didUpdateWidget(old);
    // The controller and the rows see the new links in this frame.
    _inputs.sync(_inputsOf(widget));
    _built.clear();
    _prepare();
  }

  @override
  void dispose() {
    _agent.dispose();
    for (final n in _nodes) {
      n.dispose();
    }
    super.dispose();
  }

  void _prepare() {
    final n = widget.links.length;
    while (_nodes.length < n) {
      final i = _nodes.length;
      _nodes.add(FocusNode(debugLabel: 'GlazeNavMenu item $i'));
      _current.add(_c.currentOf(i));
      _stop.add(_c.tabStopOf(i));
    }
    while (_nodes.length > n) {
      final node = _nodes.removeLast();
      _current.removeLast();
      _stop.removeLast();
      // Still attached to the row that is leaving this frame.
      WidgetsBinding.instance.addPostFrameCallback((_) => node.dispose());
    }
  }

  KeyEventResult _onKey(int index, KeyEvent e) {
    if (e is KeyDownEvent &&
        (e.logicalKey == LogicalKeyboardKey.enter || e.logicalKey == LogicalKeyboardKey.numpadEnter)) {
      _c.press(index, source: ChangeSource.keyboard);
      return KeyEventResult.handled;
    }
    return KeyEventResult.ignored;
  }

  Widget _link(int index, ValueChanged<bool>? onFocusChange, Readable<String?>? semanticValue) {
    final link = widget.links[index];
    final current = _current[index];
    // The tab stop moves with the route: only this structural input rebuilds
    // the row's shell.
    return Reactive(
      builder: (context) => GlazePressable(
        focusNode: _nodes[index],
        skipTraversal: !_stop[index].value,
        activation: GlazeActivation.pointer,
        onKeyEvent: (node, e) => _onKey(index, e),
        isLink: true,
        selected: current,
        semanticLabel: link.label,
        semanticValue: semanticValue,
        excludeChildSemantics: true,
        onActivate: (source) => _c.press(index, source: source),
        onFocusChange: onFocusChange,
        builder: (context, interaction) =>
            _built[index] ??= widget.linkBuilder(context, RawNavLink<T>._(link.value, index, current, interaction, _c)),
      ),
    );
  }

  @override
  Widget build(BuildContext context) => widget.builder(context, _parts);
}
