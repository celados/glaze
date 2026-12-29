import 'dart:ui' show SemanticsValidationResult;

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../behavior/agent.dart';
import '../behavior/change.dart';
import '../behavior/input.dart';
import '../foundation/readable.dart';
import '../raw/agent.dart';
import '../raw/text_binding.dart';
import '../theme/theme.dart';
import 'control_frame.dart';

/// The Fluid multi-line text input (web `FieldTextarea` / `Input` with
/// `multiline`, `src/styles/control-frame.stylex.ts`), on [EditableText]: no
/// Material, no platform toolbar. It wears the same frame as [GlazeInput].
///
/// **Size.** One line is a control height; every further line adds a body line
/// (`size.text * size.bodyLine`). It grows with its text from [minLines] to [maxLines]
/// lines, then scrolls inside. (The web's textarea starts at three lines and
/// stops at ten; the defaults here are one and ten, a composer's.) The box is
/// not resizable.
///
/// **Enter.** By default Enter inserts a newline. With [submitOnEnter], plain
/// Enter calls [onSubmit] and inserts nothing; Shift+Enter (or any chord with a
/// modifier) inserts the newline. While an IME is composing (CJK), Enter
/// confirms the composition and never submits. The app decides what submitting
/// means, and whether to clear the text afterwards.
///
/// **State** as on [GlazeInput]: [value] is the controlled text (read, never
/// written; the app writes its own source in [onValueChange]), [defaultValue]
/// starts an uncontrolled control, which owns and writes its text.
class GlazeTextarea extends StatefulWidget {
  const GlazeTextarea({
    super.key,
    this.value,
    this.defaultValue = '',
    this.placeholder,
    this.minLines = 1,
    this.maxLines = 10,
    this.disabled,
    this.readOnly,
    this.invalid,
    this.submitOnEnter = false,
    this.onSubmit,
    this.onValueChange,
    this.maxLength,
    this.inputFormatters,
    this.focusNode,
    this.autofocus = false,
    this.semanticLabel,
    this.semanticHint,
    this.isRequired = false,
    this.width,
  }) : assert(minLines >= 1, 'minLines must be at least 1'),
       assert(maxLines >= minLines, 'maxLines must be at least minLines');

  /// The text, controlled: read, never written. Null: the control owns its own.
  final Readable<String>? value;

  /// The text at first, when uncontrolled.
  final String defaultValue;

  /// Muted text while the control is empty.
  final String? placeholder;

  /// The fewest lines the box shows.
  final int minLines;

  /// The most lines the box grows to; past it the text scrolls inside.
  final int maxLines;

  /// No focus, no pointer, half strength.
  final Readable<bool>? disabled;

  /// Focusable and selectable, but not editable.
  final Readable<bool>? readOnly;

  /// The danger ring and `invalid` semantics.
  final Readable<bool>? invalid;

  /// Plain Enter submits (and Shift+Enter inserts a newline) instead of the
  /// other way round. The app's choice: a chat composer sets it, a notes field
  /// does not.
  final bool submitOnEnter;

  /// Enter with [submitOnEnter], with the current text. Focus stays.
  final ValueChanged<String>? onSubmit;

  /// The user (or an agent) changed the text (`input-change` for typing,
  /// paste and cut; `imperative` for an agent). Not called for a write to
  /// the app's own source. The edit is already in the field when this runs (`EditableText`
  /// applies it first): `details.cancel()` brings the previous text back,
  /// `details.override(t)` replaces it.
  final GlazeChangeCallback<String, InputChangeReason>? onValueChange;

  /// Caps the length (after [inputFormatters]; it respects IME composition).
  final int? maxLength;
  final List<TextInputFormatter>? inputFormatters;

  /// Share a node to focus the control from outside (a field's label does).
  final FocusNode? focusNode;
  final bool autofocus;

  /// The control's accessible name.
  final String? semanticLabel;

  /// The control's accessible description (a field's description and error).
  final Readable<String?>? semanticHint;

  /// Announced as required (the control does not validate).
  final bool isRequired;

  /// The box's width; null fills the available width (or
  /// [GlazeSize.fieldMinWidth] where there is none).
  final double? width;

  @override
  State<GlazeTextarea> createState() => _GlazeTextareaState();
}

class _GlazeTextareaState extends State<GlazeTextarea>
    with TickerProviderStateMixin, ReactiveState<GlazeTextarea>
    implements TextSelectionGestureDetectorBuilderDelegate {
  late final WidgetInput<InputInputs> _inputs = input(_inputsOf(widget), name: 'textarea.inputs');
  late final InputController _c = InputController(inputs: _inputs.readable, initial: widget.defaultValue);
  final _agent = RawAgentSlot();

  InputInputs _inputsOf(GlazeTextarea w) =>
      InputInputs(value: w.value, onValueChange: w.onValueChange, disabled: w.disabled, readOnly: w.readOnly);

  late final TextEditingController _controller = TextEditingController.fromValue(_valueFor(_c.text.peek()));

  final Signal<bool> _hovered = signal(false, name: 'textarea.hovered');
  late final Signal<bool> _focused = signal(_listening.hasFocus, name: 'textarea.focused');

  Readable<bool> get _off => widget.disabled ?? glazeNo;
  Readable<bool> get _readOnly => widget.readOnly ?? glazeNo;
  Readable<bool> get _invalid => widget.invalid ?? glazeNo;
  // The frame motion's watcher follows whichever `disabled` / `invalid` the textarea was last given.
  late final WidgetInput<Readable<bool>> _offIn = input(_off, name: 'textarea.disabled');
  late final WidgetInput<Readable<bool>> _invalidIn = input(_invalid, name: 'textarea.invalid');

  late final ControlFrameMotion _motion = ControlFrameMotion(
    this,
    invalid: _invalidIn.peekNow,
    disabled: _offIn.peekNow,
    name: 'textarea',
  );

  final _stops = <void Function()>[];
  FocusNode? _ownNode;
  FocusNode get _node => widget.focusNode ?? (_ownNode ??= FocusNode(debugLabel: 'GlazeTextarea'));
  late FocusNode _listening = _node;

  @override
  final GlobalKey<EditableTextState> editableTextKey = GlobalKey<EditableTextState>(debugLabel: 'GlazeTextarea');
  @override
  bool get forcePressEnabled => false;
  @override
  bool get selectionEnabled => !_off.peek();
  late final TextSelectionGestureDetectorBuilder _gestures = TextSelectionGestureDetectorBuilder(delegate: this);

  static TextEditingValue _valueFor(String text) => TextEditingValue(
    text: text,
    selection: TextSelection.collapsed(offset: text.length),
  );

  @override
  void initState() {
    super.initState();
    _controller.addListener(_onController);
    _listening.addListener(_onFocus);
    _agent.bind(
      () => AgentTarget.of(_c, kind: 'textarea', label: widget.semanticLabel, actions: InputController.agentActions),
    );
    _stops.add(
      watch(() => _c.text.value, (value, _, _) {
        if (_controller.text != value) _controller.value = _valueFor(value);
      }),
    );
    _stops.add(
      watch(
        () => ControlFrameMotion.target(
          hovered: _hovered.value,
          focused: _focused.value,
          invalid: _invalidIn.now,
          disabled: _offIn.now,
        ),
        (v, _, _) {
          _motion.animate(v);
        },
      ),
    );
  }

  @override
  void didUpdateWidget(GlazeTextarea old) {
    super.didUpdateWidget(old);
    _inputs.sync(_inputsOf(widget));
    _offIn.sync(_off);
    _invalidIn.sync(_invalid);
    final node = _node;
    if (!identical(node, _listening)) {
      _listening.removeListener(_onFocus);
      _listening = node;
      node.addListener(_onFocus);
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) _focused.value = _listening.hasFocus;
      });
      if (widget.focusNode != null) {
        _ownNode?.dispose();
        _ownNode = null;
      }
    }
  }

  @override
  void dispose() {
    _agent.dispose();
    for (final stop in _stops) {
      stop();
    }
    _listening.removeListener(_onFocus);
    _controller.dispose();
    _ownNode?.dispose();
    _motion.dispose();
    super.dispose();
  }

  void _onController() => rawTextEdited(_controller, _c);

  void _onFocus() => _focused.value = _listening.hasFocus;

  // Enter. Runs before the text shortcuts and before the platform sees the key
  // (a handled key never becomes a newline). Only a plain Enter with no IME
  // composition in flight submits.
  KeyEventResult _onKey(FocusNode node, KeyEvent event) {
    if (!widget.submitOnEnter) return KeyEventResult.ignored;
    final key = event.logicalKey;
    if (key != LogicalKeyboardKey.enter && key != LogicalKeyboardKey.numpadEnter) return KeyEventResult.ignored;
    final keyboard = HardwareKeyboard.instance;
    if (keyboard.isShiftPressed || keyboard.isAltPressed || keyboard.isControlPressed || keyboard.isMetaPressed) {
      return KeyEventResult.ignored;
    }
    final composing = _controller.value.composing;
    if (composing.isValid && !composing.isCollapsed) return KeyEventResult.ignored;
    if (_off.peek() || _readOnly.peek()) return KeyEventResult.ignored;
    if (event is KeyDownEvent) widget.onSubmit?.call(_controller.text);
    return KeyEventResult.handled;
  }

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    return LayoutBuilder(
      builder: (context, constraints) {
        final width = widget.width ?? (constraints.hasBoundedWidth ? constraints.maxWidth : t.size.fieldMinWidth);
        return SizedBox(
          width: width,
          child: ControlFrame(
            motion: _motion,
            radius: t.shape.merged,
            disabled: _off,
            hovered: _hovered,
            onPress: _node.requestFocus,
            child: Padding(
              // Block padding centers one line in a control height.
              padding: EdgeInsets.symmetric(
                horizontal: t.size.px,
                vertical: (t.size.control - t.size.text * t.size.bodyLine) / 2,
              ),
              child: _editable(t),
            ),
          ),
        );
      },
    );
  }

  Widget _editable(GlazeThemeData t) {
    final style = t.text.control;
    final selection = t.brand.softActive;
    return Reactive(
      builder: (context) {
        final off = _off.value;
        final readOnly = _readOnly.value;
        final invalid = _invalid.value && !off;
        Widget editable = EditableText(
          key: editableTextKey,
          controller: _controller,
          focusNode: _node,
          style: style,
          cursorColor: t.colors.foreground,
          backgroundCursorColor: t.colors.muted,
          selectionColor: selection,
          cursorWidth: 1.5,
          cursorHeight: style.fontSize! * 1.2,
          cursorOpacityAnimates: false,
          minLines: widget.minLines,
          maxLines: widget.maxLines,
          autocorrect: false,
          readOnly: off || readOnly,
          enableInteractiveSelection: !off,
          showSelectionHandles: false,
          rendererIgnoresPointer: true,
          autofocus: widget.autofocus,
          keyboardType: TextInputType.multiline,
          textInputAction: TextInputAction.newline,
          inputFormatters: [
            ...?widget.inputFormatters,
            if (widget.maxLength != null) LengthLimitingTextInputFormatter(widget.maxLength),
          ],
          textScaler: TextScaler.noScaling,
          mouseCursor: off ? SystemMouseCursors.basic : SystemMouseCursors.text,
        );
        editable = _gestures.buildGestureDetector(behavior: HitTestBehavior.translucent, child: editable);
        editable = Focus(canRequestFocus: false, skipTraversal: true, onKeyEvent: _onKey, child: editable);
        editable = DefaultTextEditingShortcuts(child: editable);
        editable = ExcludeFocus(excluding: off, child: editable);
        final placeholder = widget.placeholder;
        final stack = Stack(
          alignment: AlignmentDirectional.topStart,
          fit: StackFit.passthrough,
          children: [
            if (placeholder != null)
              Reactive(
                builder: (context) => _c.empty.value
                    ? ExcludeSemantics(
                        child: IgnorePointer(
                          child: Text(placeholder, style: style.copyWith(color: t.colors.mutedForeground)),
                        ),
                      )
                    : const SizedBox.shrink(),
              ),
            editable,
          ],
        );
        return Reactive(
          builder: (context) => MergeSemantics(
            child: Semantics(
              textField: true,
              multiline: true,
              enabled: !off,
              readOnly: readOnly,
              isRequired: widget.isRequired ? true : null,
              validationResult: invalid ? SemanticsValidationResult.invalid : SemanticsValidationResult.none,
              label: widget.semanticLabel,
              hint: widget.semanticHint?.value,
              child: stack,
            ),
          ),
        );
      },
    );
  }
}
