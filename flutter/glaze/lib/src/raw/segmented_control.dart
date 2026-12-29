import 'package:flutter/semantics.dart';
import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../behavior/agent.dart';
import '../behavior/change.dart';
import '../behavior/segmented_control.dart';
import '../foundation/interaction.dart';
import '../foundation/roving.dart';
import 'agent.dart';

/// What a [RawSegmentedControl] hands its item builder.
final class RawSegment<T> {
  const RawSegment._(this.value, this.index, this.checked, this.disabled, this.interaction, this.controller);
  final T value;

  /// The item's position.
  final int index;

  /// Whether the item is the checked one (reactive).
  final Readable<bool> checked;

  /// Whether the item is inert: its own flag or the control's (reactive).
  final Readable<bool> disabled;
  final GlazeInteraction interaction;
  final SegmentedControlController<T> controller;
}

/// What a [RawSegmentedControl] hands its layout builder.
final class RawSegmentedControlParts<T> {
  RawSegmentedControlParts._(this._host);
  final _RawSegmentedState<T> _host;

  SegmentedControlController<T> get controller => _host._c;

  /// The item at [index], wired: focus, keys, press, semantics. Its box has
  /// the key [itemKey].
  Widget item(int index) => _host._item(index);

  /// The key on item [index]'s box, for placing an indicator.
  GlobalKey itemKey(int index) => _host._keys[index];

  /// The radio group's semantics node.
  Widget group(Widget child) =>
      Semantics(container: true, role: SemanticsRole.radioGroup, label: _host.widget.semanticLabel, child: child);

  /// Roving focus over the items, above them: arrows of both axes, Home and
  /// End move focus and check the item.
  Widget roving(Widget child) => GlazeRovingFocus(
    nodes: () => _host._nodes,
    loop: _host._c.loop,
    isEnabled: _host._c.isEnabled,
    onMove: _host._c.moved,
    child: child,
  );
}

typedef RawSegmentBuilder<T> = Widget Function(BuildContext context, RawSegment<T> segment);
typedef RawSegmentedControlBuilder<T> = Widget Function(BuildContext context, RawSegmentedControlParts<T> parts);

/// A segmented control without a look: a [SegmentedControlController]
/// connected to focus nodes, keys, presses and semantics (UI SDK Segmented
/// control's behavior on the widgets layer: a radio group with one Tab stop
/// whose arrows, Home and End check the item they reach; Space or a press
/// checks).
///
/// The value is the caller's controlled [value] or the widget's own (seeded from
/// [defaultValue]); [onValueChange] runs before a user or agent change and
/// may cancel or override it.
class RawSegmentedControl<T> extends StatefulWidget {
  const RawSegmentedControl({
    super.key,
    required this.items,
    this.value,
    this.defaultValue,
    this.onValueChange,
    this.disabled,
    this.loop = true,
    this.semanticLabel,
    required this.itemBuilder,
    required this.builder,
  });

  final List<SegmentedItem<T>> items;
  final Readable<T?>? value;
  final T? defaultValue;
  final GlazeChangeCallback<T?, SegmentedControlChangeReason>? onValueChange;
  final Readable<bool>? disabled;
  final bool loop;

  /// The group's accessible name.
  final String? semanticLabel;
  final RawSegmentBuilder<T> itemBuilder;
  final RawSegmentedControlBuilder<T> builder;

  @override
  State<RawSegmentedControl<T>> createState() => _RawSegmentedState<T>();
}

class _RawSegmentedState<T> extends State<RawSegmentedControl<T>> with ReactiveState<RawSegmentedControl<T>> {
  late final WidgetInput<SegmentedControlInputs<T>> _inputs = input(_inputsOf(widget), name: 'rawSegmented.inputs');
  late final SegmentedControlController<T> _c = SegmentedControlController<T>(
    inputs: _inputs.readable,
    initial: widget.defaultValue,
  );
  late final RawSegmentedControlParts<T> _parts = RawSegmentedControlParts<T>._(this);
  final _nodes = <FocusNode>[];
  final _keys = <GlobalKey>[];
  final _checked = <Readable<bool>>[];
  final _off = <Readable<bool>>[];
  final _stop = <Readable<bool>>[];
  final _agent = RawAgentSlot();

  SegmentedControlInputs<T> _inputsOf(RawSegmentedControl<T> w) => SegmentedControlInputs<T>(
    items: w.items,
    value: w.value,
    onValueChange: w.onValueChange,
    disabled: w.disabled,
    loop: w.loop,
  );

  @override
  void initState() {
    super.initState();
    _prepare();
    _agent.bind(
      () => AgentTarget.of(
        _c,
        kind: 'segmented-control',
        label: widget.semanticLabel,
        actions: SegmentedControlController.agentActions<T>(),
      ),
    );
  }

  @override
  void didUpdateWidget(RawSegmentedControl<T> old) {
    super.didUpdateWidget(old);
    // The controller and the items see the new configuration in this frame.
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

  /// Per-item focus nodes, keys and state readables (outside build).
  void _prepare() {
    final n = widget.items.length;
    while (_nodes.length < n) {
      final i = _nodes.length;
      _nodes.add(FocusNode(debugLabel: 'GlazeSegment $i'));
      _keys.add(GlobalKey(debugLabel: 'RawSegmentedControl item $i'));
      _checked.add(_c.checkedOf(i));
      _off.add(_c.disabledOf(i));
      _stop.add(_c.tabStopOf(i));
    }
    while (_nodes.length > n) {
      final node = _nodes.removeLast();
      _keys.removeLast();
      _checked.removeLast();
      _off.removeLast();
      _stop.removeLast();
      // Still attached to the item that is leaving this frame.
      WidgetsBinding.instance.addPostFrameCallback((_) => node.dispose());
    }
  }

  Widget _item(int index) {
    final item = widget.items[index];
    final checked = _checked[index];
    final off = _off[index];
    return KeyedSubtree(
      key: _keys[index],
      // Only the tab stop moves with the value: the pressable alone rebuilds.
      child: Reactive(
        builder: (context) => GlazePressable(
          focusNode: _nodes[index],
          disabled: off,
          checked: checked,
          selected: checked,
          isButton: false,
          semanticLabel: item.label,
          excludeChildSemantics: true,
          activation: GlazeActivation.space,
          skipTraversal: !_stop[index].value,
          cursor: SystemMouseCursors.click,
          onActivate: (source) => _c.press(index, source: source),
          builder: (context, interaction) =>
              widget.itemBuilder(context, RawSegment<T>._(item.value, index, checked, off, interaction, _c)),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) => widget.builder(context, _parts);
}
