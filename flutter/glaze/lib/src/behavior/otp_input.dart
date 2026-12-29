import 'package:rill/rill.dart';

import 'agent.dart';
import 'change.dart';

/// Why a one-time code changed (UI SDK `OTPInputValueChangeReason`, the part
/// Glaze implements; undo and redo are the text field's own and arrive as
/// `input-change`).
enum OtpChangeReason implements ChangeReason {
  /// Typing, deleting, an IME commit or autofill of one character.
  inputChange('input-change'),

  /// A multi-character paste or autofill replaced the code.
  paste('paste'),

  /// A controller call from code or an agent.
  imperative('imperative');

  const OtpChangeReason(this.vocabulary);
  @override
  final String vocabulary;
  @override
  bool get isDismissal => false;
}

/// What an OTP input is configured with; a widget owns it as a rill
/// `WidgetInput`.
final class OtpInputInputs {
  const OtpInputInputs({
    required this.length,
    required this.accepts,
    this.normalize,
    this.value,
    this.onValueChange,
    this.onValueCommit,
    this.disabled,
  });

  /// How many characters make the code.
  final int length;

  /// Whether one character is accepted (the pattern).
  final bool Function(String char) accepts;

  /// Maps what is typed, pasted or written before [accepts] filters it.
  final String Function(String text)? normalize;

  /// The controlled code (read, never written), or null: the controller owns it.
  final Readable<String>? value;
  final GlazeChangeCallback<String, OtpChangeReason>? onValueChange;

  /// The code became full (UI SDK `onValueCommit`), after the write.
  final GlazeCommitCallback<String, OtpChangeReason>? onValueCommit;
  final Readable<bool>? disabled;

  @override
  bool operator ==(Object other) =>
      other is OtpInputInputs &&
      other.length == length &&
      other.accepts == accepts &&
      other.normalize == normalize &&
      identical(other.value, value) &&
      other.onValueChange == onValueChange &&
      other.onValueCommit == onValueCommit &&
      identical(other.disabled, disabled);

  @override
  int get hashCode => Object.hash(length, accepts, normalize, value, onValueChange, onValueCommit, disabled);
}

/// A one-time code's behavior (UI SDK OTP input): the code through the
/// change funnel, the normalization and the pattern, and the `complete`
/// notion.
///
/// [fit] is what a code may be: normalized, filtered by the pattern, cut to
/// the length. A text field applies an edit before it can be asked (see
/// `InputController`), so a typed edit reaches the funnel already fitted and
/// the widget puts its field where the funnel decided; an agent's `setCode`
/// is fitted here.
///
/// Complete (UI SDK `onValueCommit`): a change that leaves every slot filled
/// runs the commit callback after the write, with the code and the change's
/// reason. Replacing a character of a full code runs it again; deleting does
/// not (the code is no longer full). A write to the app's own source (the
/// controlled `value`) is followed, never reported, so it neither asks nor commits.
final class OtpInputController {
  OtpInputController({required this._inputs, String initial = ''}) : _own = signal(initial, name: 'otp.value') {
    value;
    complete;
  }

  final Readable<OtpInputInputs> _inputs;
  final Signal<String> _own;
  late final ChangeFunnel<String, OtpChangeReason> _funnel = ChangeFunnel(_own);

  /// What an agent may do with a code input (behavior-layer.md §9):
  /// `setCode` replaces the code (fitted), `clear` empties it.
  static final agentActions = <AgentAction<OtpInputController>>[
    AgentAction(
      id: 'setCode',
      label: 'Set code',
      arguments: const [
        AgentArgument('code', description: 'The whole code; characters the pattern rejects are dropped.'),
      ],
      enabled: (c) => !c.disabled.peek(),
      invoke: (c, call) => c.requestValue(c.fit(call.arg<String>('code')), source: call.source),
    ),
    AgentAction(
      id: 'clear',
      label: 'Clear',
      enabled: (c) => !c.disabled.peek() && c.value.peek().isNotEmpty,
      invoke: (c, call) => c.requestValue('', source: call.source),
    ),
  ];

  /// The code (reactive).
  late final Computed<String> value = computed(() => (_inputs.value.value ?? _own).value, name: 'otp.valueState');

  /// Whether every slot is filled (reactive; UI SDK `data-complete`).
  late final Computed<bool> complete = computed(() => value.value.length == _inputs.value.length, name: 'otp.complete');

  /// Whether the input is disabled (reactive).
  late final Computed<bool> disabled = computed(() => _inputs.value.disabled?.value ?? false, name: 'otp.disabled');

  /// The state in use now (not reactive): the app's `value`, else the
  /// controller's own.
  Readable<String> get current => _inputs.peek().value ?? _own;

  /// Puts [fitted] (an outside value after [fit]) in the state: a write that
  /// asks nobody, and nothing for a controlled value (the app's source is its).
  void requestFitted(String fitted) {
    _funnel
      ..controlled = _inputs.peek().value
      ..write(fitted);
  }

  /// How many slots.
  int get length => _inputs.peek().length;

  /// [text] as a code: normalized, only the characters the pattern accepts,
  /// at most [length] of them.
  String fit(String text) {
    final inputs = _inputs.peek();
    final mapped = inputs.normalize?.call(text) ?? text;
    final out = StringBuffer();
    var n = 0;
    for (final rune in mapped.runes) {
      if (n >= inputs.length) break;
      final c = String.fromCharCode(rune);
      if (inputs.accepts(c)) {
        out.write(c);
        n++;
      }
    }
    return out.toString();
  }

  /// Asks to replace the code with [next] (already fitted). A disabled input
  /// writes nothing. When the change leaves the code full, the commit
  /// callback runs after the write.
  ChangeOutcome requestValue(
    String next, {
    OtpChangeReason reason = OtpChangeReason.imperative,
    ChangeSource source = ChangeSource.programmatic,
  }) {
    final inputs = _inputs.peek();
    if (inputs.disabled?.peek() ?? false) return ChangeOutcome.canceled;
    _funnel
      ..controlled = _inputs.peek().value
      ..onChange = inputs.onValueChange;
    final before = current.peek();
    final outcome = _funnel.request(next, reason: reason, source: source);
    // The commit reports a code that was written. Uncontrolled, the funnel
    // wrote it; controlled, the app wrote its own source in the callback and
    // the code the component now reads is the one that counts. A controlled
    // value the app did not follow has no commit.
    if (outcome == ChangeOutcome.committed || outcome == ChangeOutcome.overridden) {
      final written = current.peek();
      if ((_funnel.writes || written != before) && written.length == inputs.length) {
        inputs.onValueCommit?.call(written, CommitDetails(reason, source));
      }
    }
    return outcome;
  }
}
