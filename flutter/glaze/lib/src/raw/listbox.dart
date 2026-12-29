import 'package:flutter/semantics.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import 'agent.dart';
import '../behavior/agent.dart';
import '../behavior/change.dart';
import '../behavior/listbox.dart';
import '../foundation/interaction.dart';
import 'follow.dart';
import 'keep_in_view.dart';

/// What a [RawListbox] hands its option builder: the option, its state as
/// readables, and the pressable's interaction (hover, press, focus ring).
final class RawListboxOption<T> {
  const RawListboxOption._(this.value, this.index, this.state, this.interaction, this.controller);
  final T value;

  /// The option's position among all options (groups flattened).
  final int index;
  final OptionState state;
  final GlazeInteraction interaction;

  /// For reads across options (a neighbour's selection).
  final ListboxController<T> controller;
}

/// What a [RawListbox] hands its layout builder.
final class RawListboxParts<T> {
  RawListboxParts._(this._host);
  final _RawListboxState<T> _host;

  ListboxController<T> get controller => _host._c;

  /// The options, in order: `controller.options`, already current in the
  /// frame the widget's options change in.
  List<ListboxOption<T>> get options => _host._c.options;

  /// The option with [value], wired: focus, keys, press, semantics.
  Widget option(T value) => _host._option(value);

  /// The list's semantics node; options must be its descendants without
  /// another list in between (groups excepted).
  Widget list(Widget child) =>
      Semantics(container: true, role: SemanticsRole.list, label: _host.widget.semanticLabel, child: child);

  /// A labelled group of options.
  Widget group(String? label, Widget child) =>
      Semantics(container: true, role: SemanticsRole.list, label: label, child: child);
}

typedef RawListboxOptionBuilder<T> = Widget Function(BuildContext context, RawListboxOption<T> option);
typedef RawListboxBuilder<T> = Widget Function(BuildContext context, RawListboxParts<T> parts);

/// A listbox without a look: a [ListboxController] connected to focus
/// nodes, keys, presses and semantics (UI SDK Listbox's behavior on the
/// widgets layer).
///
/// [builder] lays the list out (groups, separators, scrolling) and places
/// each option with `parts.option(value)`; [optionBuilder] paints one option
/// from its readables. Keys: arrows (wrapping unless `loop: false`), Home,
/// End and typeahead move focus over enabled options, Enter and Space
/// choose, Ctrl or ⌘ with A chooses all (multiple). One Tab stop. A move by
/// keys scrolls the option into view.
///
/// Give a [controller] to share one (a select keeps its list's controller
/// while the popup comes and goes); otherwise the widget builds one from its
/// inputs and owns it. A passed controller or signal is never disposed here.
class RawListbox<T> extends StatefulWidget {
  /// One choice.
  const RawListbox({
    super.key,
    required List<ListboxOption<T>> this.options,
    this.value,
    this.defaultValue,
    this.onValueChange,
    this.activation = ListboxActivation.automatic,
    this.deselectable = false,
    this.loop = true,
    this.disabled,
    this.readOnly,
    this.semanticLabel,
    this.semanticValueOf,
    this.focusTabStop = false,
    required this.optionBuilder,
    required this.builder,
  }) : controller = null,
       multiple = false,
       values = null,
       defaultValues = const {},
       onValuesChange = null;

  /// Several choices.
  const RawListbox.multiple({
    super.key,
    required List<ListboxOption<T>> this.options,
    this.values,
    this.defaultValues = const {},
    this.onValuesChange,
    this.activation = ListboxActivation.manual,
    this.loop = true,
    this.disabled,
    this.readOnly,
    this.semanticLabel,
    this.semanticValueOf,
    this.focusTabStop = false,
    required this.optionBuilder,
    required this.builder,
  }) : controller = null,
       multiple = true,
       value = null,
       defaultValue = null,
       onValueChange = null,
       deselectable = true;

  /// On a controller the caller owns; its inputs configure the list.
  const RawListbox.controller({
    super.key,
    required ListboxController<T> this.controller,
    this.semanticLabel,
    this.semanticValueOf,
    this.focusTabStop = false,
    required this.optionBuilder,
    required this.builder,
  }) : options = null,
       multiple = false,
       value = null,
       defaultValue = null,
       onValueChange = null,
       values = null,
       defaultValues = const {},
       onValuesChange = null,
       activation = ListboxActivation.automatic,
       deselectable = false,
       loop = true,
       disabled = null,
       readOnly = null;

  final ListboxController<T>? controller;
  final List<ListboxOption<T>>? options;
  final bool multiple;

  /// Controlled choice: read, never written; write your own source in
  /// [onValueChange].
  final Readable<T?>? value;

  /// The initial choice when [value] is omitted (uncontrolled).
  final T? defaultValue;
  final GlazeChangeCallback<T?, ListboxChangeReason>? onValueChange;

  /// Controlled choices (multiple), read-only like [value].
  final Readable<Set<T>>? values;

  /// The initial choices when [values] is omitted (uncontrolled).
  final Set<T> defaultValues;
  final GlazeChangeCallback<Set<T>, ListboxChangeReason>? onValuesChange;
  final ListboxActivation activation;
  final bool deselectable;
  final bool loop;
  final Readable<bool>? disabled;
  final Readable<bool>? readOnly;

  /// The list's accessible name.
  final String? semanticLabel;

  /// An option's announced value ("12 nodes"), if any.
  final Readable<String?>? Function(T value)? semanticValueOf;

  /// Moves focus to the Tab stop option once mounted (a select's list).
  final bool focusTabStop;
  final RawListboxOptionBuilder<T> optionBuilder;
  final RawListboxBuilder<T> builder;

  @override
  State<RawListbox<T>> createState() => _RawListboxState<T>();
}

class _RawListboxState<T> extends State<RawListbox<T>> with ReactiveState<RawListbox<T>>, RawFollow<RawListbox<T>> {
  // The widget's configuration, synced in didUpdateWidget: the controller's
  // computeds (Tab stop, disabled options) and the rows read it in the same
  // frame (rill WidgetInput).
  WidgetInput<ListboxInputs<T>>? _inputs;
  ListboxController<T>? _own;
  ListboxController<T> get _c => widget.controller ?? _own!;
  final _nodes = <T, FocusNode>{};
  late final RawListboxParts<T> _parts = RawListboxParts<T>._(this);
  // Focus is being moved by keys: scroll the option into view when it lands.
  bool _reveal = false;

  ListboxInputs<T> _inputsOf(RawListbox<T> w) => ListboxInputs<T>(
    options: w.options!,
    value: w.value,
    onValueChange: w.onValueChange,
    values: w.values,
    onValuesChange: w.onValuesChange,
    activation: w.activation,
    deselectable: w.deselectable,
    loop: w.loop,
    disabled: w.disabled,
    readOnly: w.readOnly,
  );

  void _ensureOwn() {
    if (widget.controller != null || _own != null) return;
    final inputs = _inputs ??= input(_inputsOf(widget), name: 'rawListbox.inputs');
    _own = ListboxController<T>(
      inputs: inputs.readable,
      multiple: widget.multiple,
      defaultValue: widget.defaultValue,
      defaultValues: widget.defaultValues,
    );
  }

  @override
  void initState() {
    super.initState();
    _ensureOwn();
    _bind();
    _registerAgent();
  }

  final _agent = RawAgentSlot();

  // Only a list that owns its controller is a target: a select's list is its
  // select's.
  void _registerAgent() {
    final own = _own;
    if (own == null) return _agent.dispose();
    _agent.bind(
      () => AgentTarget.of(
        own,
        kind: 'listbox',
        label: widget.semanticLabel,
        actions: ListboxController.agentActions<T>(),
      ),
    );
  }

  // Follows the committed highlight: a move by keys or typeahead lands focus
  // on the option (and scrolls it into view); a highlight that came from focus
  // finds it already there. The first apply (after the frame) only binds.
  void _bind() {
    final c = _c;
    bindFollows(c, () {
      followOn(() => c.highlighted.value, (h, previous) {
        if (previous == null || h == null) return;
        final node = _nodes[h.$1];
        if (node == null || node.hasPrimaryFocus) return;
        _reveal = true;
        node.requestFocus();
      });
    });
    if (widget.focusTabStop) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        // A controller replaced before this frame ended is not ours to move.
        if (!mounted || !identical(c, _c)) return;
        _focusIndex(c.tabStop.peek());
      });
    }
  }

  @override
  void didUpdateWidget(RawListbox<T> old) {
    super.didUpdateWidget(old);
    if (!identical(old.controller, widget.controller)) {
      if (widget.controller != null) {
        _own?.dispose();
        _own = null;
      } else {
        _inputs?.sync(_inputsOf(widget));
      }
      _ensureOwn();
      _bind();
      return;
    }
    final inputs = _inputs;
    if (inputs == null) return;
    final c = _c;
    final before = c.highlightedIndex;
    final h = c.highlighted.peek();
    final hadFocus = h != null && (_nodes[h.$1]?.hasFocus ?? false);
    // The controller and the rows see the new options in this frame.
    inputs.sync(_inputsOf(widget));
    if (!hadFocus || c.options.any((o) => o.value == h.$1)) {
      _prune();
      return;
    }
    // The highlighted option left: focus the option now at its place once
    // the rows are built, so the next key press moves in the current order
    // (focus is Flutter's, moved after the frame; the order already is).
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted || !identical(c, _c)) return;
      _prune();
      if (c.highlightedIndex < 0) {
        final n = c.options.length;
        if (n > 0) _focusIndex(before.clamp(0, n - 1));
      }
    });
  }

  void _prune() {
    final values = {for (final o in _c.options) o.value};
    final gone = [
      for (final k in _nodes.keys)
        if (!values.contains(k)) k,
    ];
    for (final k in gone) {
      final node = _nodes.remove(k)!;
      // Still attached to the row that is leaving this frame.
      WidgetsBinding.instance.addPostFrameCallback((_) => node.dispose());
    }
  }

  @override
  void dispose() {
    _agent.dispose();
    stopFollows();
    _own?.dispose();
    for (final n in _nodes.values) {
      n.dispose();
    }
    super.dispose();
  }

  FocusNode _node(ListboxOption<T> o) =>
      _nodes.putIfAbsent(o.value, () => FocusNode(debugLabel: 'GlazeListbox row ${o.label}'));

  void _focusIndex(int i) {
    final options = _c.options;
    if (i < 0 || i >= options.length) return;
    final node = _node(options[i]);
    if (node.hasPrimaryFocus) return;
    _reveal = true;
    node.requestFocus();
  }

  void _focused(T value, bool focused) {
    final c = _c;
    if (!focused) {
      c.unhighlight(value);
      return;
    }
    c.highlight(value);
    if (_reveal) {
      _reveal = false;
      // Keep the focused option in view (UI SDK `keepInView`).
      final ctx = _nodes[value]?.context;
      if (ctx != null && Scrollable.maybeOf(ctx) != null) keepInView(ctx);
    }
  }

  static ListboxModifiers _mods() {
    final hk = HardwareKeyboard.instance;
    return (shift: hk.isShiftPressed, command: hk.isControlPressed || hk.isMetaPressed);
  }

  KeyEventResult _onKey(FocusNode node, KeyEvent event) {
    if (event is! KeyDownEvent && event is! KeyRepeatEvent) return KeyEventResult.ignored;
    final c = _c;
    if (c.highlightedIndex < 0) return KeyEventResult.ignored;
    final key = event.logicalKey;
    final m = _mods();
    if (event is KeyDownEvent &&
        (key == LogicalKeyboardKey.enter ||
            key == LogicalKeyboardKey.numpadEnter ||
            (key == LogicalKeyboardKey.space && !c.typing))) {
      c.activate(mods: m);
      return KeyEventResult.handled;
    }
    if (m.command && key == LogicalKeyboardKey.keyA) {
      c.selectAll();
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.arrowDown || key == LogicalKeyboardKey.arrowUp) {
      c.move(key == LogicalKeyboardKey.arrowDown ? 1 : -1, mods: m);
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.home || key == LogicalKeyboardKey.end) {
      c.moveToEdge(first: key == LogicalKeyboardKey.home, mods: m);
      return KeyEventResult.handled;
    }
    if (!m.command && !HardwareKeyboard.instance.isAltPressed) {
      var ch = event.character;
      if (ch == null && key.keyLabel.length == 1) ch = key.keyLabel;
      if (ch != null && ch.length == 1 && ch.codeUnitAt(0) > 0x20) {
        c.type(ch);
        return KeyEventResult.handled;
      }
      if (key == LogicalKeyboardKey.space && c.typing) {
        c.type(' ');
        return KeyEventResult.handled;
      }
    }
    return KeyEventResult.ignored;
  }

  Widget _option(T value) {
    final c = _c;
    final options = c.options;
    final index = options.indexWhere((o) => o.value == value);
    assert(index >= 0, 'RawListbox: no option with value $value.');
    final o = options[index];
    return _RawOption<T>(
      key: ValueKey(value),
      controller: c,
      option: o,
      index: index,
      focusNode: _node(o),
      semanticValue: widget.semanticValueOf?.call(value),
      onFocus: _focused,
      builder: widget.optionBuilder,
    );
  }

  @override
  Widget build(BuildContext context) => Focus(
    canRequestFocus: false,
    skipTraversal: true,
    onKeyEvent: _onKey,
    // Rows belong to one controller: a new one builds them afresh.
    child: KeyedSubtree(key: ObjectKey(_c), child: widget.builder(context, _parts)),
  );
}

class _RawOption<T> extends StatefulWidget {
  const _RawOption({
    super.key,
    required this.controller,
    required this.option,
    required this.index,
    required this.focusNode,
    required this.semanticValue,
    required this.onFocus,
    required this.builder,
  });
  final ListboxController<T> controller;
  final ListboxOption<T> option;
  final int index;
  final FocusNode focusNode;
  final Readable<String?>? semanticValue;
  final void Function(T value, bool focused) onFocus;
  final RawListboxOptionBuilder<T> builder;

  @override
  State<_RawOption<T>> createState() => _RawOptionState<T>();
}

class _RawOptionState<T> extends State<_RawOption<T>> {
  late final OptionState _state = widget.controller.stateOf(widget.option.value);

  @override
  Widget build(BuildContext context) {
    final c = widget.controller;
    return Reactive(
      builder: (context) {
        final index = widget.index;
        return GlazePressable(
          focusNode: widget.focusNode,
          skipTraversal: !_state.tabStop.value,
          activation: GlazeActivation.pointer,
          disabled: _state.disabled,
          semanticLabel: widget.option.label,
          semanticValue: widget.semanticValue,
          semanticsRole: SemanticsRole.listItem,
          isButton: false,
          selected: _state.selected,
          excludeChildSemantics: true,
          onActivate: (source) => c.press(index, mods: _RawListboxState._mods(), source: source),
          onFocusChange: (f) => widget.onFocus(widget.option.value, f),
          builder: (context, s) =>
              widget.builder(context, RawListboxOption<T>._(widget.option.value, index, _state, s, c)),
        );
      },
    );
  }
}
