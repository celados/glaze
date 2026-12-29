import 'package:rill/rill.dart';

import 'agent.dart';
import 'change.dart';
import 'open.dart';

/// Why an alert dialog opened or closed (UI SDK
/// `AlertDialogOpenChangeReason`: a dialog's reasons without an outside
/// press or a swipe).
enum AlertDialogOpenReason implements ChangeReason {
  /// A press on the trigger.
  triggerPress('trigger-press', false),

  /// The dismissing answer (Cancel), a close part.
  closePress('close-press', false),

  /// The agreeing answer finished its action (Confirm).
  action('action', false),

  /// Escape.
  escapeKey('escape-key', true),

  /// The system back gesture or button.
  back('back', true),

  /// A controller call from code or an agent.
  imperative('imperative', false);

  const AlertDialogOpenReason(this.vocabulary, this.isDismissal);
  @override
  final String vocabulary;
  @override
  final bool isDismissal;
}

/// What an alert dialog is configured with; a raw widget owns it as a rill
/// `WidgetInput`.
final class AlertDialogInputs {
  const AlertDialogInputs({
    this.open,
    this.onOpenChange,
    this.busy,
    this.confirmDisabledReason,
    this.onConfirm,
    this.onCancel,
  });

  final Readable<bool>? open;
  final GlazeChangeCallback<bool, AlertDialogOpenReason>? onOpenChange;

  /// Confirm is pending: Cancel, Escape and back are refused.
  final Readable<bool>? busy;

  /// Why confirm is unavailable; non-null refuses it (the look shows it).
  final Readable<String?>? confirmDisabledReason;

  /// Runs when confirm is pressed, before the dialog asks to close.
  final void Function()? onConfirm;

  /// Runs when the dialog is answered no (Cancel, Escape, back), before it
  /// asks to close.
  final void Function()? onCancel;

  @override
  bool operator ==(Object other) =>
      other is AlertDialogInputs &&
      identical(other.open, open) &&
      other.onOpenChange == onOpenChange &&
      identical(other.busy, busy) &&
      identical(other.confirmDisabledReason, confirmDisabledReason) &&
      other.onConfirm == onConfirm &&
      other.onCancel == onCancel;

  @override
  int get hashCode => Object.hash(open, onOpenChange, busy, confirmDisabledReason, onConfirm, onCancel);
}

/// An alert dialog's behavior (UI SDK AlertDialog): the open state through
/// the change funnel, the two answers and the pending confirm. Always modal;
/// an outside press never closes it. Focus and the layer are the raw
/// widget's.
final class AlertDialogController {
  AlertDialogController({required this._inputs, bool initial = false}) {
    _state = OpenState<AlertDialogOpenReason>(
      signal: computed(() => _inputs.value.open, name: 'alertDialog.openSignal'),
      onChange: () => _inputs.peek().onOpenChange,
      initial: initial,
      name: 'alertDialog.open',
    );
  }

  final Readable<AlertDialogInputs> _inputs;

  /// What an agent may do with an alert dialog (behavior-layer.md §9).
  static final agentActions = <AgentAction<AlertDialogController>>[
    AgentAction(
      id: 'open',
      label: 'Open',
      enabled: (c) => !c.open.peek(),
      invoke: (c, call) => c.requestOpen(true, source: call.source),
    ),
    AgentAction(
      id: 'confirm',
      label: 'Confirm',
      enabled: (c) => c.open.peek() && !c.busy.peek() && !c.confirmDisabled.peek(),
      invoke: (c, call) => c.confirm(source: call.source),
    ),
    AgentAction(
      id: 'cancel',
      label: 'Cancel',
      enabled: (c) => c.open.peek() && !c.busy.peek(),
      invoke: (c, call) => c.cancel(source: call.source),
    ),
  ];
  late final OpenState<AlertDialogOpenReason> _state;

  /// Whether the dialog is open (reactive).
  Readable<bool> get open => _state.open;

  /// The open signal in use (the caller's or the controller's own).
  Readable<bool> get openSignal => _state.current;

  /// Whether confirm is pending (reactive).
  late final Computed<bool> busy = computed(() => _inputs.value.busy?.value ?? false, name: 'alertDialog.busy');

  /// Why confirm is unavailable, or null (reactive).
  late final Computed<String?> confirmDisabledReason = computed(
    () => _inputs.value.confirmDisabledReason?.value,
    name: 'alertDialog.confirmDisabledReason',
  );

  /// Whether confirm is unavailable (reactive).
  late final Computed<bool> confirmDisabled = computed(
    () => confirmDisabledReason.value != null,
    name: 'alertDialog.confirmDisabled',
  );

  /// Asks to open or close.
  ChangeOutcome requestOpen(
    bool next, {
    AlertDialogOpenReason reason = AlertDialogOpenReason.imperative,
    ChangeSource source = ChangeSource.programmatic,
  }) => _state.request(next, reason: reason, source: source);

  /// A press on the trigger: toggles.
  ChangeOutcome toggle({ChangeSource source = ChangeSource.mouse}) =>
      requestOpen(!openSignal.peek(), reason: AlertDialogOpenReason.triggerPress, source: source);

  /// The dismissing answer: Cancel ([AlertDialogOpenReason.closePress]),
  /// Escape or back. Refused while confirm is pending.
  ChangeOutcome cancel({
    AlertDialogOpenReason reason = AlertDialogOpenReason.closePress,
    ChangeSource source = ChangeSource.mouse,
  }) {
    if (busy.peek() || !openSignal.peek()) return ChangeOutcome.canceled;
    _inputs.peek().onCancel?.call();
    return requestOpen(false, reason: reason, source: source);
  }

  /// The agreeing answer: runs `onConfirm`, then asks to close
  /// ([AlertDialogOpenReason.action]) unless the confirm started pending work
  /// (`busy` became true), in which case the owner closes it when done.
  ChangeOutcome confirm({ChangeSource source = ChangeSource.mouse}) {
    if (confirmDisabled.peek()) return ChangeOutcome.canceled;
    return answer(_inputs.peek().onConfirm, source: source);
  }

  /// Another agreeing answer (a third button): runs [run] and closes like
  /// [confirm], with the same pending rule. Refused while pending.
  ChangeOutcome answer(void Function()? run, {ChangeSource source = ChangeSource.mouse}) {
    if (busy.peek() || !openSignal.peek()) return ChangeOutcome.canceled;
    run?.call();
    if (busy.peek()) return ChangeOutcome.unchanged;
    return requestOpen(false, reason: AlertDialogOpenReason.action, source: source);
  }
}
