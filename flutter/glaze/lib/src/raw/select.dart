import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../behavior/agent.dart';
import '../behavior/change.dart';
import '../behavior/listbox.dart';
import '../behavior/select.dart';
import '../foundation/interaction.dart';
import '../foundation/placement.dart';
import 'popup.dart';
import 'agent.dart';

/// A select without a look: a [SelectController] connected to a trigger
/// (focus, Enter / Space / arrows open, typing on the closed trigger
/// chooses, semantics), an anchored popup (Escape and an outside press ask to
/// close, focus returns to the trigger) and the list, which [contentBuilder]
/// places with a [RawListbox] on `controller.listbox`.
///
/// Open and value changes go through the controller's funnels:
/// [onOpenChange] and [onValueChange] may cancel or override them.
class RawSelect<T> extends StatefulWidget {
  const RawSelect({
    super.key,
    required this.options,
    this.value,
    this.defaultValue,
    this.onValueChange,
    this.open,
    this.defaultOpen = false,
    this.onOpenChange,
    this.disabled,
    this.semanticLabel,
    required this.triggerBuilder,
    required this.contentBuilder,
  });

  final List<ListboxOption<T>> options;

  /// Controlled value: read, never written (write your source in
  /// [onValueChange]).
  final Readable<T?>? value;

  /// The initial value when [value] is omitted.
  final T? defaultValue;
  final GlazeChangeCallback<T?, ListboxChangeReason>? onValueChange;

  /// Controlled open state, read-only like [value].
  final Readable<bool>? open;

  /// The initial open state when [open] is omitted.
  final bool defaultOpen;
  final GlazeChangeCallback<bool, SelectOpenReason>? onOpenChange;
  final Readable<bool>? disabled;

  /// The trigger's accessible name.
  final String? semanticLabel;

  /// Paints the trigger from the pressable's interaction and the controller
  /// (`chosen`, `open`).
  final Widget Function(BuildContext context, GlazeInteraction state, SelectController<T> controller) triggerBuilder;

  /// The popup's content: a surface around a `RawListbox.controller`.
  final Widget Function(BuildContext context, SelectController<T> controller) contentBuilder;

  @override
  State<RawSelect<T>> createState() => _RawSelectState<T>();
}

class _RawSelectState<T> extends State<RawSelect<T>> with ReactiveState<RawSelect<T>> {
  final _focus = FocusNode(debugLabel: 'GlazeSelect trigger');
  // Synced in didUpdateWidget: the trigger, the popup and the list (all in
  // this subtree, the popup through its OverlayPortal) see it this frame.
  late final WidgetInput<SelectInputs<T>> _inputs = input(_inputsOf(widget), name: 'rawSelect.inputs');
  late final SelectController<T> _c = SelectController<T>(
    inputs: _inputs.readable,
    defaultValue: widget.defaultValue,
    defaultOpen: widget.defaultOpen,
  );

  SelectInputs<T> _inputsOf(RawSelect<T> w) => SelectInputs<T>(
    options: w.options,
    value: w.value,
    onValueChange: w.onValueChange,
    open: w.open,
    onOpenChange: w.onOpenChange,
    disabled: w.disabled,
  );

  final _agent = RawAgentSlot();

  @override
  void initState() {
    super.initState();
    _agent.bind(
      () =>
          AgentTarget.of(_c, kind: 'select', label: widget.semanticLabel, actions: SelectController.agentActions<T>()),
    );
  }

  @override
  void didUpdateWidget(RawSelect<T> old) {
    super.didUpdateWidget(old);
    _inputs.sync(_inputsOf(widget));
  }

  @override
  void dispose() {
    _agent.dispose();
    _c.dispose();
    _focus.dispose();
    super.dispose();
  }

  KeyEventResult _onKey(FocusNode node, KeyEvent event) {
    if (event is! KeyDownEvent) return KeyEventResult.ignored;
    final key = event.logicalKey;
    if (key == LogicalKeyboardKey.arrowDown || key == LogicalKeyboardKey.arrowUp) {
      _c.requestOpen(true, reason: SelectOpenReason.triggerPress, source: ChangeSource.keyboard);
      return KeyEventResult.handled;
    }
    final hk = HardwareKeyboard.instance;
    if (hk.isControlPressed || hk.isMetaPressed || hk.isAltPressed || _c.openSignal.peek()) {
      return KeyEventResult.ignored;
    }
    var ch = event.character;
    if (ch == null && key.keyLabel.length == 1) ch = key.keyLabel;
    if (ch != null && ch.length == 1 && ch.codeUnitAt(0) > 0x20) {
      _c.listbox.typeToChoose(ch);
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.space && _c.listbox.typing) {
      _c.listbox.typeToChoose(' ');
      return KeyEventResult.handled;
    }
    return KeyEventResult.ignored;
  }

  void _dismiss(PopupDismissal how) => _c.requestOpen(
    false,
    reason: switch (how) {
      PopupDismissal.escapeKey => SelectOpenReason.escapeKey,
      PopupDismissal.outsidePress => SelectOpenReason.outsidePress,
    },
    source: how == PopupDismissal.escapeKey ? ChangeSource.keyboard : ChangeSource.mouse,
  );

  @override
  Widget build(BuildContext context) => Reactive(
    // The popup presents the open signal in use (the caller's or the
    // controller's own).
    builder: (context) {
      _inputs.readable.value;
      return RawPopup(
        open: _c.openSignal,
        anchorFocus: _focus,
        side: GlazeSide.bottom,
        align: GlazeAlign.start,
        matchAnchorWidth: true,
        onDismiss: _dismiss,
        anchor: (context, open) => GlazePressable(
          focusNode: _focus,
          disabled: widget.disabled,
          semanticLabel: widget.semanticLabel,
          semanticValue: _c.chosenLabel,
          expanded: _c.open,
          excludeChildSemantics: true,
          onActivate: (source) => _c.toggle(source: source),
          onKeyEvent: _onKey,
          builder: (context, s) => widget.triggerBuilder(context, s, _c),
        ),
        content: (context, open) => widget.contentBuilder(context, _c),
      );
    },
  );
}
