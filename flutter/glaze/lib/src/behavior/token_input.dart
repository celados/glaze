import 'package:rill/rill.dart';

import 'agent.dart';
import 'change.dart';

/// Why a token input's tokens changed (UI SDK `TokenInputValueChangeReason`,
/// the part Glaze implements; the draft text is not part of Glaze's value).
enum TokenInputChangeReason implements ChangeReason {
  /// Enter or a typed separator turned the draft into a token, or Backspace
  /// or Delete removed the selected one.
  inputChange('input-change'),

  /// A paste added one or more tokens.
  paste('paste'),

  /// A press on a token's remove button.
  removePress('remove-press'),

  /// A controller call from code or an agent.
  imperative('imperative');

  const TokenInputChangeReason(this.vocabulary);
  @override
  final String vocabulary;
  @override
  bool get isDismissal => false;
}

/// What a token input is configured with; a widget owns it as a rill
/// `WidgetInput`.
final class TokenInputInputs<T> {
  const TokenInputInputs({
    this.value,
    this.onValueChange,
    this.parse,
    this.validate,
    this.tokenLabel,
    this.allowDuplicates = false,
    this.maxTokens,
    this.onRejected,
    this.disabled,
    this.readOnly,
  });

  /// The controlled tokens (read, never written), or null: the controller owns them.
  final Readable<List<T>>? value;
  final GlazeChangeCallback<List<T>, TokenInputChangeReason>? onValueChange;

  /// Makes a token from a draft (trimmed, never empty); null rejects it.
  /// Null: the draft itself, for `String` tokens.
  final T? Function(String draft)? parse;

  /// A second gate on a parsed token; false rejects it.
  final bool Function(T token)? validate;

  /// The token's text; an agent finds a token by it. Null: `toString`.
  final String Function(T token)? tokenLabel;
  final bool allowDuplicates;
  final int? maxTokens;

  /// A draft the rules refused (it stays in the field).
  final void Function(String draft)? onRejected;
  final Readable<bool>? disabled;
  final Readable<bool>? readOnly;

  @override
  bool operator ==(Object other) =>
      other is TokenInputInputs<T> &&
      identical(other.value, value) &&
      other.onValueChange == onValueChange &&
      other.parse == parse &&
      other.validate == validate &&
      other.tokenLabel == tokenLabel &&
      other.allowDuplicates == allowDuplicates &&
      other.maxTokens == maxTokens &&
      other.onRejected == onRejected &&
      identical(other.disabled, disabled) &&
      identical(other.readOnly, readOnly);

  @override
  int get hashCode => Object.hash(
    value,
    onValueChange,
    parse,
    validate,
    tokenLabel,
    allowDuplicates,
    maxTokens,
    onRejected,
    disabled,
    readOnly,
  );
}

/// What adding drafts did: the funnel's outcome and the drafts that must
/// stay in the field (refused by the rules, or the whole change canceled).
typedef TokenAdd = ({ChangeOutcome outcome, List<String> kept});

bool _sameList<T>(List<T> a, List<T> b) {
  if (identical(a, b)) return true;
  if (a.length != b.length) return false;
  for (var i = 0; i < a.length; i++) {
    if (a[i] != b[i]) return false;
  }
  return true;
}

/// A token input's behavior (UI SDK Token input, for chips of one kind): the
/// token list through the change funnel (add, remove, paste), the rules a
/// draft must pass before it asks, and the selected token the arrows rove
/// over. A write to the app's own source (the controlled `value`) is followed
/// and never calls the change callback; the controller never writes it.
final class TokenInputController<T> {
  TokenInputController({required this._inputs, List<T> initial = const []})
    : _own = signal(List<T>.of(initial), name: 'tokenInput.tokens') {
    tokens;
    locked;
  }

  final Readable<TokenInputInputs<T>> _inputs;
  final Signal<List<T>> _own;
  late final ChangeFunnel<List<T>, TokenInputChangeReason> _funnel = ChangeFunnel(_own, equals: _sameList);
  final Signal<int?> _selected = signal(null, name: 'tokenInput.selected');

  /// What an agent may do with a token input (behavior-layer.md §9): `add`
  /// a token from text (the rules apply), `remove` one by its label.
  static List<AgentAction<TokenInputController<T>>> agentActions<T>() => [
    AgentAction(
      id: 'add',
      label: 'Add',
      arguments: const [AgentArgument('text', description: 'The text the new token is made from.')],
      enabled: (c) => !c.locked.peek(),
      invoke: (c, call) => c.addDrafts([call.arg<String>('text')], source: call.source).outcome,
    ),
    AgentAction(
      id: 'remove',
      label: 'Remove',
      arguments: const [AgentArgument('text', description: "The token's text.")],
      enabled: (c) => !c.locked.peek() && c.tokens.peek().isNotEmpty,
      invoke: (c, call) => c.removeLabelled(call.arg<String>('text'), source: call.source),
    ),
  ];

  /// The tokens (reactive).
  late final Computed<List<T>> tokens = computed(
    () => (_inputs.value.value ?? _own).value,
    name: 'tokenInput.tokensState',
    equals: _sameList,
  );

  /// Disabled or read-only (reactive): tokens cannot change.
  late final Computed<bool> locked = computed(() {
    final i = _inputs.value;
    return (i.disabled?.value ?? false) || (i.readOnly?.value ?? false);
  }, name: 'tokenInput.locked');

  /// The selected token (a ring on the chip), or null while the caret is in
  /// the draft (reactive). Never past the last token.
  late final Computed<int?> selected = computed(() {
    final s = _selected.value;
    return s != null && s < tokens.value.length ? s : null;
  }, name: 'tokenInput.selectedToken');

  /// The label of [token]: the configured one, else `toString`.
  String labelOf(T token) => _inputs.peek().tokenLabel?.call(token) ?? token.toString();

  // ---- Selection (roving over the tokens) ---------------------------------

  /// Selects token [index], or none for null.
  void select(int? index) {
    if (index != null && (index < 0 || index >= tokens.peek().length)) return;
    if (_selected.peek() != index) _selected.value = index;
  }

  /// Selects the last token (Backspace or Left at the start of the draft).
  void selectLast() {
    final n = tokens.peek().length;
    if (n > 0) select(n - 1);
  }

  /// Left from the selected token: the one before it, stopping at the first.
  void selectPrevious() {
    final s = selected.peek();
    if (s != null) select(s > 0 ? s - 1 : 0);
  }

  /// Right from the selected token: the one after it; past the last returns
  /// to the draft.
  void selectNext() {
    final s = selected.peek();
    if (s != null) select(s + 1 < tokens.peek().length ? s + 1 : null);
  }

  // ---- Changes -------------------------------------------------------------

  ChangeOutcome _request(List<T> next, {required TokenInputChangeReason reason, required ChangeSource source}) {
    final inputs = _inputs.peek();
    _funnel
      ..controlled = inputs.value
      ..onChange = inputs.onValueChange;
    return _funnel.request(next, reason: reason, source: source);
  }

  /// Asks to replace the whole list. A locked input writes nothing.
  ChangeOutcome requestTokens(
    List<T> next, {
    TokenInputChangeReason reason = TokenInputChangeReason.imperative,
    ChangeSource source = ChangeSource.programmatic,
  }) {
    if (locked.peek()) return ChangeOutcome.canceled;
    return _request(next, reason: reason, source: source);
  }

  /// Turns each draft into a token and asks for all of them as one change
  /// (a paste of "a, b, c" is one `paste`). A draft the rules refuse (empty
  /// after trimming is skipped silently; unparsable, invalid, a duplicate,
  /// past `maxTokens`) reaches `onRejected` and is returned in `kept`, which
  /// is every draft when the callback cancels the change.
  TokenAdd addDrafts(
    List<String> drafts, {
    TokenInputChangeReason reason = TokenInputChangeReason.imperative,
    ChangeSource source = ChangeSource.programmatic,
  }) {
    final inputs = _inputs.peek();
    final trimmed = [
      for (final d in drafts)
        if (d.trim().isNotEmpty) d.trim(),
    ];
    if (locked.peek()) return (outcome: ChangeOutcome.canceled, kept: trimmed);
    final next = [...tokens.peek()];
    final added = <String>[];
    final kept = <String>[];
    for (final draft in trimmed) {
      final T? token = inputs.parse != null ? inputs.parse!(draft) : draft as T;
      final ok =
          token != null &&
          (inputs.validate?.call(token) ?? true) &&
          (inputs.allowDuplicates || !next.contains(token)) &&
          (inputs.maxTokens == null || next.length < inputs.maxTokens!);
      if (!ok) {
        kept.add(draft);
        inputs.onRejected?.call(draft);
      } else {
        next.add(token);
        added.add(draft);
      }
    }
    if (added.isEmpty) return (outcome: ChangeOutcome.canceled, kept: kept);
    final outcome = _request(next, reason: reason, source: source);
    final done = outcome == ChangeOutcome.committed || outcome == ChangeOutcome.overridden;
    return (outcome: outcome, kept: done ? kept : trimmed);
  }

  /// Removes the token at [index].
  ChangeOutcome removeAt(
    int index, {
    TokenInputChangeReason reason = TokenInputChangeReason.removePress,
    ChangeSource source = ChangeSource.mouse,
  }) {
    if (locked.peek()) return ChangeOutcome.canceled;
    final current = tokens.peek();
    if (index < 0 || index >= current.length) return ChangeOutcome.canceled;
    final outcome = _request([...current]..removeAt(index), reason: reason, source: source);
    if (outcome == ChangeOutcome.committed || outcome == ChangeOutcome.overridden) select(null);
    return outcome;
  }

  /// Removes the first token labelled [label] (an agent's `remove`).
  ChangeOutcome removeLabelled(String label, {ChangeSource source = ChangeSource.agent}) {
    final current = tokens.peek();
    for (var i = 0; i < current.length; i++) {
      if (labelOf(current[i]) == label) {
        return removeAt(i, reason: TokenInputChangeReason.imperative, source: source);
      }
    }
    throw AgentCallError('no token "$label" in [${[for (final t in current) labelOf(t)].join(', ')}]');
  }
}
