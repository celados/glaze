import 'package:flutter/rendering.dart' show SemanticsRole;
import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../behavior/agent.dart';
import '../behavior/change.dart';
import '../behavior/radio.dart';
import '../foundation/interaction.dart';
import '../foundation/roving.dart';
import 'agent.dart';

/// What a [RawRadioGroup] hands its builder.
final class RawRadioGroupScope<T> {
  RawRadioGroupScope._(this._host);
  final _RawRadioGroupState<T> _host;

  /// The group's behavior.
  RadioGroupController<T> get controller => _host._c;

  /// The radios, in order.
  List<RadioOption<T>> get options => _host._c.options;

  /// The radio with focus, or null (reactive).
  Readable<int?> get focused => _host._focused;

  /// The radio that holds keyboard focus (null after a pointer press or with
  /// no focus), for a focus ring (reactive).
  Readable<int?> get focusVisible => _host._ring;

  /// Whether radio [i] is checked (reactive).
  Readable<bool> checked(int i) => _host._c.checkedAt(i);

  /// Whether radio [i] is disabled (reactive).
  Readable<bool> disabled(int i) => _host._c.disabledAt(i);

  /// The radio at [i] as a pressable: its focus node, one Tab stop in the
  /// group, the checked state, Space and a press asking through the funnel
  /// (`item-press`). [builder] paints it from the interaction.
  Widget radio(int i, {required Widget Function(BuildContext context, GlazeInteraction state) builder}) =>
      _RawRadio<T>(host: _host, index: i, builder: builder);
}

/// A radio group without a look (UI SDK Radio group): a
/// [RadioGroupController] on focus nodes, keys and semantics.
///
/// One Tab stop, on the checked radio or else the first enabled one. Arrow
/// keys of both axes move to the next or previous enabled radio and check it
/// (`list-navigation`), wrapping unless `loop` is off; Home and End go to the
/// ends; Space and a press check the focused radio (`item-press`).
/// [onValueChange] may cancel or override each. [builder] lays the rows out
/// and places each with `scope.radio(i, builder: …)`.
class RawRadioGroup<T> extends StatefulWidget {
  const RawRadioGroup({
    super.key,
    required this.options,
    this.value,
    this.defaultValue,
    this.onValueChange,
    this.disabled,
    this.loop = true,
    this.semanticLabel,
    required this.builder,
  });

  final List<RadioOption<T>> options;
  final Readable<T?>? value;

  /// The initial value when [value] is omitted.
  final T? defaultValue;
  final GlazeChangeCallback<T?, RadioChangeReason>? onValueChange;
  final Readable<bool>? disabled;
  final bool loop;

  /// Names the radio group.
  final String? semanticLabel;
  final Widget Function(BuildContext context, RawRadioGroupScope<T> scope) builder;

  @override
  State<RawRadioGroup<T>> createState() => _RawRadioGroupState<T>();
}

class _RawRadioGroupState<T> extends State<RawRadioGroup<T>> with ReactiveState<RawRadioGroup<T>> {
  late final WidgetInput<RadioGroupInputs<T>> _inputs = input(_inputsOf(widget), name: 'rawRadio.inputs');
  late final RadioGroupController<T> _c = RadioGroupController<T>(
    inputs: _inputs.readable,
    initial: widget.defaultValue,
  );
  late final RawRadioGroupScope<T> _scope = RawRadioGroupScope<T>._(this);
  final _nodes = <FocusNode>[];
  final Signal<int?> _focused = signal(null, name: 'rawRadio.focused');
  late final Computed<int?> _ring = computed(
    () => GlazeModality.keyboard.value ? _focused.value : null,
    name: 'rawRadio.ring',
  );
  final _agent = RawAgentSlot();

  RadioGroupInputs<T> _inputsOf(RawRadioGroup<T> w) => RadioGroupInputs<T>(
    options: w.options,
    value: w.value,
    onValueChange: w.onValueChange,
    disabled: w.disabled,
    loop: w.loop,
  );

  @override
  void initState() {
    super.initState();
    _syncNodes();
    _agent.bind(
      () => AgentTarget.of(
        _c,
        kind: 'radio-group',
        label: widget.semanticLabel,
        actions: RadioGroupController.agentActions<T>(),
      ),
    );
  }

  @override
  void didUpdateWidget(RawRadioGroup<T> old) {
    super.didUpdateWidget(old);
    _inputs.sync(_inputsOf(widget));
    _syncNodes();
  }

  @override
  void dispose() {
    _agent.dispose();
    for (final n in _nodes) {
      n.dispose();
    }
    super.dispose();
  }

  void _syncNodes() {
    final count = widget.options.length;
    while (_nodes.length < count) {
      _nodes.add(FocusNode(debugLabel: 'RawRadio ${_nodes.length}'));
    }
    // Made here, not on a first read inside a build.
    for (var i = 0; i < count; i++) {
      _c.disabledAt(i);
      _c.checkedAt(i);
    }
    while (_nodes.length > count) {
      _nodes.removeLast().dispose();
    }
  }

  @override
  Widget build(BuildContext context) => Semantics(
    container: true,
    role: SemanticsRole.radioGroup,
    label: widget.semanticLabel,
    child: GlazeRovingFocus(
      nodes: () => _nodes,
      loop: _c.loop,
      isEnabled: _c.isEnabled,
      onMove: (i) => _c.requestIndex(i, reason: RadioChangeReason.listNavigation, source: ChangeSource.keyboard),
      child: Builder(builder: (context) => widget.builder(context, _scope)),
    ),
  );
}

class _RawRadio<T> extends StatelessWidget {
  const _RawRadio({required this.host, required this.index, required this.builder});

  final _RawRadioGroupState<T> host;
  final int index;
  final Widget Function(BuildContext context, GlazeInteraction state) builder;

  @override
  Widget build(BuildContext context) {
    final c = host._c;
    final i = index;
    // Only the tab stop moves with the group: the row alone rebuilds.
    return Reactive(
      builder: (context) => GlazePressable(
        focusNode: host._nodes[i],
        disabled: c.disabledAt(i),
        checked: c.checkedAt(i),
        selected: c.checkedAt(i),
        isButton: false,
        semanticLabel: host.widget.options[i].name,
        excludeChildSemantics: true,
        activation: GlazeActivation.space,
        skipTraversal: !c.tabStopAt(i).value,
        onFocusChange: (f) {
          if (f) {
            host._focused.value = i;
          } else if (host._focused.peek() == i) {
            host._focused.value = null;
          }
        },
        onActivate: (source) => c.requestIndex(i, reason: RadioChangeReason.itemPress, source: source),
        builder: builder,
      ),
    );
  }
}
