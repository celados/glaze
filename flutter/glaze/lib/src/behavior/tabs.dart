import 'package:rill/rill.dart';

import 'agent.dart';
import 'change.dart';
import 'roving_order.dart';

/// Why a tabs value changed (UI SDK `TabsValueChangeReason`, the part that
/// has a meaning off the web: no find-in-page, no removable tabs).
enum TabsChangeReason implements ChangeReason {
  /// A press, Enter or Space on a tab.
  itemPress('item-press'),

  /// Arrows, Home or End moved focus and (automatic activation) selected.
  listNavigation('list-navigation'),

  /// A controller call from code or an agent.
  imperative('imperative');

  const TabsChangeReason(this.vocabulary);
  @override
  final String vocabulary;
  @override
  bool get isDismissal => false;
}

/// Whether the arrows select the tab they move to (UI SDK `activation`).
enum TabsActivation {
  /// Focus moves with the arrows and selects at once.
  automatic,

  /// Focus moves with the arrows; Enter, Space or a press selects.
  manual,
}

/// One tab as the behavior sees it: a value, the text an agent names it by,
/// and whether it can be reached.
final class TabsItem<T> {
  const TabsItem(this.value, this.label, {this.disabled});
  final T value;
  final String label;
  final Readable<bool>? disabled;

  @override
  bool operator ==(Object other) =>
      other is TabsItem<T> && other.value == value && other.label == label && identical(other.disabled, disabled);

  @override
  int get hashCode => Object.hash(value, label, disabled);
}

bool _sameItems<T>(List<TabsItem<T>> a, List<TabsItem<T>> b) {
  if (identical(a, b)) return true;
  if (a.length != b.length) return false;
  for (var i = 0; i < a.length; i++) {
    if (a[i] != b[i]) return false;
  }
  return true;
}

/// What tabs are configured with; a raw widget owns it as a rill
/// `WidgetInput` and syncs it when its widget changes.
final class TabsInputs<T> {
  const TabsInputs({
    required this.items,
    this.value,
    this.onValueChange,
    this.activation = TabsActivation.automatic,
    this.loop = true,
  });

  final List<TabsItem<T>> items;

  /// The controlled value; null keeps the controller's own (uncontrolled, seeded by `initial`).
  /// Controlled: read, never written (a signal or a computed). The app writes its own
  /// source in the change callback: `value: s, onValueChange: (v, _) => s.value = v`.
  final Readable<T?>? value;
  final GlazeChangeCallback<T?, TabsChangeReason>? onValueChange;
  final TabsActivation activation;
  final bool loop;

  @override
  bool operator ==(Object other) =>
      other is TabsInputs<T> &&
      _sameItems(other.items, items) &&
      identical(other.value, value) &&
      other.onValueChange == onValueChange &&
      other.activation == activation &&
      other.loop == loop;

  @override
  int get hashCode => Object.hash(Object.hashAll(items), value, activation, loop);
}

/// The per-tab state a builder paints from.
final class TabState {
  const TabState({required this.selected, required this.disabled, required this.tabStop});
  final Readable<bool> selected;
  final Readable<bool> disabled;

  /// The tab holds the Tab stop. Changes only for the two tabs the stop leaves
  /// and lands on, so a selection rebuilds those and not the whole list.
  final Readable<bool> tabStop;
}

/// A tab list's behavior (UI SDK Tabs): the selected value through the
/// change funnel, the Tab stop, roving order and activation. Pure Dart; a raw
/// widget connects it to focus nodes and keys.
final class TabsController<T> {
  /// [initial] seeds the controller's own value, used while the inputs carry
  /// no value signal (UI SDK `defaultValue`).
  TabsController({required this._inputs, T? initial}) : _own = signal<T?>(initial, name: 'tabs.value') {
    selected;
    tabStop;
    selectedItem;
  }

  final Readable<TabsInputs<T>> _inputs;

  /// What an agent may do with tabs (behavior-layer.md §9): `select` a tab
  /// by its label.
  static List<AgentAction<TabsController<T>>> agentActions<T>() => [
    AgentAction(
      id: 'select',
      label: 'Select',
      arguments: const [AgentArgument('label', description: "The tab's label.")],
      invoke: (c, call) => c.selectLabel(call.arg<String>('label'), source: call.source),
    ),
  ];

  final Signal<T?> _own;
  late final ChangeFunnel<T?, TabsChangeReason> _funnel = ChangeFunnel(_own);

  TabsInputs<T> get _in => _inputs.peek();

  /// The selected tab's index, or null (reactive).
  late final Computed<int?> selected = computed(() {
    final inputs = _inputs.value;
    final v = (inputs.value ?? _own).value;
    if (v == null) return null;
    final i = inputs.items.indexWhere((t) => t.value == v);
    return i < 0 ? null : i;
  }, name: 'tabs.selected');

  /// The selected tab (reactive).
  late final Computed<TabsItem<T>?> selectedItem = computed(() {
    final i = selected.value;
    final items = _inputs.value.items;
    return i == null || i >= items.length ? null : items[i];
  }, name: 'tabs.selectedItem');

  /// The tab that holds the Tab stop: the selected one if enabled, else the
  /// first enabled one; null for none (reactive).
  late final Computed<int?> tabStop = computed(() {
    final items = _inputs.value.items;
    final s = selected.value;
    if (s != null && s < items.length && !(items[s].disabled?.value ?? false)) return s;
    for (var i = 0; i < items.length; i++) {
      if (!(items[i].disabled?.value ?? false)) return i;
    }
    return null;
  }, name: 'tabs.tabStop');

  /// The tabs now (not reactive).
  List<TabsItem<T>> get items => _in.items;

  /// Whether arrows wrap, now.
  bool get loop => _in.loop;

  /// Whether the arrows select, now.
  TabsActivation get activation => _in.activation;

  /// Whether tab [i] can be reached now (not reactive).
  bool isEnabled(int i) => i >= 0 && i < items.length && !(items[i].disabled?.peek() ?? false);

  /// Enabled tabs in order: where arrows, Home and End go.
  RovingOrder get order => RovingOrder(count: items.length, isEnabled: isEnabled);

  /// The state of tab [index]. Creates fresh readables: call it once per tab
  /// widget (outside build), not per frame.
  TabState stateOf(int index) => TabState(
    selected: computed(() => selected.value == index, name: 'tabs.tab.selected'),
    disabled: computed(() {
      final items = _inputs.value.items;
      return index >= items.length || (items[index].disabled?.value ?? false);
    }, name: 'tabs.tab.disabled'),
    tabStop: computed(() => tabStop.value == index, name: 'tabs.tab.tabStop'),
  );

  /// Asks for a value through the funnel.
  ChangeOutcome requestValue(
    T? next, {
    TabsChangeReason reason = TabsChangeReason.imperative,
    ChangeSource source = ChangeSource.programmatic,
  }) {
    _funnel
      ..controlled = _in.value
      ..onChange = _in.onValueChange;
    return _funnel.request(next, reason: reason, source: source);
  }

  /// A press, Enter or Space on tab [index].
  ChangeOutcome press(int index, {ChangeSource source = ChangeSource.mouse}) {
    if (!isEnabled(index)) return ChangeOutcome.canceled;
    return requestValue(items[index].value, reason: TabsChangeReason.itemPress, source: source);
  }

  /// Focus moved to tab [index] by keys: selects it under automatic
  /// activation.
  void moved(int index, {ChangeSource source = ChangeSource.keyboard}) {
    if (_in.activation != TabsActivation.automatic || !isEnabled(index)) return;
    requestValue(items[index].value, reason: TabsChangeReason.listNavigation, source: source);
  }

  /// Selects the tab labelled [label] through the funnel (an agent's
  /// `select`).
  ChangeOutcome selectLabel(String label, {ChangeSource source = ChangeSource.agent}) {
    for (var i = 0; i < items.length; i++) {
      if (items[i].label != label) continue;
      if (!isEnabled(i)) throw AgentCallError('"$label" is disabled');
      return requestValue(items[i].value, reason: TabsChangeReason.imperative, source: source);
    }
    throw AgentCallError('no tab "$label" in [${[for (final t in items) t.label].join(', ')}]');
  }
}
