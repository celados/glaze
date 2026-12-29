import 'package:rill/rill.dart';

import 'agent.dart';
import 'change.dart';

/// Why an input's text changed (UI SDK `InputValueChangeReason`, the part
/// Glaze implements; `reset` belongs to forms).
enum InputChangeReason implements ChangeReason {
  /// The user edited the text: typing, paste, cut, undo, an IME commit.
  inputChange('input-change'),

  /// A press on the clear button.
  clearPress('clear-press'),

  /// A controller call from code or an agent.
  imperative('imperative');

  const InputChangeReason(this.vocabulary);
  @override
  final String vocabulary;
  @override
  bool get isDismissal => false;
}

/// What an input (or a textarea) is configured with; the widget owns it as a
/// rill `WidgetInput`.
final class InputInputs {
  const InputInputs({this.value, this.onValueChange, this.disabled, this.readOnly});

  /// The controlled text (read, never written), or null: the controller owns it.
  final Readable<String>? value;
  final GlazeChangeCallback<String, InputChangeReason>? onValueChange;
  final Readable<bool>? disabled;
  final Readable<bool>? readOnly;

  @override
  bool operator ==(Object other) =>
      other is InputInputs &&
      identical(other.value, value) &&
      other.onValueChange == onValueChange &&
      identical(other.disabled, disabled) &&
      identical(other.readOnly, readOnly);

  @override
  int get hashCode => Object.hash(value, onValueChange, disabled, readOnly);
}

/// A text input's behavior (UI SDK Input and Textarea): the text through the
/// change funnel.
///
/// Flutter's `EditableText` applies an edit to its `TextEditingController`
/// before anyone can ask, so a typed edit reaches the funnel after the
/// controller took it: the funnel runs the callback before the *signal* is
/// written, and the widget then puts the controller where the funnel decided
/// (a cancel brings the old text back, an override its text). The clear
/// button and agent calls ask first, as everywhere else. A write to the
/// app's own source (the controlled `value`) is followed into the controller
/// and never calls the callback; the controller never writes it.
final class InputController {
  InputController({required this._inputs, String initial = ''}) : _own = signal(initial, name: 'input.text') {
    text;
    locked;
  }

  final Readable<InputInputs> _inputs;
  final Signal<String> _own;
  late final ChangeFunnel<String, InputChangeReason> _funnel = ChangeFunnel(_own);

  /// What an agent may do with a text input (behavior-layer.md §9).
  static final agentActions = <AgentAction<InputController>>[
    AgentAction(
      id: 'setText',
      label: 'Set text',
      arguments: const [AgentArgument('text', description: 'The whole new text.')],
      enabled: (c) => !c.locked.peek(),
      invoke: (c, call) => c.requestText(call.arg<String>('text'), source: call.source),
    ),
    AgentAction(
      id: 'clear',
      label: 'Clear',
      enabled: (c) => !c.locked.peek() && c.text.peek().isNotEmpty,
      invoke: (c, call) => c.clear(reason: InputChangeReason.imperative, source: call.source),
    ),
  ];

  /// The text (reactive): the app's `value`, else the controller's own.
  late final Computed<String> text = computed(() => (_inputs.value.value ?? _own).value, name: 'input.textState');

  /// Whether there is no text (reactive).
  late final Computed<bool> empty = computed(() => text.value.isEmpty, name: 'input.empty');

  /// Disabled or read-only (reactive): the text cannot change.
  late final Computed<bool> locked = computed(() {
    final i = _inputs.value;
    return (i.disabled?.value ?? false) || (i.readOnly?.value ?? false);
  }, name: 'input.locked');

  /// Asks to set the whole text. A locked input writes nothing.
  ChangeOutcome requestText(
    String next, {
    InputChangeReason reason = InputChangeReason.imperative,
    ChangeSource source = ChangeSource.programmatic,
  }) {
    if (locked.peek()) return ChangeOutcome.canceled;
    final inputs = _inputs.peek();
    _funnel
      ..controlled = inputs.value
      ..onChange = inputs.onValueChange;
    return _funnel.request(next, reason: reason, source: source);
  }

  /// Empties the text (the clear button).
  ChangeOutcome clear({
    InputChangeReason reason = InputChangeReason.clearPress,
    ChangeSource source = ChangeSource.mouse,
  }) => requestText('', reason: reason, source: source);
}
