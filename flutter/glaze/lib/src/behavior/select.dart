import 'package:rill/rill.dart';

import 'agent.dart';
import 'change.dart';
import 'listbox.dart';

/// Why a select opened or closed.
enum SelectOpenReason implements ChangeReason {
  /// A press, Enter, Space or an arrow on the trigger.
  triggerPress('trigger-press', false),

  /// An option was chosen, which closes the list.
  itemPress('item-press', false),

  /// Escape.
  escapeKey('escape-key', true),

  /// A press outside the trigger and the list.
  outsidePress('outside-press', true),

  /// A controller call from code.
  imperative('imperative', false);

  const SelectOpenReason(this.vocabulary, this.isDismissal);
  @override
  final String vocabulary;
  @override
  final bool isDismissal;
}

/// Everything a select is configured with; a raw widget owns it as a rill
/// `WidgetInput` and syncs it when its widget changes.
final class SelectInputs<T> {
  const SelectInputs({
    required this.options,
    this.value,
    this.onValueChange,
    this.open,
    this.onOpenChange,
    this.disabled,
  });

  final List<ListboxOption<T>> options;
  final Readable<T?>? value;
  final GlazeChangeCallback<T?, ListboxChangeReason>? onValueChange;
  final Readable<bool>? open;
  final GlazeChangeCallback<bool, SelectOpenReason>? onOpenChange;
  final Readable<bool>? disabled;

  @override
  bool operator ==(Object other) =>
      other is SelectInputs<T> &&
      ListboxInputs<T>(options: other.options) == ListboxInputs<T>(options: options) &&
      identical(other.value, value) &&
      other.onValueChange == onValueChange &&
      identical(other.open, open) &&
      other.onOpenChange == onOpenChange &&
      identical(other.disabled, disabled);

  @override
  int get hashCode => Object.hash(Object.hashAll(options), value, open, disabled);
}

/// A select's behavior (UI SDK Select): a single-choice [listbox] that
/// browses (manual activation) and closes on a choice, and the open state,
/// both through the change funnel.
final class SelectController<T> {
  SelectController({required this._inputs, T? defaultValue, bool defaultOpen = false})
    : _ownOpen = signal(defaultOpen, name: 'select.open') {
    listbox = ListboxController<T>(inputs: _listInputs, multiple: false, defaultValue: defaultValue);
    open;
    chosen;
    chosenLabel;
  }

  final Readable<SelectInputs<T>> _inputs;

  /// What an agent may do with a select (behavior-layer.md §9).
  static List<AgentAction<SelectController<T>>> agentActions<T>() => [
    AgentAction(
      id: 'open',
      label: 'Open',
      enabled: (c) => !c.open.peek(),
      invoke: (c, call) => c.requestOpen(true, reason: SelectOpenReason.imperative, source: call.source),
    ),
    AgentAction(
      id: 'close',
      label: 'Close',
      enabled: (c) => c.open.peek(),
      invoke: (c, call) => c.requestOpen(false, reason: SelectOpenReason.imperative, source: call.source),
    ),
    AgentAction(
      id: 'select',
      label: 'Select',
      arguments: const [AgentArgument('label', description: "The option's label.")],
      invoke: (c, call) => c.listbox.chooseLabel(call.arg<String>('label'), source: call.source),
    ),
  ];
  final Signal<bool> _ownOpen;
  late final ChangeFunnel<bool, SelectOpenReason> _open = ChangeFunnel(_ownOpen);

  late final Computed<ListboxInputs<T>> _listInputs = computed(() {
    final i = _inputs.value;
    return ListboxInputs<T>(
      options: i.options,
      value: i.value,
      onValueChange: i.onValueChange,
      onActivate: _activated,
      activation: ListboxActivation.manual,
      disabled: i.disabled,
    );
  }, name: 'select.listInputs');

  // A tear-off, so equal select inputs give equal list inputs.
  void _activated(T _, ChangeSource source) => requestOpen(false, reason: SelectOpenReason.itemPress, source: source);

  /// The list's behavior: value, highlight, typeahead.
  late final ListboxController<T> listbox;

  /// Whether the list is open (reactive).
  late final Computed<bool> open = computed(() => (_inputs.value.open ?? _ownOpen).value, name: 'select.open');

  /// The chosen option, or null (reactive): what the trigger shows.
  late final Computed<ListboxOption<T>?> chosen = computed(() {
    final values = listbox.selected.value;
    if (values.isEmpty) return null;
    final v = values.first;
    for (final o in _inputs.value.options) {
      if (o.value == v) return o;
    }
    return null;
  }, name: 'select.chosen');

  /// The chosen option's label (the trigger's announced value).
  late final Computed<String?> chosenLabel = computed(() => chosen.value?.label, name: 'select.chosenLabel');

  /// The options now (not reactive).
  List<ListboxOption<T>> get options => _inputs.peek().options;

  /// The open state's signal now (the popup presents it).
  Readable<bool> get openSignal => _inputs.peek().open ?? _ownOpen;

  bool get _disabled => _inputs.peek().disabled?.peek() ?? false;

  /// Asks to open or close.
  ChangeOutcome requestOpen(
    bool next, {
    SelectOpenReason reason = SelectOpenReason.imperative,
    ChangeSource source = ChangeSource.programmatic,
  }) {
    if (next && _disabled) return ChangeOutcome.canceled;
    _open
      ..controlled = _inputs.peek().open
      ..onChange = _inputs.peek().onOpenChange;
    return _open.request(next, reason: reason, source: source);
  }

  /// A press on the trigger: toggles.
  ChangeOutcome toggle({ChangeSource source = ChangeSource.mouse}) =>
      requestOpen(!openSignal.peek(), reason: SelectOpenReason.triggerPress, source: source);

  void dispose() => listbox.dispose();
}
