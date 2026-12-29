import 'dart:ui' show SemanticsValidationResult;

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../behavior/agent.dart';
import '../behavior/change.dart';
import '../behavior/input.dart';
import '../foundation/interaction.dart';
import '../foundation/paint.dart';
import '../foundation/readable.dart';
import '../icons/icon.dart';
import '../motion/motion.dart';
import '../theme/color.dart';
import '../raw/agent.dart';
import '../raw/text_binding.dart';
import '../theme/theme.dart';
import 'control_frame.dart';

/// The Fluid single-line text input (web `FieldControl` / `Input` in the
/// control frame, `src/styles/control-frame.stylex.ts`), built on
/// [EditableText]: no Material, no platform toolbar.
///
/// **Look.** A [GlazeSize.control]-high box on [GlazeShape.input] with a 1px
/// inset ring: the hairline `border` at rest, the hover fill under the pointer,
/// a neutral foreground 40% ring while it has focus (any focus, pointer
/// included, as a text input on the web: [GlazeModality] does not apply), the
/// danger ring while [invalid] (focus wins while the value is being fixed),
/// half strength while [disabled]. Colors fade in 80ms. The text is
/// `text.control` with the theme's CJK fallback; the placeholder is the muted
/// ink; the caret is the foreground; the selection is a brand tint. The
/// [leadingIcon] wakes (muted to foreground, stroke 1.5 to 2) on hover and
/// focus; [clearable] draws a quiet clear button once there is text.
///
/// **State** (UI SDK `value` / `defaultValue` / `onValueChange`). [value] is
/// the controlled text: read, never written. The app writes its own source in
/// [onValueChange] (`value: s, onValueChange: (v, _) => s.value = v`); writing
/// that source from outside replaces the text with the caret at the end.
/// Without [value] the input owns the text, starting at [defaultValue], and
/// writes it itself. [onValueChange] runs for edits the user makes, before the
/// write. The input keeps a [TextEditingController] and syncs it with the
/// state both ways without loops.
///
/// **Behavior.** IME composition (the composing region is underlined),
/// Cmd/Ctrl+A/C/V/X/Z and the word and line movement of the platform's text
/// shortcuts, mouse selection (drag, double and triple click). Enter calls
/// [onSubmitted] and keeps focus. A [disabled] input takes no focus or
/// pointer; a [readOnly] one can be focused and selected but not edited.
class GlazeInput extends StatefulWidget {
  const GlazeInput({
    super.key,
    this.value,
    this.defaultValue = '',
    this.placeholder,
    this.leadingIcon,
    this.clearable = false,
    this.clearLabel = 'Clear',
    this.disabled,
    this.readOnly,
    this.invalid,
    this.obscure = false,
    this.keyboardType,
    this.inputFormatters,
    this.maxLength,
    this.onSubmitted,
    this.onValueChange,
    this.focusNode,
    this.autofocus = false,
    this.semanticLabel,
    this.semanticHint,
    this.isRequired = false,
    this.width,
  });

  /// The text, controlled: read, never written. Null: the input owns its own.
  final Readable<String>? value;

  /// The text at first, when uncontrolled.
  final String defaultValue;

  /// Muted text while the input is empty.
  final String? placeholder;

  /// A glyph at the start of the box.
  final GlazeIconData? leadingIcon;

  /// A ghost icon button at the end, only while there is text. It empties the
  /// text and keeps focus in the input; disabled while the input cannot be
  /// edited.
  final bool clearable;

  /// The clear button's accessible name.
  final String clearLabel;

  /// No focus, no pointer, half strength.
  final Readable<bool>? disabled;

  /// Focusable and selectable, but not editable.
  final Readable<bool>? readOnly;

  /// The danger ring and `invalid` semantics.
  final Readable<bool>? invalid;

  /// Draws bullets; the text is not read out.
  final bool obscure;
  final TextInputType? keyboardType;
  final List<TextInputFormatter>? inputFormatters;

  /// Caps the length (a [LengthLimitingTextInputFormatter] after
  /// [inputFormatters]; it respects IME composition).
  final int? maxLength;

  /// Enter. Focus stays in the input.
  final ValueChanged<String>? onSubmitted;

  /// The user (or an agent) changed the text: typing, paste, cut
  /// (`input-change`), the clear button (`clear-press`), an agent
  /// (`imperative`). Not called for a write to the app's own source.
  ///
  /// `EditableText` applies a typed edit before it can be asked, so the
  /// callback runs with the edit already in the field: `details.cancel()`
  /// brings the previous text back and `details.override(t)` replaces it, in
  /// the same frame. The clear button and agents ask before anything changes.
  final GlazeChangeCallback<String, InputChangeReason>? onValueChange;

  /// Share a node to focus the input from outside (a field's label does).
  final FocusNode? focusNode;
  final bool autofocus;

  /// The control's accessible name.
  final String? semanticLabel;

  /// The control's accessible description (a field's description and error).
  final Readable<String?>? semanticHint;

  /// Announced as required (the input does not validate).
  final bool isRequired;

  /// The box's width; null fills the available width (or
  /// [GlazeSize.fieldMinWidth] where there is none).
  final double? width;

  @override
  State<GlazeInput> createState() => _GlazeInputState();
}

class _GlazeInputState extends State<GlazeInput>
    with TickerProviderStateMixin, ReactiveState<GlazeInput>
    implements TextSelectionGestureDetectorBuilderDelegate {
  late final WidgetInput<InputInputs> _inputs = input(_inputsOf(widget), name: 'input.inputs');
  late final InputController _c = InputController(inputs: _inputs.readable, initial: widget.defaultValue);
  final _agent = RawAgentSlot();

  InputInputs _inputsOf(GlazeInput w) =>
      InputInputs(value: w.value, onValueChange: w.onValueChange, disabled: w.disabled, readOnly: w.readOnly);

  late final TextEditingController _controller = TextEditingController.fromValue(_valueFor(_c.text.peek()));

  // The input's own interaction state.
  final Signal<bool> _hovered = signal(false, name: 'input.hovered');
  late final Signal<bool> _focused = signal(_listening.hasFocus, name: 'input.focused');

  Readable<bool> get _off => widget.disabled ?? glazeNo;
  Readable<bool> get _readOnly => widget.readOnly ?? glazeNo;
  Readable<bool> get _invalid => widget.invalid ?? glazeNo;
  // The frame motion's watcher follows whichever `disabled` / `invalid` the input was last given.
  late final WidgetInput<Readable<bool>> _offIn = input(_off, name: 'input.disabled');
  late final WidgetInput<Readable<bool>> _invalidIn = input(_invalid, name: 'input.invalid');

  // 0 → 1, the 80ms fades of the web's transitions.
  late final ControlFrameMotion _motion = ControlFrameMotion(
    this,
    invalid: _invalidIn.peekNow,
    disabled: _offIn.peekNow,
    name: 'input',
  );

  final _stops = <void Function()>[];
  void Function()? _stopText;
  FocusNode? _ownNode;
  FocusNode get _node => widget.focusNode ?? (_ownNode ??= FocusNode(debugLabel: 'GlazeInput'));
  late FocusNode _listening = _node;

  @override
  final GlobalKey<EditableTextState> editableTextKey = GlobalKey<EditableTextState>(debugLabel: 'GlazeInput');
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
    // Outside writes into the controller: a watch apply, never build. The
    // first apply (after the frame) finds the text equal and does nothing.
    _agent.bind(
      () => AgentTarget.of(_c, kind: 'input', label: widget.semanticLabel, actions: InputController.agentActions),
    );
    _stopText = watch(() => _c.text.value, (value, _, _) {
      if (_controller.text != value) _controller.value = _valueFor(value);
    });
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
  void didUpdateWidget(GlazeInput old) {
    super.didUpdateWidget(old);
    _inputs.sync(_inputsOf(widget));
    _offIn.sync(_off);
    _invalidIn.sync(_invalid);
    final node = _node;
    if (!identical(node, _listening)) {
      _listening.removeListener(_onFocus);
      _listening = node;
      node.addListener(_onFocus);
      // Written between frames, not while building.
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
    _stopText?.call();
    for (final stop in _stops) {
      stop();
    }
    _listening.removeListener(_onFocus);
    _controller.dispose();
    _ownNode?.dispose();
    _motion.dispose();
    super.dispose();
  }

  // The controller's listener: an event. It also fires for selection and
  // composing changes; only a text change goes through the funnel.
  void _onController() => rawTextEdited(_controller, _c);

  void _onFocus() => _focused.value = _listening.hasFocus;

  void _clear() {
    _c.clear();
    _node.requestFocus();
  }

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    return LayoutBuilder(
      builder: (context, constraints) {
        final width = widget.width ?? (constraints.hasBoundedWidth ? constraints.maxWidth : t.size.fieldMinWidth);
        return SizedBox(width: width, height: t.size.control, child: _frame(context, t));
      },
    );
  }

  Widget _frame(BuildContext context, GlazeThemeData t) {
    return ControlFrame(
      motion: _motion,
      radius: t.shape.input,
      disabled: _off,
      hovered: _hovered,
      onPress: _node.requestFocus,
      child: Reactive(
        builder: (context) {
          final clear = widget.clearable && !_c.empty.value;
          return Padding(
            padding: EdgeInsetsDirectional.only(start: t.size.px, end: clear ? t.size.px - 4 : t.size.px),
            child: Row(
              spacing: t.size.gap,
              children: [
                if (widget.leadingIcon != null) _leading(t, widget.leadingIcon!),
                Expanded(child: _editable(t)),
                if (clear) _ClearButton(label: widget.clearLabel, locked: _c.locked, onPressed: _clear),
              ],
            ),
          );
        },
      ),
    );
  }

  Widget _leading(GlazeThemeData t, GlazeIconData icon) {
    final c = t.colors;
    return Reactive(
      builder: (context) {
        final wake = _motion.wake.value.value;
        return GlazeIcon(
          icon,
          size: t.size.icon,
          color: Color.lerp(c.mutedForeground, c.foreground, wake),
          strokeWidth: 1.5 + 0.5 * wake,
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
          maxLines: 1,
          obscureText: widget.obscure,
          autocorrect: false,
          enableSuggestions: !widget.obscure,
          readOnly: off || readOnly,
          enableInteractiveSelection: !off,
          showSelectionHandles: false,
          rendererIgnoresPointer: true,
          autofocus: widget.autofocus,
          keyboardType: widget.keyboardType ?? TextInputType.text,
          textInputAction: TextInputAction.done,
          inputFormatters: [
            ...?widget.inputFormatters,
            if (widget.maxLength != null) LengthLimitingTextInputFormatter(widget.maxLength),
          ],
          // Enter keeps focus (a web input does); the callback replaces the
          // default unfocus, and the engine still delivers `onSubmitted`.
          onEditingComplete: () {},
          onSubmitted: widget.onSubmitted,
          textScaler: TextScaler.noScaling,
          mouseCursor: off ? SystemMouseCursors.basic : SystemMouseCursors.text,
        );
        editable = _gestures.buildGestureDetector(behavior: HitTestBehavior.translucent, child: editable);
        editable = DefaultTextEditingShortcuts(child: editable);
        editable = ExcludeFocus(excluding: off, child: editable);
        final placeholder = widget.placeholder;
        final stack = Stack(
          alignment: AlignmentDirectional.centerStart,
          fit: StackFit.passthrough,
          children: [
            if (placeholder != null)
              Reactive(
                builder: (context) => _c.empty.value
                    ? ExcludeSemantics(
                        child: IgnorePointer(
                          child: Text(
                            placeholder,
                            style: style.copyWith(color: t.colors.mutedForeground),
                            maxLines: 1,
                            softWrap: false,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                      )
                    : const SizedBox.shrink(),
              ),
            editable,
          ],
        );
        return Reactive(
          // One node: the field's name, hint and state merge with the text
          // field's own (value, selection, cursor actions).
          builder: (context) => MergeSemantics(
            child: Semantics(
              textField: true,
              enabled: !off,
              readOnly: readOnly,
              obscured: widget.obscure,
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

/// The clear action (`controlFrameStyles.action`): a quiet glyph button on
/// `size.fieldInner` and `shape.fieldButton`, muted ink that turns foreground
/// on hover, the hover and press fills, the 1px outer focus ring on keyboard
/// focus; half strength and inert while the input is locked.
class _ClearButton extends StatelessWidget {
  const _ClearButton({required this.label, required this.locked, required this.onPressed});

  final String label;
  final Readable<bool> locked;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    return GlazePressable(
      onPressed: onPressed,
      disabled: locked,
      focusableWhenDisabled: false,
      semanticLabel: label,
      excludeChildSemantics: true,
      builder: (context, state) => _ClearBody(state: state, theme: t),
    );
  }
}

class _ClearBody extends StatefulWidget {
  const _ClearBody({required this.state, required this.theme});
  final GlazeInteraction state;
  final GlazeThemeData theme;
  @override
  State<_ClearBody> createState() => _ClearBodyState();
}

class _ClearBodyState extends State<_ClearBody> with TickerProviderStateMixin, ReactiveState<_ClearBody> {
  late final GlazeMotion<double> _hover = motionDouble(0, name: 'input.clear.hover');
  late final GlazeMotion<double> _press = motionDouble(0, name: 'input.clear.press');
  final _stops = <void Function()>[];

  @override
  void initState() {
    super.initState();
    final s = widget.state;
    _stops.add(
      watch(() => (hover: s.hovered.value && !s.disabled.value, held: s.pressed.value && !s.disabled.value), (v, _, _) {
        _hover.animateTo(v.hover ? 1 : 0, GlazeTransition.fade);
        _press.animateTo(v.held ? 1 : 0, GlazeTransition.fade);
      }),
    );
  }

  @override
  void dispose() {
    for (final stop in _stops) {
      stop();
    }
    _hover.dispose();
    _press.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = widget.theme;
    final c = t.colors;
    final size = t.size.fieldInner;
    return ReactivePaint(
      painter: _ClearPainter(
        radius: t.shape.fieldButton,
        hoverFill: c.hover,
        pressFill: c.active,
        ring: t.brand.focusRing,
        hover: _hover.value,
        press: _press.value,
        focusVisible: widget.state.focusVisible,
      ),
      child: SizedBox.square(
        dimension: size,
        child: Center(
          child: Reactive(
            builder: (context) => GlazeIcon(
              iconX,
              size: t.size.icon,
              color: Color.lerp(c.mutedForeground, c.foreground, _hover.value.value),
              strokeWidth: 1.5 + 0.5 * _hover.value.value,
            ),
          ),
        ),
      ),
    );
  }
}

class _ClearPainter extends ReactivePainter {
  _ClearPainter({
    required this.radius,
    required this.hoverFill,
    required this.pressFill,
    required this.ring,
    required this.hover,
    required this.press,
    required this.focusVisible,
  });

  final double radius;
  final Color hoverFill;
  final Color pressFill;
  final Color ring;
  final Readable<double> hover;
  final Readable<double> press;
  final Readable<bool> focusVisible;

  @override
  void paint(Canvas canvas, Size size) {
    final box = rrectOf(Offset.zero & size, radius);
    final fill = Color.lerp(GlazeColor.fade(hoverFill, hover.value), pressFill, press.value)!;
    if (fill.a > 0) canvas.drawRRect(box, Paint()..color = fill);
    if (focusVisible.value) paintOuterRing(canvas, box, ring);
  }
}
