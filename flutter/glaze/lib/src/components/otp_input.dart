import 'dart:ui' show FontFeature, SemanticsValidationResult;

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../behavior/agent.dart';
import '../behavior/change.dart';
import '../behavior/otp_input.dart';
import '../foundation/readable.dart';
import '../icons/icon.dart';
import '../motion/motion.dart';
import '../raw/agent.dart';
import '../theme/theme.dart';
import 'control_frame.dart';

/// Which characters a [GlazeOtpInput] accepts (web `pattern`): each character
/// typed or pasted must match, anything else is dropped.
final class GlazeOtpPattern {
  const GlazeOtpPattern._(this._re, this.keyboardType);

  /// A custom pattern: each character must match [re] (like `/[A-F0-9]/i`).
  factory GlazeOtpPattern.regExp(RegExp re, {TextInputType keyboardType = TextInputType.text}) =>
      GlazeOtpPattern._(re, keyboardType);

  /// 0-9 (the default).
  static final digits = GlazeOtpPattern._(RegExp(r'[0-9]'), TextInputType.number);

  /// A-Z and a-z.
  static final letters = GlazeOtpPattern._(RegExp(r'[A-Za-z]'), TextInputType.text);

  /// 0-9, A-Z and a-z.
  static final alphanumeric = GlazeOtpPattern._(RegExp(r'[0-9A-Za-z]'), TextInputType.text);

  final RegExp _re;

  /// The keyboard the pattern asks for.
  final TextInputType keyboardType;

  /// Whether one character is accepted.
  bool accepts(String char) => _re.hasMatch(char);
}

/// A one-time code (web `OTPInput`, `src/components/otp-input.tsx`): a box per
/// character in the control frame's vocabulary (hairline ring, the neutral
/// focus ring on the box typing goes to, the danger ring while [invalid], half
/// strength while [disabled]), the character centered in tabular figures and a
/// blinking caret in an empty active box. [groups] arranges the boxes with a
/// dash between runs (`[3, 3]` for 123-456).
///
/// Like UI SDK's, one [EditableText] holds the whole code and the boxes only
/// draw it: IME, paste, Cmd+V, undo and selection are the text field's. The
/// text field is invisible and lies over the boxes. A multi-character paste
/// replaces the whole code; characters the [pattern] rejects (spaces, dashes)
/// are dropped and the rest is cut to [length].
///
/// **Keys.** Typing fills the active box and moves on, Backspace deletes, Left
/// and Right move the active box, Home and End jump to the first box and the
/// first empty one (the last when full). A press on a box makes it active.
///
/// **State** (UI SDK `value` / `defaultValue` / `onValueChange`). [value] is
/// the controlled code: read, never written; the app writes its own source in
/// [onValueChange] (`value: s, onValueChange: (v, _) => s.value = v`). Without
/// it the input owns the code, starting at [defaultValue]. A code the app
/// writes is filtered by [pattern] and [length] for display (an uncontrolled
/// code is corrected to the result). [onValueCommit] runs each time a
/// change the user or an agent makes leaves the code full: typing, paste, and
/// also replacing a character of a full code; deleting does not.
class GlazeOtpInput extends StatefulWidget {
  const GlazeOtpInput({
    super.key,
    this.length = 6,
    this.value,
    this.defaultValue = '',
    this.pattern,
    this.normalize,
    this.groups,
    this.onValueChange,
    this.onValueCommit,
    this.disabled,
    this.invalid,
    this.obscure = false,
    this.autofocus = false,
    this.focusNode,
    this.semanticLabel,
    this.semanticHint,
    this.isRequired = false,
  }) : assert(length > 0);

  /// How many characters, one box each.
  final int length;

  /// The code, controlled: read, never written. Null: the input owns its own.
  final Readable<String>? value;

  /// The code at first, when uncontrolled.
  final String defaultValue;

  /// The accepted characters. Null: [GlazeOtpPattern.digits].
  final GlazeOtpPattern? pattern;

  /// Maps what is typed, pasted or written before [pattern] filters it and
  /// before it reaches [value]: `(s) => s.toUpperCase()` for an upper-case
  /// code typed in lower case. Null: as typed.
  final String Function(String text)? normalize;

  /// The runs of boxes, a dash between: `[3, 3]`. There is always one box per
  /// character of [length]; counts past it are dropped and boxes left over
  /// form a last run. Null: one run.
  final List<int>? groups;

  /// The user (or an agent) changed the code (`input-change`, `paste`,
  /// `imperative`). The edit is already in the field when this runs (the text
  /// field applies it first): `details.cancel()` brings the previous code
  /// back, `details.override(code)` replaces it. Not called for a write to
  /// the app's own source.
  final GlazeChangeCallback<String, OtpChangeReason>? onValueChange;

  /// A change left the code full (UI SDK `onValueCommit`): typing, paste, an
  /// agent's `setCode`, and replacing a character of a full code; deleting
  /// does not. After the write, with the code and the reason. A write to
  /// [value] does not run it.
  final GlazeCommitCallback<String, OtpChangeReason>? onValueCommit;

  /// No focus, no pointer, half strength.
  final Readable<bool>? disabled;

  /// The danger ring and `invalid` semantics (a code the server rejected).
  final Readable<bool>? invalid;

  /// Draws bullets instead of the characters; the value is not read out.
  final bool obscure;
  final bool autofocus;

  /// Share a node to focus the input from outside (a field's label does).
  final FocusNode? focusNode;

  /// The control's accessible name.
  final String? semanticLabel;

  /// The control's accessible description (a field's description and error).
  final Readable<String?>? semanticHint;

  /// Announced as required.
  final bool isRequired;

  @override
  State<GlazeOtpInput> createState() => _GlazeOtpInputState();
}

typedef _Snap = ({String text, int start, int end});

class _MoveIntent extends Intent {
  const _MoveIntent(this.to);
  final _Move to;
}

enum _Move { left, right, home, end }

class _GlazeOtpInputState extends State<GlazeOtpInput> with TickerProviderStateMixin, ReactiveState<GlazeOtpInput> {
  late final WidgetInput<OtpInputInputs> _inputs = input(_inputsOf(widget), name: 'otp.inputs');
  late final OtpInputController _c = OtpInputController(inputs: _inputs.readable, initial: widget.defaultValue);
  final _agent = RawAgentSlot();
  GlazeOtpPattern get _pattern => widget.pattern ?? GlazeOtpPattern.digits;

  OtpInputInputs _inputsOf(GlazeOtpInput w) => OtpInputInputs(
    length: w.length,
    accepts: (w.pattern ?? GlazeOtpPattern.digits).accepts,
    normalize: w.normalize,
    value: w.value,
    onValueChange: w.onValueChange,
    onValueCommit: w.onValueCommit,
    disabled: w.disabled,
  );

  late final TextEditingController _controller = TextEditingController.fromValue(
    _fit(
      TextEditingValue(
        text: _c.value.peek(),
        selection: TextSelection.collapsed(offset: _c.value.peek().length),
      ),
    ),
  );
  late final Signal<_Snap> _snap = signal(_snapOf(_controller.value), name: 'otp.snap');
  late final Signal<bool> _focused = signal(_listening.hasFocus, name: 'otp.focused');

  Readable<bool> get _off => widget.disabled ?? glazeNo;
  Readable<bool> get _invalid => widget.invalid ?? glazeNo;

  FocusNode? _ownNode;
  FocusNode get _node => widget.focusNode ?? (_ownNode ??= FocusNode(debugLabel: 'GlazeOtpInput'));
  late FocusNode _listening = _node;
  void Function()? _stopValue;

  // The active box before the text field last moved the selection itself.
  int _last = 0;

  // The edit being applied is a multi-character insertion (a paste).
  bool _pasting = false;

  static _Snap _snapOf(TextEditingValue v) {
    final s = v.selection;
    return (text: v.text, start: s.isValid ? s.start : v.text.length, end: s.isValid ? s.end : v.text.length);
  }

  /// The value the boxes can show: filtered, cut to the length, and the
  /// selection either one box's character or the caret after the last one.
  TextEditingValue _fit(TextEditingValue v) {
    final base = v.selection.isValid ? v.selection.start : v.text.length;
    final before = _c.fit(v.text.substring(0, base.clamp(0, v.text.length)));
    return _place(_c.fit(v.text), before.length);
  }

  TextEditingValue _place(String text, int offset) {
    final n = text.length;
    final o = offset.clamp(0, n);
    final TextSelection selection;
    if (o < n) {
      selection = TextSelection(baseOffset: o, extentOffset: o + 1);
    } else if (n < widget.length) {
      selection = TextSelection.collapsed(offset: n);
    } else {
      selection = TextSelection(baseOffset: n - 1, extentOffset: n);
    }
    return TextEditingValue(text: text, selection: selection);
  }

  @override
  void initState() {
    super.initState();
    _last = _controller.selection.start;
    _controller.addListener(_onController);
    _listening.addListener(_onFocus);
    // Outside writes: filter, show, and correct the signal. The first apply
    // finds the controller equal and only corrects a signal that held more
    // than the boxes take.
    _agent.bind(
      () =>
          AgentTarget.of(_c, kind: 'otp-input', label: widget.semanticLabel, actions: OtpInputController.agentActions),
    );
    _stopValue = watch(() => _c.value.value, (value, _, _) {
      final fitted = _fit(
        TextEditingValue(
          text: value,
          selection: TextSelection.collapsed(offset: value.length),
        ),
      );
      if (_controller.text != fitted.text) _controller.value = fitted;
      if (fitted.text != value) _c.requestFitted(fitted.text);
    });
  }

  @override
  void didUpdateWidget(GlazeOtpInput old) {
    super.didUpdateWidget(old);
    _inputs.sync(_inputsOf(widget));
    if (old.length != widget.length || old.pattern != widget.pattern) {
      _controller.value = _fit(_controller.value);
    }
    final node = _node;
    if (!identical(node, _listening)) {
      _listening.removeListener(_onFocus);
      _listening = node;
      node.addListener(_onFocus);
      _focused.value = node.hasFocus;
      if (widget.focusNode != null) {
        _ownNode?.dispose();
        _ownNode = null;
      }
    }
  }

  @override
  void dispose() {
    _agent.dispose();
    _stopValue?.call();
    _listening.removeListener(_onFocus);
    _controller.dispose();
    _ownNode?.dispose();
    super.dispose();
  }

  // The controller's listener: an event, also for selection changes.
  void _onController() {
    final v = _controller.value;
    final sel = v.selection;
    // Only a box's character or the caret after the last one is a selection:
    // the text field's own (select all on focus, a range, a caret in the
    // middle) goes back to the box that was active.
    final long = sel.isValid && sel.end - sel.start > 1;
    final fitted = _place(v.text, !sel.isValid ? v.text.length : (long ? _last : sel.start));
    if (fitted.selection.start != sel.start || fitted.selection.end != sel.end) {
      _controller.value = fitted;
      return;
    }
    _last = sel.start;
    _snap.value = _snapOf(v);
    final text = v.text;
    if (text == _c.value.peek()) return;
    final paste = _pasting;
    _pasting = false;
    _c.requestValue(
      text,
      reason: paste ? OtpChangeReason.paste : OtpChangeReason.inputChange,
      source: ChangeSource.keyboard,
    );
    // The field shows what the funnel decided (a cancel brings the code back).
    final decided = _c.value.peek();
    if (_controller.text != decided) {
      final shown = TextEditingValue(
        text: decided,
        selection: TextSelection.collapsed(offset: decided.length),
      );
      _controller.value = _fit(shown);
    }
  }

  void _onFocus() => _focused.value = _listening.hasFocus;

  void _select(int offset) {
    final v = _controller.value;
    _controller.value = _place(v.text, offset);
  }

  void _activate(int index) {
    if (_off.peek()) return;
    _select(index);
    _node.requestFocus();
  }

  int get _active => _snap.peek().start;

  void _move(_Move to) {
    final n = _controller.text.length;
    switch (to) {
      case _Move.left:
        _select(_active - 1);
      case _Move.right:
        _select(_active + 1);
      case _Move.home:
        _select(0);
      case _Move.end:
        _select(n);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    return Semantics(
      container: true,
      child: _semantic(
        t,
        // A press in a gap or on the dash focuses the code too.
        Listener(
          behavior: HitTestBehavior.translucent,
          onPointerDown: (_) {
            if (!_off.peek()) _node.requestFocus();
          },
          child: TextFieldTapRegion(
            child: Stack(
              children: [
                _cells(t),
                Positioned.fill(child: IgnorePointer(child: _editable(t))),
              ],
            ),
          ),
        ),
      ),
    );
  }

  // The runs of box indexes.
  List<List<int>> _runs() {
    final length = widget.length;
    final out = <List<int>>[];
    var next = 0;
    for (final count in widget.groups ?? const <int>[]) {
      final run = <int>[];
      while (run.length < count && next < length) {
        run.add(next++);
      }
      if (run.isNotEmpty) out.add(run);
    }
    if (next < length) out.add([for (var i = next; i < length; i++) i]);
    return out;
  }

  Widget _cells(GlazeThemeData t) {
    final runs = _runs();
    return Row(
      mainAxisSize: MainAxisSize.min,
      spacing: t.size.gap,
      children: [
        for (var r = 0; r < runs.length; r++) ...[
          if (r > 0)
            ExcludeSemantics(
              child: GlazeIcon(iconMinus, size: t.size.icon, color: t.colors.mutedForeground),
            ),
          Row(
            mainAxisSize: MainAxisSize.min,
            spacing: 6,
            children: [
              for (final i in runs[r])
                _OtpCell(
                  key: ValueKey(i),
                  index: i,
                  snap: _snap,
                  focused: _focused,
                  invalid: _invalid,
                  disabled: _off,
                  obscure: widget.obscure,
                  onPress: () => _activate(i),
                ),
            ],
          ),
        ],
      ],
    );
  }

  Widget _editable(GlazeThemeData t) {
    const clear = Color(0x00000000);
    final style = t.text.control.copyWith(color: clear);
    return Reactive(
      builder: (context) {
        final off = _off.value;
        Widget editable = EditableText(
          controller: _controller,
          focusNode: _node,
          style: style,
          cursorColor: clear,
          backgroundCursorColor: t.colors.muted,
          selectionColor: clear,
          cursorWidth: 0,
          cursorOpacityAnimates: false,
          maxLines: 1,
          obscureText: widget.obscure,
          autocorrect: false,
          enableSuggestions: false,
          readOnly: off,
          enableInteractiveSelection: !off,
          showSelectionHandles: false,
          rendererIgnoresPointer: true,
          autofocus: widget.autofocus,
          keyboardType: _pattern.keyboardType,
          textInputAction: TextInputAction.done,
          inputFormatters: [_OtpFormatter(this)],
          onEditingComplete: () {},
          textScaler: TextScaler.noScaling,
        );
        editable = Shortcuts(
          shortcuts: const {
            SingleActivator(LogicalKeyboardKey.arrowLeft): _MoveIntent(_Move.left),
            SingleActivator(LogicalKeyboardKey.arrowRight): _MoveIntent(_Move.right),
            SingleActivator(LogicalKeyboardKey.home): _MoveIntent(_Move.home),
            SingleActivator(LogicalKeyboardKey.end): _MoveIntent(_Move.end),
          },
          child: Actions(
            actions: {
              _MoveIntent: CallbackAction<_MoveIntent>(
                onInvoke: (i) {
                  _move(i.to);
                  return null;
                },
              ),
            },
            child: editable,
          ),
        );
        editable = DefaultTextEditingShortcuts(child: editable);
        return ExcludeFocus(excluding: off, child: editable);
      },
    );
  }

  Widget _semantic(GlazeThemeData t, Widget child) {
    return Reactive(
      builder: (context) {
        final off = _off.value;
        final invalid = _invalid.value && !off;
        // One node: the name, hint and state merge with the text field's own.
        return MergeSemantics(
          child: Semantics(
            textField: true,
            enabled: !off,
            obscured: widget.obscure,
            isRequired: widget.isRequired ? true : null,
            validationResult: invalid ? SemanticsValidationResult.invalid : SemanticsValidationResult.none,
            label: widget.semanticLabel,
            hint: widget.semanticHint?.value,
            child: child,
          ),
        );
      },
    );
  }
}

/// Filters, cuts and places the selection (see `_fit`); a multi-character
/// insertion (a paste) replaces the whole code.
class _OtpFormatter extends TextInputFormatter {
  _OtpFormatter(this._state);
  final _GlazeOtpInputState _state;

  @override
  TextEditingValue formatEditUpdate(TextEditingValue old, TextEditingValue next) {
    final removed = old.selection.isValid ? old.selection.end - old.selection.start : 0;
    final inserted = next.text.length - (old.text.length - removed);
    if (old.selection.isValid && inserted > 1) {
      _state._pasting = true;
      final start = old.selection.start;
      if (start + inserted <= next.text.length) {
        final code = next.text.substring(start, start + inserted);
        return _state._fit(
          TextEditingValue(
            text: code,
            selection: TextSelection.collapsed(offset: code.length),
          ),
        );
      }
    }
    return _state._fit(next);
  }
}

class _OtpCell extends StatefulWidget {
  const _OtpCell({
    super.key,
    required this.index,
    required this.snap,
    required this.focused,
    required this.invalid,
    required this.disabled,
    required this.obscure,
    required this.onPress,
  });

  final int index;
  final Readable<_Snap> snap;
  final Readable<bool> focused;
  final Readable<bool> invalid;
  final Readable<bool> disabled;
  final bool obscure;
  final VoidCallback onPress;

  @override
  State<_OtpCell> createState() => _OtpCellState();
}

class _OtpCellState extends State<_OtpCell> with TickerProviderStateMixin, ReactiveState<_OtpCell> {
  final Signal<bool> _hovered = signal(false, name: 'otp.cell.hovered');
  // The watcher follows whichever `invalid` / `disabled` the cell was last given.
  late final WidgetInput<Readable<bool>> _invalidIn = input(widget.invalid, name: 'otp.cell.invalid');
  late final WidgetInput<Readable<bool>> _disabledIn = input(widget.disabled, name: 'otp.cell.disabled');
  late final ControlFrameMotion _motion = ControlFrameMotion(
    this,
    invalid: _invalidIn.peekNow,
    disabled: _disabledIn.peekNow,
    name: 'otp.cell',
  );
  void Function()? _stop;

  bool _isActive(_Snap s, bool focused) => focused && s.start == widget.index;

  @override
  void initState() {
    super.initState();
    _stop = watch(
      () => ControlFrameMotion.target(
        hovered: false,
        focused: _isActive(widget.snap.value, widget.focused.value),
        invalid: _invalidIn.now,
        disabled: _disabledIn.now,
      ),
      (v, _, _) {
        _motion.animate(v);
      },
    );
  }

  @override
  void didUpdateWidget(_OtpCell old) {
    super.didUpdateWidget(old);
    _invalidIn.sync(widget.invalid);
    _disabledIn.sync(widget.disabled);
  }

  @override
  void dispose() {
    _stop?.call();
    _motion.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final style = t.text.title.copyWith(fontFeatures: const [FontFeature.tabularFigures()]);
    final still = EditableText.debugDeterministicCursor || glazeReducedMotion(context);
    return SizedBox.square(
      dimension: t.size.control,
      child: ControlFrame(
        motion: _motion,
        radius: t.shape.input,
        disabled: widget.disabled,
        hovered: _hovered,
        onPress: widget.onPress,
        child: Center(
          child: Reactive(
            builder: (context) {
              final s = widget.snap.value;
              final i = widget.index;
              if (i < s.text.length) {
                return ExcludeSemantics(
                  child: Text(widget.obscure ? '•' : s.text[i], style: style, maxLines: 1, softWrap: false),
                );
              }
              if (_isActive(s, widget.focused.value) && !widget.disabled.value) {
                return ReactivePaint(
                  painter: _CaretPainter(t.colors.foreground, still),
                  child: SizedBox(width: 1, height: t.text.control.fontSize! * 1.2),
                );
              }
              return const SizedBox.shrink();
            },
          ),
        ),
      ),
    );
  }
}

/// The caret an empty active box draws: one blink a second, a step, not a
/// fade (web: half the loop token). Steady under reduced motion.
class _CaretPainter extends ReactivePainter {
  _CaretPainter(this.color, this.still);
  final Color color;
  final bool still;

  static final Readable<double> _phase = Pulse.phase(const Duration(milliseconds: 1000));

  @override
  void paint(Canvas canvas, Size size) {
    if (!still && _phase.value >= 0.5) return;
    canvas.drawRect(Offset.zero & size, Paint()..color = color);
  }
}
