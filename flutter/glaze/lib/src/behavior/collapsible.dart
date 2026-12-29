import 'package:rill/rill.dart';

import 'agent.dart';
import 'change.dart';
import 'open.dart';

/// Why a collapsible opened or closed (UI SDK `CollapsibleOpenChangeReason`).
enum CollapsibleOpenReason implements ChangeReason {
  /// A press, Enter or Space on the trigger.
  triggerPress('trigger-press', false),

  /// The browser's find-in-page revealed hidden text. UI SDK only: a Flutter
  /// widget never asks for it; it is listed so logs share the vocabulary.
  findInPage('find-in-page', false),

  /// A controller call from code or an agent.
  imperative('imperative', false);

  const CollapsibleOpenReason(this.vocabulary, this.isDismissal);
  @override
  final String vocabulary;
  @override
  final bool isDismissal;
}

/// What a collapsible is configured with; a raw widget owns it as a rill
/// `WidgetInput`.
final class CollapsibleInputs {
  const CollapsibleInputs({this.open, this.onOpenChange, this.disabled});

  final Readable<bool>? open;
  final GlazeChangeCallback<bool, CollapsibleOpenReason>? onOpenChange;
  final Readable<bool>? disabled;

  @override
  bool operator ==(Object other) =>
      other is CollapsibleInputs &&
      identical(other.open, open) &&
      other.onOpenChange == onOpenChange &&
      identical(other.disabled, disabled);

  @override
  int get hashCode => Object.hash(open, onOpenChange, disabled);
}

/// A collapsible's behavior (UI SDK Collapsible): the open state through the
/// change funnel. The panel's height motion is the look's.
///
/// `disabled` stops the trigger (a press does nothing); code and agents may
/// still ask, as in UI SDK.
final class CollapsibleController {
  CollapsibleController({required this._inputs, bool initialOpen = false}) {
    _state = OpenState<CollapsibleOpenReason>(
      signal: computed(() => _inputs.value.open, name: 'collapsible.openSignal'),
      onChange: () => _inputs.peek().onOpenChange,
      initial: initialOpen,
      name: 'collapsible.open',
    );
  }

  final Readable<CollapsibleInputs> _inputs;
  late final OpenState<CollapsibleOpenReason> _state;

  /// What an agent may do with a collapsible (behavior-layer.md §9).
  static final agentActions = <AgentAction<CollapsibleController>>[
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
    AgentAction(
      id: 'toggle',
      label: 'Toggle',
      invoke: (c, call) => c.requestOpen(!c.openSignal.peek(), source: call.source),
    ),
  ];

  /// Whether the collapsible is open (reactive).
  Readable<bool> get open => _state.open;

  /// The open signal in use (the caller's or the controller's own).
  Readable<bool> get openSignal => _state.current;

  /// Whether the trigger is disabled (not reactive).
  bool get disabled => _inputs.peek().disabled?.peek() ?? false;

  /// Asks to open or close.
  ChangeOutcome requestOpen(
    bool next, {
    CollapsibleOpenReason reason = CollapsibleOpenReason.imperative,
    ChangeSource source = ChangeSource.programmatic,
  }) {
    if (reason == CollapsibleOpenReason.triggerPress && disabled) return ChangeOutcome.canceled;
    return _state.request(next, reason: reason, source: source);
  }

  /// A press on the trigger: toggles.
  ChangeOutcome toggle({ChangeSource source = ChangeSource.mouse}) =>
      requestOpen(!openSignal.peek(), reason: CollapsibleOpenReason.triggerPress, source: source);
}
