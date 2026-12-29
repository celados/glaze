import 'package:rill/rill.dart';

import 'agent.dart';
import 'change.dart';

/// Why a switch turned on or off (UI SDK `SwitchCheckedChangeReason`, the
/// part Glaze implements; `reset` and `restore` belong to forms, which Glaze
/// does not have).
enum SwitchChangeReason implements ChangeReason {
  /// A press on the track or the label, or Space.
  press('press'),

  /// A controller call from code or an agent.
  imperative('imperative');

  const SwitchChangeReason(this.vocabulary);
  @override
  final String vocabulary;
  @override
  bool get isDismissal => false;
}

/// What a switch is configured with; a raw widget owns it as a rill
/// `WidgetInput`.
final class SwitchInputs {
  const SwitchInputs({this.checked, this.onCheckedChange, this.disabled});

  final Readable<bool>? checked;
  final GlazeChangeCallback<bool, SwitchChangeReason>? onCheckedChange;
  final Readable<bool>? disabled;

  @override
  bool operator ==(Object other) =>
      other is SwitchInputs &&
      identical(other.checked, checked) &&
      other.onCheckedChange == onCheckedChange &&
      identical(other.disabled, disabled);

  @override
  int get hashCode => Object.hash(checked, onCheckedChange, disabled);
}

/// A switch's behavior (UI SDK Switch): the `checked` state through the
/// change funnel. A write to the app's own source is followed and never calls
/// [SwitchInputs.onCheckedChange].
final class SwitchController {
  SwitchController({required this._inputs, bool initial = false}) : _own = signal(initial, name: 'switch.checked') {
    checked;
  }

  final Readable<SwitchInputs> _inputs;
  final Signal<bool> _own;
  late final ChangeFunnel<bool, SwitchChangeReason> _funnel = ChangeFunnel(_own);

  /// What an agent may do with a switch (behavior-layer.md §9).
  static final agentActions = <AgentAction<SwitchController>>[
    AgentAction(
      id: 'toggle',
      label: 'Toggle',
      enabled: (c) => !c.disabled.peek(),
      invoke: (c, call) => c.toggle(source: call.source, reason: SwitchChangeReason.imperative),
    ),
  ];

  /// Whether the switch is on (reactive).
  late final Computed<bool> checked = computed(
    () => (_inputs.value.checked ?? _own).value,
    name: 'switch.checkedState',
  );

  /// Whether the switch is disabled (reactive).
  late final Computed<bool> disabled = computed(() => _inputs.value.disabled?.value ?? false, name: 'switch.disabled');

  /// Asks to turn the switch on or off. A disabled switch writes nothing.
  ChangeOutcome requestChecked(
    bool next, {
    SwitchChangeReason reason = SwitchChangeReason.imperative,
    ChangeSource source = ChangeSource.programmatic,
  }) {
    final inputs = _inputs.peek();
    if (inputs.disabled?.peek() ?? false) return ChangeOutcome.canceled;
    _funnel
      ..controlled = inputs.checked
      ..onChange = inputs.onCheckedChange;
    return _funnel.request(next, reason: reason, source: source);
  }

  /// Asks for the opposite state (a press, Space).
  ChangeOutcome toggle({
    ChangeSource source = ChangeSource.mouse,
    SwitchChangeReason reason = SwitchChangeReason.press,
  }) => requestChecked(!checked.peek(), reason: reason, source: source);
}
