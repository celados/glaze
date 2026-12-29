import 'package:rill/rill.dart';

import 'agent.dart';
import 'change.dart';
import 'roving_order.dart';

/// Why a segmented control's value changed (UI SDK
/// `SegmentedControlValueChangeReason`; form reset and restore are web only).
enum SegmentedControlChangeReason implements ChangeReason {
  /// A press or Space on an item.
  itemPress('item-press'),

  /// Arrows, Home or End moved to an item and checked it.
  listNavigation('list-navigation'),

  /// A controller call from code or an agent.
  imperative('imperative');

  const SegmentedControlChangeReason(this.vocabulary);
  @override
  final String vocabulary;
  @override
  bool get isDismissal => false;
}

/// One item as the behavior sees it.
final class SegmentedItem<T> {
  const SegmentedItem(this.value, this.label, {this.disabled = false});
  final T value;
  final String label;
  final bool disabled;

  @override
  bool operator ==(Object other) =>
      other is SegmentedItem<T> && other.value == value && other.label == label && other.disabled == disabled;

  @override
  int get hashCode => Object.hash(value, label, disabled);
}

bool _sameItems<T>(List<SegmentedItem<T>> a, List<SegmentedItem<T>> b) {
  if (identical(a, b)) return true;
  if (a.length != b.length) return false;
  for (var i = 0; i < a.length; i++) {
    if (a[i] != b[i]) return false;
  }
  return true;
}

/// What a segmented control is configured with; a raw widget owns it as a
/// rill `WidgetInput`.
final class SegmentedControlInputs<T> {
  const SegmentedControlInputs({required this.items, this.value, this.onValueChange, this.disabled, this.loop = true});

  final List<SegmentedItem<T>> items;

  /// The controlled value; null keeps the controller's own (uncontrolled, seeded by `initial`).
  /// Controlled: read, never written (a signal or a computed). The app writes its own
  /// source in the change callback: `value: s, onValueChange: (v, _) => s.value = v`.
  final Readable<T?>? value;
  final GlazeChangeCallback<T?, SegmentedControlChangeReason>? onValueChange;

  /// Disables every item.
  final Readable<bool>? disabled;
  final bool loop;

  @override
  bool operator ==(Object other) =>
      other is SegmentedControlInputs<T> &&
      _sameItems(other.items, items) &&
      identical(other.value, value) &&
      other.onValueChange == onValueChange &&
      identical(other.disabled, disabled) &&
      other.loop == loop;

  @override
  int get hashCode => Object.hash(Object.hashAll(items), value, disabled, loop);
}

/// A segmented control's behavior (UI SDK Segmented control, a radio group
/// whose arrows check): the checked value through the change funnel, the Tab
/// stop and roving order. Pure Dart.
final class SegmentedControlController<T> {
  /// [initial] seeds the controller's own value, used while the inputs carry
  /// no value signal (UI SDK `defaultValue`).
  SegmentedControlController({required this._inputs, T? initial})
    : _own = signal<T?>(initial, name: 'segmented.value') {
    selected;
    tabStop;
    disabled;
  }

  final Readable<SegmentedControlInputs<T>> _inputs;

  /// What an agent may do with a segmented control (behavior-layer.md §9):
  /// `select` an item by its label.
  static List<AgentAction<SegmentedControlController<T>>> agentActions<T>() => [
    AgentAction(
      id: 'select',
      label: 'Select',
      arguments: const [AgentArgument('label', description: "The item's label.")],
      invoke: (c, call) => c.selectLabel(call.arg<String>('label'), source: call.source),
    ),
  ];

  final Signal<T?> _own;
  late final ChangeFunnel<T?, SegmentedControlChangeReason> _funnel = ChangeFunnel(_own);

  SegmentedControlInputs<T> get _in => _inputs.peek();

  /// The checked item's index, or null (reactive).
  late final Computed<int?> selected = computed(() {
    final inputs = _inputs.value;
    final v = (inputs.value ?? _own).value;
    if (v == null) return null;
    final i = inputs.items.indexWhere((s) => s.value == v);
    return i < 0 ? null : i;
  }, name: 'segmented.selected');

  /// Whether the whole control is inert (reactive).
  late final Computed<bool> disabled = computed(() => _inputs.value.disabled?.value ?? false, name: 'segmented.off');

  /// The item that holds the Tab stop: the checked one if enabled, else the
  /// first enabled one; null for none (reactive).
  late final Computed<int?> tabStop = computed(() {
    if (disabled.value) return null;
    final items = _inputs.value.items;
    final s = selected.value;
    if (s != null && s < items.length && !items[s].disabled) return s;
    final first = items.indexWhere((x) => !x.disabled);
    return first < 0 ? null : first;
  }, name: 'segmented.tabStop');

  /// The items now (not reactive).
  List<SegmentedItem<T>> get items => _in.items;

  /// Whether arrows wrap, now.
  bool get loop => _in.loop;

  /// Whether item [i] can be reached now (not reactive).
  bool isEnabled(int i) => i >= 0 && i < items.length && !(_in.disabled?.peek() ?? false) && !items[i].disabled;

  /// Enabled items in order.
  RovingOrder get order => RovingOrder(count: items.length, isEnabled: isEnabled);

  /// Whether item [index] is inert (reactive): its own flag or the control's.
  /// Creates a readable: call it once per item widget, not per frame.
  Readable<bool> disabledOf(int index) => computed(() {
    final items = _inputs.value.items;
    return disabled.value || index >= items.length || items[index].disabled;
  }, name: 'segmented.item.off');

  /// Whether item [index] is checked (reactive). Creates a readable: call it
  /// once per item widget, not per frame.
  Readable<bool> checkedOf(int index) => computed(() => selected.value == index, name: 'segmented.item.on');

  /// Whether item [index] holds the Tab stop (reactive). Changes only for the
  /// two items the stop leaves and lands on. Creates a readable: call it once
  /// per item widget, not per frame.
  Readable<bool> tabStopOf(int index) => computed(() => tabStop.value == index, name: 'segmented.item.tabStop');

  /// Asks for a value through the funnel.
  ChangeOutcome requestValue(
    T? next, {
    SegmentedControlChangeReason reason = SegmentedControlChangeReason.imperative,
    ChangeSource source = ChangeSource.programmatic,
  }) {
    _funnel
      ..controlled = _in.value
      ..onChange = _in.onValueChange;
    return _funnel.request(next, reason: reason, source: source);
  }

  /// A press or Space on item [index].
  ChangeOutcome press(int index, {ChangeSource source = ChangeSource.mouse}) {
    if (!isEnabled(index)) return ChangeOutcome.canceled;
    return requestValue(items[index].value, reason: SegmentedControlChangeReason.itemPress, source: source);
  }

  /// Focus moved to item [index] by keys: checks it.
  void moved(int index, {ChangeSource source = ChangeSource.keyboard}) {
    if (!isEnabled(index)) return;
    requestValue(items[index].value, reason: SegmentedControlChangeReason.listNavigation, source: source);
  }

  /// Checks the item labelled [label] through the funnel (an agent's
  /// `select`).
  ChangeOutcome selectLabel(String label, {ChangeSource source = ChangeSource.agent}) {
    if (_in.disabled?.peek() ?? false) throw AgentCallError('the control is disabled');
    for (var i = 0; i < items.length; i++) {
      if (items[i].label != label) continue;
      if (items[i].disabled) throw AgentCallError('"$label" is disabled');
      return requestValue(items[i].value, reason: SegmentedControlChangeReason.imperative, source: source);
    }
    throw AgentCallError('no item "$label" in [${[for (final s in items) s.label].join(', ')}]');
  }
}
