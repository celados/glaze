import 'package:flutter/semantics.dart';
import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../behavior/agent.dart';
import '../behavior/change.dart';
import '../behavior/tabs.dart';
import '../foundation/interaction.dart';
import '../foundation/roving.dart';
import 'agent.dart';
import 'keep_in_view.dart';

/// What a [RawTabs] hands its tab builder: the tab, its state as readables,
/// and the pressable's interaction (hover, press, focus ring).
final class RawTab<T> {
  const RawTab._(this.value, this.index, this.state, this.interaction, this.controller);
  final T value;

  /// The tab's position.
  final int index;
  final TabState state;
  final GlazeInteraction interaction;
  final TabsController<T> controller;
}

/// What a [RawTabs] hands its layout builder.
final class RawTabsParts<T> {
  RawTabsParts._(this._host);
  final _RawTabsState<T> _host;

  TabsController<T> get controller => _host._c;

  /// The tab at [index], wired: focus, keys, press, semantics. Its box has
  /// the key [tabKey], for placing an indicator.
  Widget tab(int index) => _host._tab(index);

  /// The key on tab [index]'s box, for measuring it (null before the tab is
  /// built).
  GlobalKey tabKey(int index) => _host._keys[index];

  /// The tablist's semantics node; the tabs must be its only children.
  Widget list(Widget child) =>
      Semantics(container: true, role: SemanticsRole.tabBar, label: _host.widget.semanticLabel, child: child);

  /// Roving focus over the tabs (arrows of the orientation, Home, End), above
  /// the tabs: arrows move focus and select under automatic activation.
  Widget roving(Widget child) => GlazeRovingFocus(
    nodes: () => _host._nodes,
    axis: _host.widget.orientation,
    loop: _host._c.loop,
    isEnabled: _host._c.isEnabled,
    onMove: _host._c.moved,
    child: child,
  );

  /// The selected tab's panel: [build] runs with its value, only for that
  /// one. Nothing when no tab is selected.
  Widget panel(Widget Function(BuildContext context, T value) build) => Reactive(
    builder: (context) {
      final item = _host._c.selectedItem.value;
      if (item == null) return const SizedBox.shrink();
      return Semantics(
        container: true,
        role: SemanticsRole.tabPanel,
        label: item.label,
        child: KeyedSubtree(key: ValueKey<Object?>(item.value), child: build(context, item.value)),
      );
    },
  );
}

typedef RawTabBuilder<T> = Widget Function(BuildContext context, RawTab<T> tab);
typedef RawTabsBuilder<T> = Widget Function(BuildContext context, RawTabsParts<T> parts);

/// Tabs without a look: a [TabsController] connected to focus nodes, keys,
/// presses and semantics (UI SDK Tabs' behavior on the widgets layer).
///
/// [builder] lays out the tablist and the panel with [RawTabsParts];
/// [tabBuilder] paints one tab from its readables. One Tab stop (the selected
/// tab, else the first enabled one); the arrows of [orientation] move focus,
/// wrapping when [loop], Home and End go to the ends; with
/// [TabsActivation.automatic] moving focus selects, with `manual` Enter,
/// Space or a press does. The value is the caller's controlled [value] or the
/// widget's own (seeded from [defaultValue]); [onValueChange] runs before a
/// user or agent change and may cancel or override it.
class RawTabs<T> extends StatefulWidget {
  const RawTabs({
    super.key,
    required this.items,
    this.value,
    this.defaultValue,
    this.onValueChange,
    this.activation = TabsActivation.automatic,
    this.loop = true,
    this.orientation = Axis.horizontal,
    this.semanticLabel,
    required this.tabBuilder,
    required this.builder,
  });

  final List<TabsItem<T>> items;
  final Readable<T?>? value;
  final T? defaultValue;
  final GlazeChangeCallback<T?, TabsChangeReason>? onValueChange;
  final TabsActivation activation;
  final bool loop;
  final Axis orientation;

  /// The tablist's accessible name.
  final String? semanticLabel;
  final RawTabBuilder<T> tabBuilder;
  final RawTabsBuilder<T> builder;

  @override
  State<RawTabs<T>> createState() => _RawTabsState<T>();
}

class _RawTabsState<T> extends State<RawTabs<T>> with ReactiveState<RawTabs<T>> {
  late final WidgetInput<TabsInputs<T>> _inputs = input(_inputsOf(widget), name: 'rawTabs.inputs');
  late final TabsController<T> _c = TabsController<T>(inputs: _inputs.readable, initial: widget.defaultValue);
  late final RawTabsParts<T> _parts = RawTabsParts<T>._(this);
  final _nodes = <FocusNode>[];
  final _keys = <GlobalKey>[];
  final _states = <TabState>[];
  final _agent = RawAgentSlot();

  TabsInputs<T> _inputsOf(RawTabs<T> w) => TabsInputs<T>(
    items: w.items,
    value: w.value,
    onValueChange: w.onValueChange,
    activation: w.activation,
    loop: w.loop,
  );

  @override
  void initState() {
    super.initState();
    _prepare();
    _agent.bind(
      () => AgentTarget.of(_c, kind: 'tabs', label: widget.semanticLabel, actions: TabsController.agentActions<T>()),
    );
  }

  @override
  void didUpdateWidget(RawTabs<T> old) {
    super.didUpdateWidget(old);
    // The controller and the tabs see the new items in this frame.
    _inputs.sync(_inputsOf(widget));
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

  /// Per-tab focus nodes, keys and state readables, one per item (outside
  /// build).
  void _prepare() {
    final n = widget.items.length;
    while (_nodes.length < n) {
      final i = _nodes.length;
      _nodes.add(FocusNode(debugLabel: 'GlazeTab $i'));
      _keys.add(GlobalKey(debugLabel: 'RawTabs tab $i'));
      _states.add(_c.stateOf(i));
    }
    while (_nodes.length > n) {
      final node = _nodes.removeLast();
      _keys.removeLast();
      _states.removeLast();
      // Still attached to the tab that is leaving this frame.
      WidgetsBinding.instance.addPostFrameCallback((_) => node.dispose());
    }
  }

  Widget _tab(int index) {
    final item = widget.items[index];
    final state = _states[index];
    return KeyedSubtree(
      key: _keys[index],
      child: Reactive(
        builder: (context) => GlazePressable(
          focusNode: _nodes[index],
          disabled: state.disabled,
          selected: state.selected,
          isButton: false,
          semanticsRole: SemanticsRole.tab,
          semanticLabel: item.label,
          excludeChildSemantics: true,
          skipTraversal: !state.tabStop.value,
          cursor: SystemMouseCursors.click,
          onActivate: (source) => _c.press(index, source: source),
          onFocusChange: (focused) {
            // Keep the focused tab inside a scrolling bar.
            if (focused && context.mounted && Scrollable.maybeOf(context) != null) {
              keepInView(context);
            }
          },
          builder: (context, interaction) =>
              widget.tabBuilder(context, RawTab<T>._(item.value, index, state, interaction, _c)),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) => widget.builder(context, _parts);
}
