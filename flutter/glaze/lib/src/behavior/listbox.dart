import 'package:rill/rill.dart';

import 'agent.dart';
import 'change.dart';
import 'roving_order.dart';
import 'selection.dart';
import 'typeahead.dart';

/// Why a listbox's value changed.
enum ListboxChangeReason implements ChangeReason {
  /// A press, Enter or Space chose an option.
  itemPress('item-press'),

  /// Arrows, Home, End or typing moved the selection, or Ctrl or ⌘ with A
  /// chose every option.
  listNavigation('list-navigation'),

  /// A controller call from code (an agent's, a test's).
  imperative('imperative');

  const ListboxChangeReason(this.vocabulary);
  @override
  final String vocabulary;
  @override
  bool get isDismissal => false;
}

/// Whether selection follows focus (UI SDK `activation`).
enum ListboxActivation {
  /// Moving focus (arrows, Home, End, typing) selects.
  automatic,

  /// Moving focus only browses; Space, Enter or a press chooses.
  manual,
}

/// One option as the behavior sees it: a value, the text typeahead finds,
/// and whether it can be reached.
final class ListboxOption<T> {
  const ListboxOption(this.value, this.label, {this.disabled});
  final T value;
  final String label;
  final Readable<bool>? disabled;

  @override
  bool operator ==(Object other) =>
      other is ListboxOption<T> && other.value == value && other.label == label && identical(other.disabled, disabled);

  @override
  int get hashCode => Object.hash(value, label, disabled);
}

bool _sameOptions<T>(List<ListboxOption<T>> a, List<ListboxOption<T>> b) {
  if (identical(a, b)) return true;
  if (a.length != b.length) return false;
  for (var i = 0; i < a.length; i++) {
    if (a[i] != b[i]) return false;
  }
  return true;
}

/// Everything a listbox is configured with. A raw widget owns it as a rill
/// `WidgetInput` and syncs it in `didUpdateWidget`; the controller reads it
/// at event time and through its computeds, so what it derives (the Tab stop,
/// an option's disabled state) is current in the same frame. Equal inputs
/// (the same options and signals, callbacks equal by `==`) do not propagate.
final class ListboxInputs<T> {
  const ListboxInputs({
    required this.options,
    this.value,
    this.onValueChange,
    this.values,
    this.onValuesChange,
    this.onActivate,
    this.activation = ListboxActivation.automatic,
    this.deselectable = false,
    this.loop = true,
    this.disabled,
    this.readOnly,
  });

  /// Options in order (groups flattened).
  final List<ListboxOption<T>> options;

  /// Single choice, controlled: read, never written; the app writes its own
  /// source in [onValueChange]. Null: the controller owns the choice
  /// (starting at the controller's `defaultValue`).
  final Readable<T?>? value;
  final GlazeChangeCallback<T?, ListboxChangeReason>? onValueChange;

  /// Several choices, controlled: read, never written; the app writes its
  /// own source in [onValuesChange]. Null: the controller owns the set
  /// (starting at the controller's `defaultValues`). UI SDK names both
  /// `value`; Glaze keeps two typed params.
  final Readable<Set<T>>? values;
  final GlazeChangeCallback<Set<T>, ListboxChangeReason>? onValuesChange;

  /// A press, Enter or Space activated an option of a single-choice list,
  /// even the chosen one, after its change was asked for (a select closes).
  final void Function(T value, ChangeSource source)? onActivate;
  final ListboxActivation activation;
  final bool deselectable;
  final bool loop;
  final Readable<bool>? disabled;
  final Readable<bool>? readOnly;

  @override
  bool operator ==(Object other) =>
      other is ListboxInputs<T> &&
      _sameOptions(other.options, options) &&
      identical(other.value, value) &&
      other.onValueChange == onValueChange &&
      identical(other.values, values) &&
      other.onValuesChange == onValuesChange &&
      other.onActivate == onActivate &&
      other.activation == activation &&
      other.deselectable == deselectable &&
      other.loop == loop &&
      identical(other.disabled, disabled) &&
      identical(other.readOnly, readOnly);

  @override
  int get hashCode => Object.hash(Object.hashAll(options), value, values, activation, deselectable, loop);
}

/// The per-option state a builder paints from.
final class OptionState {
  const OptionState({required this.selected, required this.highlighted, required this.disabled, required this.tabStop});
  final Readable<bool> selected;

  /// The option holds the list's focus.
  final Readable<bool> highlighted;
  final Readable<bool> disabled;

  /// The option holds the list's Tab stop. Changes only for the two options
  /// the stop leaves and lands on, so a selection rebuilds those and not the
  /// whole list.
  final Readable<bool> tabStop;
}

/// Modifier keys held during a press or a key.
typedef ListboxModifiers = ({bool shift, bool command});

const ListboxModifiers _none = (shift: false, command: false);

typedef _Why = (ListboxChangeReason, ChangeSource);

bool _setEquals<T>(Set<T> a, Set<T> b) => a.length == b.length && a.containsAll(b);

/// A listbox's behavior (UI SDK Listbox, without the DOM): the selection
/// model, focus order, typeahead and the change funnel. Pure Dart; a raw
/// widget connects it to focus nodes and keys.
///
/// Every user or agent change goes through one [ChangeFunnel] per key
/// (`value` or `values`), in one rill batch with the anchor and highlight it
/// moves. A write to the caller's signal is followed through the readables
/// and never calls the change callback.
final class ListboxController<T> {
  ListboxController({required this._inputs, required this.multiple, T? defaultValue, Set<T> defaultValues = const {}})
    : _ownValue = signal<T?>(defaultValue, name: 'listbox.value'),
      _ownValues = signal<Set<T>>({...defaultValues}, name: 'listbox.values') {
    // Created now, not on a first read inside another computation.
    selected;
    _selectedList;
    tabStop;
    disabled;
    _selection = SelectionModel<T, _Why>(
      selection: _selectedList,
      set: _set,
      order: () => [for (final o in _options) o.value],
      multiple: () => multiple,
      selectable: (k) {
        final i = _indexOf(k);
        return i >= 0 && !_off(i);
      },
    );
    _selection.anchorState;
  }

  final Readable<ListboxInputs<T>> _inputs;

  /// What an agent may do with a listbox (behavior-layer.md §9): `select`
  /// chooses an option by label (a single list) or adds it (a multiple
  /// one); `deselect` removes it; `clear` empties the choice.
  static List<AgentAction<ListboxController<T>>> agentActions<T>() => [
    AgentAction(
      id: 'select',
      label: 'Select',
      arguments: const [AgentArgument('label', description: "The option's label.")],
      invoke: (c, call) => c.chooseLabel(call.arg<String>('label'), source: call.source),
    ),
    AgentAction(
      id: 'deselect',
      label: 'Deselect',
      arguments: const [AgentArgument('label', description: "The option's label.")],
      enabled: (c) => c.multiple,
      invoke: (c, call) {
        final v = c._byLabel(call.arg<String>('label'));
        return c.requestValues({...c.selected.peek()}..remove(v), source: call.source);
      },
    ),
    AgentAction(
      id: 'clear',
      label: 'Clear',
      invoke: (c, call) =>
          c.multiple ? c.requestValues(<T>{}, source: call.source) : c.requestValue(null, source: call.source),
    ),
  ];

  T _byLabel(String label) {
    for (final o in _options) {
      if (o.label == label) {
        if (o.disabled?.peek() ?? false) throw AgentCallError('"$label" is disabled');
        return o.value;
      }
    }
    throw AgentCallError('no option "$label" in [${[for (final o in _options) o.label].join(', ')}]');
  }

  /// Chooses the option labelled [label] through the funnel (an agent's
  /// `select`): the value of a single list, added to a multiple one.
  ChangeOutcome chooseLabel(String label, {ChangeSource source = ChangeSource.agent}) {
    if (_locked) throw AgentCallError('the list is disabled or read-only');
    final v = _byLabel(label);
    return multiple
        ? requestValues({...selected.peek(), v}, reason: ListboxChangeReason.itemPress, source: source)
        : requestValue(v, reason: ListboxChangeReason.itemPress, source: source);
  }

  /// Whether the value is a set (fixed for the controller's life).
  final bool multiple;

  final Signal<T?> _ownValue;
  final Signal<Set<T>> _ownValues;
  late final ChangeFunnel<T?, ListboxChangeReason> _single = ChangeFunnel(_ownValue);
  late final ChangeFunnel<Set<T>, ListboxChangeReason> _many = ChangeFunnel(_ownValues, equals: _setEquals);
  late final SelectionModel<T, _Why> _selection;
  final Typeahead _typeahead = Typeahead();
  final Signal<(T,)?> _highlighted = signal<(T,)?>(null, name: 'listbox.highlighted');

  /// The chosen values (reactive).
  late final Computed<Set<T>> selected = computed(
    () {
      final inputs = _inputs.value;
      if (multiple) return (inputs.values ?? _ownValues).value;
      final v = (inputs.value ?? _ownValue).value;
      return v == null ? <T>{} : {v};
    },
    name: 'listbox.selected',
    equals: (a, b) => _setEquals(a, b),
  );

  // The selection as keys for the selection model (multiple: the set's
  // order).
  late final Computed<List<T>> _selectedList = computed(() => selected.value.toList(), name: 'listbox.selectedList');

  /// The option that holds the Tab stop: the first chosen enabled one, else
  /// the first enabled one; -1 for none.
  late final Computed<int> tabStop = computed(() {
    final inputs = _inputs.value;
    final listOff = inputs.disabled?.value ?? false;
    final chosen = selected.value;
    final options = inputs.options;
    var first = -1;
    for (var i = 0; i < options.length; i++) {
      if (listOff || (options[i].disabled?.value ?? false)) continue;
      if (chosen.contains(options[i].value)) return i;
      if (first < 0) first = i;
    }
    return first;
  }, name: 'listbox.tabStop');

  /// Whether the list is inert.
  late final Computed<bool> disabled = computed(() => _inputs.value.disabled?.value ?? false, name: 'listbox.disabled');

  /// Where Shift ranges start (reactive), committed with the selection.
  Readable<RangeAnchor<T>?> get anchor => _selection.anchorState;

  /// The highlighted option's value, if any (reactive).
  Readable<(T,)?> get highlighted => _highlighted;

  ListboxInputs<T> get _in => _inputs.peek();

  /// The options now (not reactive).
  List<ListboxOption<T>> get options => _in.options;
  List<ListboxOption<T>> get _options => _in.options;
  int _indexOf(T v) => _options.indexWhere((o) => o.value == v);
  bool get _locked => (_in.disabled?.peek() ?? false) || (_in.readOnly?.peek() ?? false);
  bool _off(int i) => (_in.disabled?.peek() ?? false) || (_options[i].disabled?.peek() ?? false);
  RovingOrder get _order => RovingOrder(count: _options.length, isEnabled: (i) => !_off(i));

  /// Asks for a single value through the funnel (an agent, a test, a
  /// custom part). Not in batch with any behavior state.
  ChangeOutcome requestValue(
    T? next, {
    ListboxChangeReason reason = ListboxChangeReason.imperative,
    ChangeSource source = ChangeSource.programmatic,
  }) {
    assert(!multiple, 'requestValue is for a single-choice list; use requestValues.');
    _single
      ..controlled = _in.value
      ..onChange = _in.onValueChange;
    return _single.request(next, reason: reason, source: source);
  }

  /// Asks for a set of values through the funnel.
  ChangeOutcome requestValues(
    Set<T> next, {
    ListboxChangeReason reason = ListboxChangeReason.imperative,
    ChangeSource source = ChangeSource.programmatic,
  }) {
    assert(multiple, 'requestValues is for a multiple list; use requestValue.');
    _many
      ..controlled = _in.values
      ..onChange = _in.onValuesChange;
    return _many.request(next, reason: reason, source: source);
  }

  bool _set(List<T> next, _Why why) {
    final (reason, source) = why;
    final outcome = multiple
        ? requestValues(next.toSet(), reason: reason, source: source)
        : requestValue(next.isEmpty ? null : next.first, reason: reason, source: source);
    return outcome == ChangeOutcome.committed;
  }

  /// The state of the option with [value]. Creates fresh readables: call it
  /// once per option widget (in initState), not in build.
  OptionState stateOf(T value) => OptionState(
    selected: computed(() => selected.value.contains(value), name: 'listbox.option.selected'),
    highlighted: computed(() {
      final h = _highlighted.value;
      return h != null && h.$1 == value;
    }, name: 'listbox.option.highlighted'),
    disabled: computed(() {
      final inputs = _inputs.value;
      if (inputs.disabled?.value ?? false) return true;
      for (final o in inputs.options) {
        if (o.value == value) return o.disabled?.value ?? false;
      }
      return false;
    }, name: 'listbox.option.disabled'),
    tabStop: computed(() {
      final i = tabStop.value;
      final options = _inputs.value.options;
      return i >= 0 && i < options.length && options[i].value == value;
    }, name: 'listbox.option.tabStop'),
  );

  /// Whether [value] is chosen (reactive).
  bool isSelected(T value) => selected.value.contains(value);

  /// The highlighted option's index, or -1. Not reactive.
  int get highlightedIndex {
    final h = _highlighted.peek();
    return h == null ? -1 : _indexOf(h.$1);
  }

  /// Whether a typeahead query is in progress (Space continues it).
  bool get typing => _typeahead.active;

  /// Focus landed on the option with [value] (the tree reports it).
  void highlight(T value) {
    final h = _highlighted.peek();
    if (h == null || h.$1 != value) _highlighted.value = (value,);
  }

  /// Focus left the option with [value].
  void unhighlight(T value) {
    final h = _highlighted.peek();
    if (h != null && h.$1 == value) _highlighted.value = null;
  }

  // Focus moved from [from] to [to] by keys: the highlight and the selection
  // that follows it commit together.
  void _moved(int from, int to, ListboxModifiers mods, ChangeSource source) {
    if (to < 0 || to == from) return;
    batch(() {
      final v = _options[to].value;
      _highlighted.value = (v,);
      if (_off(to) || _locked) return;
      final why = (ListboxChangeReason.listNavigation, source);
      final automatic = _in.activation == ListboxActivation.automatic;
      if (!multiple) {
        if (automatic) _selection.choose(v, why);
        return;
      }
      if (mods.shift) {
        _selection.extend(v, why, from: from < 0 ? null : _options[from].value, hasFrom: from >= 0);
      } else if (automatic && !mods.command) {
        _selection.choose(v, why);
      }
    });
  }

  /// Arrow keys: moves by [step] over enabled options and returns the index
  /// to focus (the current one at an end without loop), or -1.
  int move(int step, {ListboxModifiers mods = _none, ChangeSource source = ChangeSource.keyboard}) {
    final from = highlightedIndex;
    if (from < 0) return -1;
    final to = _order.step(from, step, loop: _in.loop);
    _moved(from, to, mods, source);
    return to;
  }

  /// Home or End: returns the index to focus, or -1.
  int moveToEdge({required bool first, ListboxModifiers mods = _none, ChangeSource source = ChangeSource.keyboard}) {
    final from = highlightedIndex;
    final to = first ? _order.first : _order.last;
    _moved(from, to, mods, source);
    return to;
  }

  List<String> get _labels => [for (var i = 0; i < _options.length; i++) _off(i) ? '' : _options[i].label];

  /// Typing [char]: returns the index to focus, or -1 when nothing matches.
  int type(String char, {ChangeSource source = ChangeSource.keyboard}) {
    final from = highlightedIndex;
    final to = _typeahead.search(char, _labels, from);
    if (to >= 0) _moved(from, to, _none, source);
    return to;
  }

  /// Typing [char] on a closed select's trigger: chooses the next match
  /// after the chosen option, without highlighting.
  void typeToChoose(String char, {ChangeSource source = ChangeSource.keyboard}) {
    final chosen = _selectedList.peek();
    final current = chosen.isEmpty ? -1 : _indexOf(chosen.first);
    final to = _typeahead.search(char, _labels, current);
    if (to >= 0 && !_locked) _selection.choose(_options[to].value, (ListboxChangeReason.listNavigation, source));
  }

  /// A press on option [index].
  void press(int index, {ListboxModifiers mods = _none, ChangeSource source = ChangeSource.mouse}) =>
      _choose(index, mods, pointer: true, source: source);

  /// Enter or Space on the highlighted option.
  void activate({ListboxModifiers mods = _none, ChangeSource source = ChangeSource.keyboard}) =>
      _choose(highlightedIndex, mods, pointer: false, source: source);

  void _choose(int i, ListboxModifiers mods, {required bool pointer, required ChangeSource source}) {
    if (i < 0 || _off(i) || _locked) return;
    final v = _options[i].value;
    final why = (ListboxChangeReason.itemPress, source);
    if (!multiple) {
      if (_in.deselectable) {
        _selection.toggle(v, why);
      } else {
        _selection.choose(v, why);
      }
      _in.onActivate?.call(v, source);
      return;
    }
    if (mods.shift) {
      final from = highlightedIndex;
      _selection.extend(v, why, from: from < 0 ? null : _options[from].value, hasFrom: from >= 0);
      return;
    }
    final replace = pointer && _in.activation == ListboxActivation.automatic && !mods.command;
    if (replace) {
      _selection.choose(v, why);
    } else {
      _selection.toggle(v, why);
    }
  }

  /// Ctrl or ⌘ with A: every enabled option, then none (multiple only).
  void selectAll({ChangeSource source = ChangeSource.keyboard}) {
    if (!multiple || _locked) return;
    _selection.toggleAll((ListboxChangeReason.listNavigation, source));
  }

  /// Stops the typeahead's timer. Signals passed in are the caller's.
  void dispose() => _typeahead.dispose();
}
