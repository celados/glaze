import 'dart:ui' show SemanticsValidationResult;

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../behavior/agent.dart';
import '../behavior/change.dart';
import '../behavior/input.dart';
import '../behavior/token_input.dart';
import '../foundation/interaction.dart';
import '../foundation/readable.dart';
import '../icons/icon.dart';
import '../raw/agent.dart';
import '../theme/color.dart';
import '../theme/theme.dart';
import 'control_frame.dart';

bool _isString<T>() => <String>[] is List<T>;

String _defaultRemoveLabel(String label) => 'Remove $label';

/// The Fluid token input (web `TokenInput` / `TokenInputEditor`,
/// `src/components/token-input.tsx`, `src/styles/token-input.stylex.ts`), on
/// [EditableText]: a field box holding tokens (tags, people, files) as chips
/// beside a one-line draft. No Material, no platform toolbar; the box is
/// [GlazeInput]'s frame.
///
/// **Adding.** Enter, or a typed [separators] character (a comma), turns the
/// draft into a token with [parse]; a paste of "a, b, c" adds three. A draft
/// [parse] or [validate] rejects, a duplicate (unless [allowDuplicates]) and
/// anything past [maxTokens] stays in the draft and reaches [onRejected].
/// While an IME composes, nothing is added.
///
/// **Removing and moving.** Backspace or Left with the caret at the start of
/// the draft selects the last token (a ring on the chip; focus stays in the
/// field); Backspace or Delete removes the selected token; Left and Right move
/// the selection and Right past the last one returns to the draft. A chip's
/// remove button removes it; a [disabled] or [readOnly] field shows no remove
/// buttons.
///
/// **State** (UI SDK `value` / `defaultValue` / `onValueChange`). [value] is
/// the controlled token list: read, never written; the app writes its own
/// source in [onValueChange] (`value: s, onValueChange: (v, _) => s.value =
/// v`). Without it the control owns the tokens, starting at [defaultValue].
/// [onValueChange] runs for changes the user makes to the tokens, before the
/// write. The draft (the text being typed) has the same trio:
/// [inputValue] / [defaultInputValue] / [onInputValueChange]. (UI SDK's
/// TokenInput keeps its draft inside its one value; this chips control
/// splits them, so the draft is a second state.)
///
/// The box grows a row at a time up to eight rows of chips, then scrolls.
class GlazeTokenInput<T> extends StatefulWidget {
  GlazeTokenInput({
    super.key,
    this.value,
    this.defaultValue = const [],
    this.inputValue,
    this.defaultInputValue = '',
    this.onInputValueChange,
    this.placeholder,
    this.parse,
    this.validate,
    this.tokenLabel,
    this.separators = const [',', '，'],
    this.allowDuplicates = false,
    this.maxTokens,
    this.disabled,
    this.readOnly,
    this.invalid,
    this.onValueChange,
    this.onRejected,
    this.removeLabel = _defaultRemoveLabel,
    this.focusNode,
    this.autofocus = false,
    this.semanticLabel,
    this.semanticHint,
    this.isRequired = false,
    this.width,
  }) : assert(parse != null || _isString<T>(), 'GlazeTokenInput<T> needs a parse unless T is String.'),
       assert(maxTokens == null || maxTokens > 0, 'maxTokens must be positive');

  /// The tokens, controlled: read, never written. Null: the control owns its
  /// own. Replace the list (never mutate it) to change it.
  final Readable<List<T>>? value;

  /// The tokens at first, when uncontrolled.
  final List<T> defaultValue;

  /// The draft, controlled: the text being typed, before it becomes a token.
  /// Read, never written; the app writes its own source in
  /// [onInputValueChange]. Null: the control owns the draft.
  final Readable<String>? inputValue;

  /// The draft at first, when it is uncontrolled.
  final String defaultInputValue;

  /// The draft is about to change (typing, paste, a token made from it):
  /// `details.cancel()` brings the previous draft back,
  /// `details.override(t)` replaces it. Not called for a write to the app's
  /// own source.
  final GlazeChangeCallback<String, InputChangeReason>? onInputValueChange;

  /// Muted text while there is no token and no draft.
  final String? placeholder;

  /// Makes a token from a draft (trimmed, never empty); null rejects it. For
  /// `String` tokens it defaults to the trimmed draft.
  final T? Function(String draft)? parse;

  /// A second gate on a parsed token; false rejects it.
  final bool Function(T token)? validate;

  /// The chip's text and the token's accessible name. Defaults to `toString`.
  final String Function(T token)? tokenLabel;

  /// Typed or pasted characters that end a token.
  final List<String> separators;

  /// Whether an equal token (`==`) may be added twice.
  final bool allowDuplicates;

  /// The most tokens; past it a draft is rejected.
  final int? maxTokens;

  /// No focus, no pointer, half strength, no remove buttons.
  final Readable<bool>? disabled;

  /// Focusable and selectable, but tokens cannot change.
  final Readable<bool>? readOnly;

  /// The danger ring and `invalid` semantics.
  final Readable<bool>? invalid;

  /// The user (or an agent) added or removed tokens; the new list, asked
  /// before the write: `details.cancel()` keeps the list (an added draft
  /// stays in the field), `details.override(list)` writes another one. One
  /// paste is one call. Not called for a write to the app's own source.
  final GlazeChangeCallback<List<T>, TokenInputChangeReason>? onValueChange;

  /// A draft was not added (unparsable, invalid, a duplicate or the list is
  /// full): the app may say why. The draft stays in the field.
  final ValueChanged<String>? onRejected;

  /// The remove button's accessible name, from the token's label.
  final String Function(String tokenLabel) removeLabel;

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
  State<GlazeTokenInput<T>> createState() => _GlazeTokenInputState<T>();
}

class _GlazeTokenInputState<T> extends State<GlazeTokenInput<T>>
    with TickerProviderStateMixin, ReactiveState<GlazeTokenInput<T>>
    implements TextSelectionGestureDetectorBuilderDelegate {
  late final WidgetInput<TokenInputInputs<T>> _inputs = input(_inputsOf(widget), name: 'tokenInput.inputs');
  late final TokenInputController<T> _c = TokenInputController<T>(
    inputs: _inputs.readable,
    initial: widget.defaultValue,
  );
  final _agent = RawAgentSlot();

  TokenInputInputs<T> _inputsOf(GlazeTokenInput<T> w) => TokenInputInputs<T>(
    value: w.value,
    onValueChange: w.onValueChange,
    parse: w.parse,
    validate: w.validate,
    tokenLabel: w.tokenLabel,
    allowDuplicates: w.allowDuplicates,
    maxTokens: w.maxTokens,
    onRejected: w.onRejected,
    disabled: w.disabled,
    readOnly: w.readOnly,
  );

  // The draft is a text state with its own funnel: an InputController over
  // `inputValue` / `onInputValueChange`.
  late final WidgetInput<InputInputs> _draftInputs = input(_draftInputsOf(widget), name: 'tokenInput.draftInputs');
  late final InputController _draftC = InputController(
    inputs: _draftInputs.readable,
    initial: widget.defaultInputValue,
  );

  InputInputs _draftInputsOf(GlazeTokenInput<T> w) =>
      InputInputs(value: w.inputValue, onValueChange: w.onInputValueChange);

  late final TextEditingController _controller = TextEditingController.fromValue(_valueFor(_draftC.text.peek()));
  late final Computed<bool> _empty = computed(
    () => _draftC.text.value.isEmpty && _c.tokens.value.isEmpty,
    name: 'tokenInput.empty',
  );

  final Signal<bool> _hovered = signal(false, name: 'tokenInput.hovered');
  late final Signal<bool> _focused = signal(_listening.hasFocus, name: 'tokenInput.focused');

  Readable<bool> get _off => widget.disabled ?? glazeNo;
  Readable<bool> get _readOnly => widget.readOnly ?? glazeNo;
  Readable<bool> get _invalid => widget.invalid ?? glazeNo;
  // The frame motion's watcher follows whichever `disabled` / `invalid` the field was last given.
  late final WidgetInput<Readable<bool>> _offIn = input(_off, name: 'tokenInput.disabled');
  late final WidgetInput<Readable<bool>> _invalidIn = input(_invalid, name: 'tokenInput.invalid');

  late final ControlFrameMotion _motion = ControlFrameMotion(
    this,
    invalid: _invalidIn.peekNow,
    disabled: _offIn.peekNow,
    name: 'tokenInput',
  );

  final _stops = <void Function()>[];
  FocusNode? _ownNode;
  FocusNode get _node => widget.focusNode ?? (_ownNode ??= FocusNode(debugLabel: 'GlazeTokenInput'));
  late FocusNode _listening = _node;

  @override
  final GlobalKey<EditableTextState> editableTextKey = GlobalKey<EditableTextState>(debugLabel: 'GlazeTokenInput');
  @override
  bool get forcePressEnabled => false;
  @override
  bool get selectionEnabled => !_off.peek();
  late final TextSelectionGestureDetectorBuilder _gestures = TextSelectionGestureDetectorBuilder(delegate: this);

  late final ScrollController _scroll = ScrollController();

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
      () => AgentTarget.of(
        _c,
        kind: 'token-input',
        label: widget.semanticLabel,
        actions: TokenInputController.agentActions<T>(),
      ),
    );
    _stops.add(
      watch(() => _draftC.text.value, (value, _, _) {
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
  void didUpdateWidget(GlazeTokenInput<T> old) {
    super.didUpdateWidget(old);
    _inputs.sync(_inputsOf(widget));
    _draftInputs.sync(_draftInputsOf(widget));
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
    _scroll.dispose();
    _ownNode?.dispose();
    _motion.dispose();
    super.dispose();
  }

  void _onController() {
    final value = _controller.text;
    if (value == _draftC.text.peek()) return;
    _draftC.requestText(value, reason: InputChangeReason.inputChange, source: ChangeSource.keyboard);
    // The field shows what the funnel decided (a cancel, an override, a
    // controlled draft the app has not followed).
    final decided = _draftC.text.peek();
    if (decided != value) {
      _controller.value = _valueFor(decided);
      return;
    }
    // Typing leaves the selected token.
    _c.select(null);
  }

  void _onFocus() {
    final has = _listening.hasFocus;
    _focused.value = has;
    if (!has) _c.select(null);
  }

  // ---- Tokens -------------------------------------------------------------

  /// Adds the tokens [drafts] make as one change (`onRejected` hears the
  /// ones the rules refuse); returns the drafts that stay in the field.
  List<String> _add(List<String> drafts, {required TokenInputChangeReason reason}) =>
      _c.addDrafts(drafts, reason: reason, source: ChangeSource.keyboard).kept;

  // Enter (or the platform's done): the draft becomes a token, or stays.
  void _submitDraft() {
    if (_c.locked.peek()) return;
    final composing = _controller.value.composing;
    if (composing.isValid && !composing.isCollapsed) return;
    final draft = _controller.text;
    final kept = _add([draft], reason: TokenInputChangeReason.inputChange);
    if (draft.trim().isNotEmpty && kept.isEmpty) _controller.value = TextEditingValue.empty;
  }

  /// Runs on every edit before the controller takes it: a separator ends a
  /// token. A typed one (one character in) commits the text before it; a
  /// paste commits every part. A rejected part stays in the draft.
  TextEditingValue _splitDraft(TextEditingValue oldValue, TextEditingValue value) {
    if (_c.locked.peek() || widget.separators.isEmpty) return value;
    if (value.composing.isValid && !value.composing.isCollapsed) return value;
    final text = value.text;
    if (!widget.separators.any(text.contains)) return value;
    final parts = text.split(RegExp(widget.separators.map(RegExp.escape).join('|')));
    final typed = text.length - oldValue.text.length == 1;
    final complete = typed ? parts.sublist(0, parts.length - 1) : parts;
    final rest = typed ? parts.last : '';
    final kept = _add(complete, reason: typed ? TokenInputChangeReason.inputChange : TokenInputChangeReason.paste);
    final next = [...kept, if (rest.isNotEmpty) rest].join(', ');
    return _valueFor(next);
  }

  // ---- Keys ---------------------------------------------------------------

  // Runs before the text shortcuts. The tokens are never focused: the caret
  // moves past them, and the selected one is a ring in the editor's focus.
  KeyEventResult _onKey(FocusNode node, KeyEvent event) {
    if (event is KeyUpEvent) return KeyEventResult.ignored;
    if (_c.locked.peek()) return KeyEventResult.ignored;
    final keyboard = HardwareKeyboard.instance;
    if (keyboard.isShiftPressed || keyboard.isAltPressed || keyboard.isControlPressed || keyboard.isMetaPressed) {
      return KeyEventResult.ignored;
    }
    final composing = _controller.value.composing;
    if (composing.isValid && !composing.isCollapsed) return KeyEventResult.ignored;
    final key = event.logicalKey;
    final count = _c.tokens.peek().length;
    final selected = _c.selected.peek();

    if (selected != null) {
      if (key == LogicalKeyboardKey.backspace || key == LogicalKeyboardKey.delete) {
        _c.removeAt(selected, reason: TokenInputChangeReason.inputChange, source: ChangeSource.keyboard);
        return KeyEventResult.handled;
      }
      if (key == LogicalKeyboardKey.arrowLeft) {
        _c.selectPrevious();
        return KeyEventResult.handled;
      }
      if (key == LogicalKeyboardKey.arrowRight) {
        _c.selectNext();
        return KeyEventResult.handled;
      }
      if (key == LogicalKeyboardKey.escape) {
        _c.select(null);
        return KeyEventResult.handled;
      }
      _c.select(null);
      return KeyEventResult.ignored;
    }

    final sel = _controller.selection;
    final atStart = sel.isValid && sel.isCollapsed && sel.baseOffset == 0;
    if (count > 0 && atStart && (key == LogicalKeyboardKey.backspace || key == LogicalKeyboardKey.arrowLeft)) {
      _c.selectLast();
      return KeyEventResult.handled;
    }
    return KeyEventResult.ignored;
  }

  // ---- Build --------------------------------------------------------------

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final line = t.size.text * t.size.bodyLine;
    final pad = (t.size.control - line) / 2;
    return LayoutBuilder(
      builder: (context, constraints) {
        final width = widget.width ?? (constraints.hasBoundedWidth ? constraints.maxWidth : t.size.fieldMinWidth);
        return SizedBox(
          width: width,
          child: ControlFrame(
            motion: _motion,
            radius: t.shape.input,
            disabled: _off,
            hovered: _hovered,
            onPress: _node.requestFocus,
            child: ConstrainedBox(
              constraints: BoxConstraints(minHeight: t.size.control, maxHeight: line * 8 + pad * 2),
              child: ListView(
                controller: _scroll,
                shrinkWrap: true,
                padding: EdgeInsets.symmetric(horizontal: t.size.px, vertical: pad),
                children: [_content(t)],
              ),
            ),
          ),
        );
      },
    );
  }

  Widget _content(GlazeThemeData t) {
    return Reactive(
      builder: (context) {
        final tokens = _c.tokens.value;
        final locked = _c.locked.value;
        final selected = _c.selected.value;
        return Wrap(
          spacing: 4,
          runSpacing: 2,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            for (var i = 0; i < tokens.length; i++)
              _TokenChip(
                key: ValueKey(i),
                label: _c.labelOf(tokens[i]),
                removeLabel: widget.removeLabel(_c.labelOf(tokens[i])),
                selected: selected == i,
                removable: !locked,
                onSelect: () {
                  if (locked) return;
                  _c.select(i);
                  _node.requestFocus();
                },
                onRemove: (source) {
                  _c.removeAt(i, source: source);
                  _node.requestFocus();
                },
              ),
            ConstrainedBox(
              // The draft sits after the last chip and takes what it needs; with
              // no chip it takes the whole line.
              constraints: BoxConstraints(minWidth: tokens.isEmpty ? double.infinity : 48),
              child: IntrinsicWidth(child: _editable(t)),
            ),
          ],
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
          autocorrect: false,
          readOnly: off || readOnly,
          enableInteractiveSelection: !off,
          showSelectionHandles: false,
          rendererIgnoresPointer: true,
          autofocus: widget.autofocus,
          keyboardType: TextInputType.text,
          textInputAction: TextInputAction.done,
          inputFormatters: [TextInputFormatter.withFunction(_splitDraft)],
          // Enter keeps focus; the draft becomes a token.
          onEditingComplete: () {},
          onSubmitted: (_) => _submitDraft(),
          textScaler: TextScaler.noScaling,
          mouseCursor: off ? SystemMouseCursors.basic : SystemMouseCursors.text,
        );
        editable = _gestures.buildGestureDetector(behavior: HitTestBehavior.translucent, child: editable);
        editable = Focus(canRequestFocus: false, skipTraversal: true, onKeyEvent: _onKey, child: editable);
        editable = DefaultTextEditingShortcuts(child: editable);
        editable = ExcludeFocus(excluding: off, child: editable);
        final placeholder = widget.placeholder;
        final stack = Stack(
          alignment: AlignmentDirectional.centerStart,
          fit: StackFit.passthrough,
          children: [
            if (placeholder != null)
              Reactive(
                builder: (context) => _empty.value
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
          builder: (context) => MergeSemantics(
            child: Semantics(
              textField: true,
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

/// A token chip (`tokenInputStyles.token`): the tag chip, 22px tall, caption
/// text on the muted fill, ringed in the brand focus ring and tinted while
/// selected. The remove button (16px, a 12px X) is a named button; it is not
/// there while the field is locked.
class _TokenChip extends StatelessWidget {
  const _TokenChip({
    super.key,
    required this.label,
    required this.removeLabel,
    required this.selected,
    required this.removable,
    required this.onSelect,
    required this.onRemove,
  });

  final String label;
  final String removeLabel;
  final bool selected;
  final bool removable;
  final VoidCallback onSelect;
  final ValueChanged<ChangeSource> onRemove;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final c = t.colors;
    final radius = BorderRadius.circular(t.shape.small);
    return Semantics(
      container: true,
      label: label,
      selected: selected,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onSelect,
        child: MouseRegion(
          cursor: SystemMouseCursors.basic,
          child: DecoratedBox(
            decoration: BoxDecoration(
              color: selected ? t.colors.active : c.muted,
              borderRadius: radius,
              border: selected ? Border.all(color: t.brand.focusRing, strokeAlign: BorderSide.strokeAlignInside) : null,
            ),
            child: SizedBox(
              height: 22,
              child: Padding(
                padding: EdgeInsetsDirectional.only(start: 6, end: removable ? 3 : 6),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  spacing: 4,
                  children: [
                    Flexible(
                      child: ExcludeSemantics(
                        child: Text(
                          label,
                          style: t.text.caption.copyWith(color: c.foreground),
                          maxLines: 1,
                          softWrap: false,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                    ),
                    if (removable) _RemoveButton(label: removeLabel, onPressed: onRemove, theme: t),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _RemoveButton extends StatelessWidget {
  const _RemoveButton({required this.label, required this.onPressed, required this.theme});

  final String label;
  final ValueChanged<ChangeSource> onPressed;
  final GlazeThemeData theme;

  @override
  Widget build(BuildContext context) {
    final c = theme.colors;
    return GlazePressable(
      onActivate: onPressed,
      // A token's button never takes focus from the editor.
      canRequestFocus: false,
      skipTraversal: true,
      semanticLabel: label,
      excludeChildSemantics: true,
      builder: (context, state) => Reactive(
        builder: (context) {
          final hover = state.hovered.value;
          return DecoratedBox(
            decoration: BoxDecoration(
              color: hover ? GlazeColor.fade(c.foreground, 0.1) : const Color(0x00000000),
              borderRadius: BorderRadius.circular(theme.shape.small),
            ),
            child: SizedBox.square(
              dimension: 16,
              child: Center(
                child: GlazeIcon(iconX, size: 12, color: hover ? c.foreground : c.mutedForeground, strokeWidth: 1.5),
              ),
            ),
          );
        },
      ),
    );
  }
}
