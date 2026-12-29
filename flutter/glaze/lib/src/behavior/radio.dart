import 'package:rill/rill.dart';

import 'agent.dart';
import 'change.dart';

/// Why a radio group's value changed (UI SDK `RadioGroupValueChangeReason`,
/// the part Glaze implements; `reset` and `restore` belong to forms).
enum RadioChangeReason implements ChangeReason {
  /// A press on a row, or Space on the focused radio.
  itemPress('item-press'),

  /// An arrow key, Home or End moved focus, and the radio that took it was
  /// checked.
  listNavigation('list-navigation'),

  /// A controller call from code or an agent.
  imperative('imperative');

  const RadioChangeReason(this.vocabulary);
  @override
  final String vocabulary;
  @override
  bool get isDismissal => false;
}

/// One radio as the behavior sees it: the value it checks, the text an agent
/// finds it by, and whether it can be reached.
final class RadioOption<T> {
  const RadioOption(this.value, this.label, {this.description, this.disabled});
  final T value;
  final String label;

  /// A second line; it joins the label in the radio's accessible name.
  final String? description;
  final Readable<bool>? disabled;

  /// The radio's accessible name: the label, then the description.
  String get name => description == null ? label : '$label, $description';

  @override
  bool operator ==(Object other) =>
      other is RadioOption<T> &&
      other.value == value &&
      other.label == label &&
      other.description == description &&
      identical(other.disabled, disabled);

  @override
  int get hashCode => Object.hash(value, label, description, disabled);
}

/// What a radio group is configured with; a raw widget owns it as a rill
/// `WidgetInput`.
final class RadioGroupInputs<T> {
  const RadioGroupInputs({required this.options, this.value, this.onValueChange, this.disabled, this.loop = true});

  final List<RadioOption<T>> options;
  final Readable<T?>? value;
  final GlazeChangeCallback<T?, RadioChangeReason>? onValueChange;
  final Readable<bool>? disabled;
  final bool loop;

  @override
  bool operator ==(Object other) {
    if (other is! RadioGroupInputs<T> ||
        !identical(other.value, value) ||
        other.onValueChange != onValueChange ||
        !identical(other.disabled, disabled) ||
        other.loop != loop ||
        other.options.length != options.length) {
      return false;
    }
    for (var i = 0; i < options.length; i++) {
      if (other.options[i] != options[i]) return false;
    }
    return true;
  }

  @override
  int get hashCode => Object.hash(Object.hashAll(options), value, onValueChange, disabled, loop);
}

/// A radio group's behavior (UI SDK Radio group): the checked value through
/// the change funnel, the Tab stop (the checked radio, else the first
/// enabled one) and the per-radio state a row paints from. Arrows check the
/// radio that takes focus (`list-navigation`); disabled radios are skipped
/// and never checked. A write to the app's own source is followed and never
/// calls the change callback.
final class RadioGroupController<T> {
  RadioGroupController({required this._inputs, T? initial}) : _own = signal<T?>(initial, name: 'radio.value') {
    value;
    selectedIndex;
  }

  final Readable<RadioGroupInputs<T>> _inputs;
  final Signal<T?> _own;
  late final ChangeFunnel<T?, RadioChangeReason> _funnel = ChangeFunnel(_own);
  final _off = <int, Computed<bool>>{};
  final _checked = <int, Computed<bool>>{};
  final _stop = <int, Computed<bool>>{};

  /// What an agent may do with a radio group (behavior-layer.md §9):
  /// `select` checks the radio labelled so.
  static List<AgentAction<RadioGroupController<T>>> agentActions<T>() => [
    AgentAction(
      id: 'select',
      label: 'Select',
      arguments: const [AgentArgument('label', description: "The radio's label.")],
      invoke: (c, call) => c.chooseLabel(call.arg<String>('label'), source: call.source),
    ),
  ];

  /// The radios, in order (not reactive).
  List<RadioOption<T>> get options => _inputs.peek().options;

  /// The checked value (reactive); null when none is.
  late final Computed<T?> value = computed(() => (_inputs.value.value ?? _own).value, name: 'radio.valueState');

  /// The checked radio's position, or null.
  late final Computed<int?> selectedIndex = computed(() {
    final v = value.value;
    if (v == null) return null;
    final i = _inputs.value.options.indexWhere((o) => o.value == v);
    return i < 0 ? null : i;
  }, name: 'radio.selected');

  /// Whether radio [i] cannot be reached or checked (the group's `disabled`
  /// or its own).
  Readable<bool> disabledAt(int i) => _off[i] ??= computed(() {
    final inputs = _inputs.value;
    if (i >= inputs.options.length) return true;
    return (inputs.disabled?.value ?? false) || (inputs.options[i].disabled?.value ?? false);
  }, name: 'radio.off$i');

  /// Whether radio [i] is checked.
  Readable<bool> checkedAt(int i) => _checked[i] ??= computed(() => selectedIndex.value == i, name: 'radio.checked$i');

  /// Whether radio [i] holds the Tab stop. Changes only for the two radios the
  /// stop leaves and lands on.
  Readable<bool> tabStopAt(int i) => _stop[i] ??= computed(() => tabStop.value == i, name: 'radio.stop$i');

  /// The radio that holds the Tab stop: the checked enabled one, else the
  /// first enabled one; null when none can be reached.
  late final Computed<int?> tabStop = computed(() {
    final count = _inputs.value.options.length;
    final s = selectedIndex.value;
    if (s != null && !disabledAt(s).value) return s;
    for (var i = 0; i < count; i++) {
      if (!disabledAt(i).value) return i;
    }
    return null;
  }, name: 'radio.tabStop');

  /// Whether arrows wrap (UI SDK `loop`).
  bool get loop => _inputs.peek().loop;

  /// Whether radio [i] can take focus or be checked now (not reactive).
  bool isEnabled(int i) => !disabledAt(i).peek();

  /// Asks to check [next]. A radio that is not in the group or is disabled
  /// writes nothing.
  ChangeOutcome requestValue(
    T? next, {
    RadioChangeReason reason = RadioChangeReason.imperative,
    ChangeSource source = ChangeSource.programmatic,
  }) {
    final inputs = _inputs.peek();
    if (next != null) {
      final i = inputs.options.indexWhere((o) => o.value == next);
      if (i < 0 || !isEnabled(i)) return ChangeOutcome.canceled;
    }
    _funnel
      ..controlled = inputs.value
      ..onChange = inputs.onValueChange;
    return _funnel.request(next, reason: reason, source: source);
  }

  /// Asks to check the radio at [i] (a press, an arrow).
  ChangeOutcome requestIndex(int i, {required RadioChangeReason reason, required ChangeSource source}) {
    final options = _inputs.peek().options;
    if (i < 0 || i >= options.length) return ChangeOutcome.canceled;
    return requestValue(options[i].value, reason: reason, source: source);
  }

  /// Checks the radio labelled [label] through the funnel (an agent's
  /// `select`).
  ChangeOutcome chooseLabel(String label, {ChangeSource source = ChangeSource.agent}) {
    final options = _inputs.peek().options;
    for (var i = 0; i < options.length; i++) {
      if (options[i].label != label) continue;
      if (!isEnabled(i)) throw AgentCallError('"$label" is disabled');
      return requestValue(options[i].value, reason: RadioChangeReason.imperative, source: source);
    }
    throw AgentCallError('no radio "$label" in [${[for (final o in options) o.label].join(', ')}]');
  }
}
