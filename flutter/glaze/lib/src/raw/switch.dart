import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../behavior/agent.dart';
import '../behavior/change.dart';
import '../behavior/switch.dart';
import '../foundation/interaction.dart';
import 'agent.dart';

/// What a [RawSwitch] hands its builder: the state as readables, the
/// pressable's interaction (hover, press, focus ring) and the controller.
final class RawSwitchScope {
  const RawSwitchScope._(this.controller, this.interaction);

  /// The switch's behavior.
  final SwitchController controller;

  /// Hover, press and focus of the whole pressable.
  final GlazeInteraction interaction;

  /// Whether the switch is on (reactive). Ask for a change, never write it.
  Readable<bool> get checked => controller.checked;

  /// Whether the switch is disabled (reactive).
  Readable<bool> get disabled => controller.disabled;
}

/// A switch without a look (UI SDK Switch): a [SwitchController] on one
/// pressable. Space toggles on key up (Enter does not), a press toggles;
/// each asks through the change funnel with the source it came from, and
/// [onCheckedChange] may cancel or override. The app's own writes to
/// [checked] are followed without calling it. Semantics: a toggle named by
/// [semanticLabel].
class RawSwitch extends StatefulWidget {
  const RawSwitch({
    super.key,
    this.checked,
    this.defaultChecked = false,
    this.onCheckedChange,
    this.disabled,
    this.semanticLabel,
    required this.builder,
  });

  final Readable<bool>? checked;

  /// The initial state when [checked] is omitted.
  final bool defaultChecked;
  final GlazeChangeCallback<bool, SwitchChangeReason>? onCheckedChange;
  final Readable<bool>? disabled;
  final String? semanticLabel;
  final Widget Function(BuildContext context, RawSwitchScope scope) builder;

  @override
  State<RawSwitch> createState() => _RawSwitchState();
}

class _RawSwitchState extends State<RawSwitch> with ReactiveState<RawSwitch> {
  late final WidgetInput<SwitchInputs> _inputs = input(_inputsOf(widget), name: 'rawSwitch.inputs');
  late final SwitchController _c = SwitchController(inputs: _inputs.readable, initial: widget.defaultChecked);
  final _agent = RawAgentSlot();

  SwitchInputs _inputsOf(RawSwitch w) =>
      SwitchInputs(checked: w.checked, onCheckedChange: w.onCheckedChange, disabled: w.disabled);

  @override
  void initState() {
    super.initState();
    _agent.bind(
      () => AgentTarget.of(_c, kind: 'switch', label: widget.semanticLabel, actions: SwitchController.agentActions),
    );
  }

  @override
  void didUpdateWidget(RawSwitch old) {
    super.didUpdateWidget(old);
    _inputs.sync(_inputsOf(widget));
  }

  @override
  void dispose() {
    _agent.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => GlazePressable(
    disabled: _c.disabled,
    toggled: _c.checked,
    isButton: false,
    activation: GlazeActivation.space,
    semanticLabel: widget.semanticLabel,
    excludeChildSemantics: true,
    onActivate: (source) => _c.toggle(source: source),
    builder: (context, state) => widget.builder(context, RawSwitchScope._(_c, state)),
  );
}
