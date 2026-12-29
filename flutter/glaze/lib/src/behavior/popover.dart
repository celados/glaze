import 'package:rill/rill.dart';

import 'agent.dart';
import 'change.dart';
import 'open.dart';

/// Why a popover opened or closed (UI SDK `PopoverOpenChangeReason`, the
/// part Glaze implements).
enum PopoverOpenReason implements ChangeReason {
  /// A press, Enter or Space on the trigger.
  triggerPress('trigger-press', false),

  /// A press outside the trigger and the panel.
  outsidePress('outside-press', true),

  /// Escape.
  escapeKey('escape-key', true),

  /// A close part inside the panel.
  closePress('close-press', false),

  /// The system back gesture or button.
  back('back', true),

  /// A controller call from code or an agent.
  imperative('imperative', false);

  const PopoverOpenReason(this.vocabulary, this.isDismissal);
  @override
  final String vocabulary;
  @override
  final bool isDismissal;
}

/// What a popover is configured with; a raw widget owns it as a rill
/// `WidgetInput`.
final class PopoverInputs {
  const PopoverInputs({this.open, this.onOpenChange, this.disabled});

  final Readable<bool>? open;
  final GlazeChangeCallback<bool, PopoverOpenReason>? onOpenChange;
  final Readable<bool>? disabled;

  @override
  bool operator ==(Object other) =>
      other is PopoverInputs &&
      identical(other.open, open) &&
      other.onOpenChange == onOpenChange &&
      identical(other.disabled, disabled);

  @override
  int get hashCode => Object.hash(open, onOpenChange, disabled);
}

/// A popover's behavior (UI SDK Popover): the open state through the change
/// funnel. Focus, dismissal and the portal are the raw widget's.
final class PopoverController {
  PopoverController({required this._inputs, bool initial = false}) {
    _state = OpenState<PopoverOpenReason>(
      signal: computed(() => _inputs.value.open, name: 'popover.openSignal'),
      onChange: () => _inputs.peek().onOpenChange,
      initial: initial,
      name: 'popover.open',
    );
  }

  final Readable<PopoverInputs> _inputs;

  /// What an agent may do with a popover (behavior-layer.md §9).
  static final agentActions = <AgentAction<PopoverController>>[
    AgentAction(
      id: 'open',
      label: 'Open',
      enabled: (c) => !c.open.peek(),
      invoke: (c, call) => c.requestOpen(true, source: call.source),
    ),
    AgentAction(
      id: 'close',
      label: 'Close',
      enabled: (c) => c.open.peek(),
      invoke: (c, call) => c.requestOpen(false, source: call.source),
    ),
  ];
  late final OpenState<PopoverOpenReason> _state;

  /// Whether the popover is open (reactive).
  Readable<bool> get open => _state.open;

  /// The open signal in use (the caller's or the controller's own).
  Readable<bool> get openSignal => _state.current;

  bool get _disabled => _inputs.peek().disabled?.peek() ?? false;

  /// Asks to open or close.
  ChangeOutcome requestOpen(
    bool next, {
    PopoverOpenReason reason = PopoverOpenReason.imperative,
    ChangeSource source = ChangeSource.programmatic,
  }) {
    if (next && _disabled) return ChangeOutcome.canceled;
    return _state.request(next, reason: reason, source: source);
  }

  /// A press on the trigger: toggles.
  ChangeOutcome toggle({ChangeSource source = ChangeSource.mouse}) =>
      requestOpen(!openSignal.peek(), reason: PopoverOpenReason.triggerPress, source: source);

  /// A close part inside the panel.
  ChangeOutcome close({ChangeSource source = ChangeSource.mouse}) =>
      requestOpen(false, reason: PopoverOpenReason.closePress, source: source);
}
