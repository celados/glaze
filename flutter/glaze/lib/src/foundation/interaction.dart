import 'package:flutter/gestures.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';

import '../behavior/change.dart';
import 'readable.dart';

import 'package:rill_flutter/rill_flutter.dart';

/// The browser's `:focus-visible` heuristic: focus shows a ring when the last
/// input was the keyboard, not when a pointer moved focus.
abstract final class GlazeModality {
  static final Signal<bool> _keyboard = signal(false, name: 'glaze.keyboardModality');
  static bool _installed = false;

  /// True after a navigation key press, false after a pointer press.
  /// Modifier keys alone and ⌘ / Ctrl / Alt shortcuts do not count.
  static Readable<bool> get keyboard {
    _install();
    return _keyboard;
  }

  static void _install() {
    if (_installed) return;
    _installed = true;
    _hook();
  }

  // Like the browsers' heuristic: a modifier alone (⌘, Shift, …) or a
  // shortcut with ⌘ / Ctrl / Alt (a screenshot, an app switch, copy) is not
  // keyboard navigation and leaves the modality as it was.
  static final _modifiers = {
    LogicalKeyboardKey.shift,
    LogicalKeyboardKey.shiftLeft,
    LogicalKeyboardKey.shiftRight,
    LogicalKeyboardKey.control,
    LogicalKeyboardKey.controlLeft,
    LogicalKeyboardKey.controlRight,
    LogicalKeyboardKey.alt,
    LogicalKeyboardKey.altLeft,
    LogicalKeyboardKey.altRight,
    LogicalKeyboardKey.meta,
    LogicalKeyboardKey.metaLeft,
    LogicalKeyboardKey.metaRight,
    LogicalKeyboardKey.capsLock,
    LogicalKeyboardKey.fn,
  };

  static bool _onKey(KeyEvent event) {
    if (event is! KeyDownEvent || _keyboard.peek()) return false;
    if (_modifiers.contains(event.logicalKey)) return false;
    final hk = HardwareKeyboard.instance;
    if (hk.isMetaPressed || hk.isControlPressed || hk.isAltPressed) return false;
    _keyboard.value = true;
    return false;
  }

  static void _onPointer(PointerEvent event) {
    if (event is PointerDownEvent && _keyboard.peek()) _keyboard.value = false;
  }

  static void _hook() {
    HardwareKeyboard.instance.removeHandler(_onKey);
    HardwareKeyboard.instance.addHandler(_onKey);
    try {
      GestureBinding.instance.pointerRouter.removeGlobalRoute(_onPointer);
    } on AssertionError {
      // Not routed (first install, or cleared by the test binding).
    }
    GestureBinding.instance.pointerRouter.addGlobalRoute(_onPointer);
  }

  /// Tests: start from pointer modality.
  @visibleForTesting
  static void reset() {
    _installed = true;
    // flutter_test clears the keyboard handlers and pointer routes between
    // tests: hook again (idempotent).
    _hook();
    _keyboard.value = false;
  }
}

/// Which keys activate an interactive part (UI SDK: a button takes Enter on
/// key down and Space on key up; a switch takes Space only; a menu item both).
enum GlazeActivation {
  /// Enter on key down, Space on key up (a `<button>`).
  button,

  /// Space on key up only (a `<button role="switch">`, a checkbox).
  space,

  /// The parent handles keys (a roving list item); only pointer presses.
  pointer,
}

/// The live interaction state of a [GlazePressable], as readables: leaves read
/// only what they paint.
final class GlazeInteraction {
  /// [disabled] is the pressable's `disabled` readable held in a widget input:
  /// a rebuild passing another instance re-runs whatever read [disabled].
  GlazeInteraction._(Readable<Readable<bool>> disabled)
    : disabled = computed(() => disabled.value.value, name: 'glaze.disabled');

  final Signal<bool> _hovered = signal(false, name: 'glaze.hovered');
  final Signal<bool> _pressed = signal(false, name: 'glaze.pressed');
  final Signal<bool> _focused = signal(false, name: 'glaze.focused');
  late final Computed<bool> _focusVisible = computed(
    () => _focused.value && GlazeModality.keyboard.value,
    name: 'glaze.focusVisible',
  );

  /// The pointer is over the part (and it takes pointer events).
  Readable<bool> get hovered => _hovered;

  /// Pointer held down on it, or Space held while focused (CSS `:active`).
  Readable<bool> get pressed => _pressed;

  /// It holds focus.
  Readable<bool> get focused => _focused;

  /// It holds focus after keyboard input (CSS `:focus-visible`).
  Readable<bool> get focusVisible => _focusVisible;

  /// The input `disabled` readable (or a constant `false`), followed through
  /// a swap of the instance.
  final Readable<bool> disabled;
}

/// The behavior of a pressable part (UI SDK's `Button` primitive, on the
/// widgets layer): focus, hover, `:active`, keyboard activation, the pointer
/// cursor and button semantics. It draws nothing: [builder] receives the
/// [GlazeInteraction] once and its leaves subscribe to what they paint.
///
/// `disabled` is native-disabled (UI SDK `disabled`): no focus, no pointer, no
/// hover. With [focusableWhenDisabled] it is `aria-disabled`: it stays
/// focusable and hoverable (a tooltip that says why) but ignores presses.
class GlazePressable extends StatefulWidget {
  const GlazePressable({
    super.key,
    required this.builder,
    this.onPressed,
    this.onActivate,
    this.disabled,
    this.busy,
    this.focusableWhenDisabled = false,
    this.focusNode,
    this.autofocus = false,
    this.canRequestFocus = true,
    this.skipTraversal = false,
    this.activation = GlazeActivation.button,
    this.cursor = SystemMouseCursors.click,
    this.semanticLabel,
    this.semanticValue,
    this.semanticsRole = SemanticsRole.none,
    this.isButton = true,
    this.isLink = false,
    this.selected,
    this.checked,
    this.toggled,
    this.expanded,
    this.onHoverChange,
    this.onFocusChange,
    this.onKeyEvent,
    this.excludeChildSemantics = false,
  });

  final Widget Function(BuildContext context, GlazeInteraction state) builder;
  final VoidCallback? onPressed;

  /// Like [onPressed], with how it was activated (a mouse, a touch, a key, a
  /// screen reader's tap). Both run when both are given.
  final ValueChanged<ChangeSource>? onActivate;
  final Readable<bool>? disabled;

  /// Working (`aria-busy`): treated as disabled for presses and focus, as a
  /// loading button is disabled on the web; a visual leaf decides how it looks.
  final Readable<bool>? busy;
  final bool focusableWhenDisabled;
  final FocusNode? focusNode;
  final bool autofocus;

  /// False for a roving item whose list moves focus with arrows but that is
  /// still focusable programmatically: use [skipTraversal] for that; this
  /// removes focus entirely.
  final bool canRequestFocus;
  final bool skipTraversal;
  final GlazeActivation activation;
  final MouseCursor cursor;
  final String? semanticLabel;

  /// The part's live value (`aria-valuetext`-like: a count, a status).
  final Readable<String?>? semanticValue;
  final SemanticsRole semanticsRole;
  final bool isButton;

  /// A link (`<a href>`): announced as a link, not a button.
  final bool isLink;
  final Readable<bool>? selected;
  final Readable<bool>? checked;
  final Readable<bool>? toggled;
  final Readable<bool>? expanded;
  final ValueChanged<bool>? onHoverChange;
  final ValueChanged<bool>? onFocusChange;
  final FocusOnKeyEventCallback? onKeyEvent;
  final bool excludeChildSemantics;

  @override
  State<GlazePressable> createState() => _GlazePressableState();
}

class _GlazePressableState extends State<GlazePressable> with ReactiveState<GlazePressable> {
  late final WidgetInput<Readable<bool>> _disabledIn = input(widget.disabled.orNo, name: 'pressable.disabled');
  late final GlazeInteraction _state = GlazeInteraction._(_disabledIn.readable);
  FocusNode? _ownNode;
  FocusNode get _node => widget.focusNode ?? (_ownNode ??= FocusNode(debugLabel: 'GlazePressable'));
  bool _spaceDown = false;

  bool get _disabled => (widget.disabled?.value ?? false) || (widget.busy?.value ?? false);

  @override
  void didUpdateWidget(GlazePressable old) {
    super.didUpdateWidget(old);
    _disabledIn.sync(widget.disabled.orNo);
    if (old.focusNode != widget.focusNode && widget.focusNode != null) {
      _ownNode?.dispose();
      _ownNode = null;
    }
  }

  @override
  void dispose() {
    _ownNode?.dispose();
    super.dispose();
  }

  void _activate(ChangeSource source) {
    if (_disabled) return;
    widget.onPressed?.call();
    widget.onActivate?.call(source);
  }

  KeyEventResult _onKey(FocusNode node, KeyEvent event) {
    final custom = widget.onKeyEvent?.call(node, event);
    if (custom != null && custom != KeyEventResult.ignored) return custom;
    if (widget.activation == GlazeActivation.pointer) return KeyEventResult.ignored;
    final key = event.logicalKey;
    if (key == LogicalKeyboardKey.enter || key == LogicalKeyboardKey.numpadEnter) {
      // Space-only parts (a switch, a radio, a segment: UI SDK) consume Enter so
      // the app's default shortcut does not turn it into an ActivateIntent.
      if (widget.activation == GlazeActivation.space) return KeyEventResult.handled;
      if (event is KeyDownEvent || event is KeyRepeatEvent) {
        _activate(ChangeSource.keyboard);
        return KeyEventResult.handled;
      }
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.space) {
      if (event is KeyDownEvent) {
        _spaceDown = true;
        if (!_disabled) _state._pressed.value = true;
      } else if (event is KeyUpEvent && _spaceDown) {
        _spaceDown = false;
        _state._pressed.value = false;
        _activate(ChangeSource.keyboard);
      }
      return KeyEventResult.handled;
    }
    return KeyEventResult.ignored;
  }

  // Pointer input is a tap recognizer in the gesture arena, so a gesture
  // that wins the pointer (a scroll) cancels it: lifting a finger after
  // scrolling a list activates nothing. The pressed look starts at
  // onTapDown: at once for a mouse with no competitor (desktop keeps
  // press-on-down), after the press deadline for a touch in a scrollable,
  // and never when a scroll wins first. It clears on up or cancel; only
  // onTap activates.

  ChangeSource _tapSource = ChangeSource.mouse;

  void _tapDown(TapDownDetails d) {
    if (_disabled) return;
    _state._pressed.value = true;
    if (_node.canRequestFocus && widget.canRequestFocus) {
      // A click focuses a button (Chrome, Firefox); Safari does not, but
      // focus follows the platform toolkits here.
      _node.requestFocus();
    }
  }

  void _tapUp(TapUpDetails d) {
    _state._pressed.value = false;
    _tapSource = switch (d.kind) {
      PointerDeviceKind.touch => ChangeSource.touch,
      PointerDeviceKind.stylus || PointerDeviceKind.invertedStylus => ChangeSource.stylus,
      _ => ChangeSource.mouse,
    };
  }

  void _tap() => _activate(_tapSource);

  void _tapCancel() => _state._pressed.value = false;

  @override
  Widget build(BuildContext context) {
    // Structural inputs (focusability, cursor) follow `disabled` in a reader;
    // the visual leaves read the same readables themselves.
    return Reactive(
      builder: (context) {
        final disabled = _disabled;
        final inert = disabled && !widget.focusableWhenDisabled;
        if (inert) {
          // Leaving the hover/press state as a native disabled button does.
          if (_state._hovered.peek() || _state._pressed.peek()) {
            WidgetsBinding.instance.addPostFrameCallback((_) {
              if (!mounted) return;
              _state._hovered.value = false;
              _state._pressed.value = false;
            });
          }
        }
        final selected = widget.selected?.value;
        final checked = widget.checked?.value;
        final toggled = widget.toggled?.value;
        final expanded = widget.expanded?.value;
        Widget child = widget.builder(context, _state);
        child = RawGestureDetector(
          behavior: HitTestBehavior.opaque,
          // The Semantics below gives the tap action, with its source.
          excludeFromSemantics: true,
          gestures: inert
              ? const {}
              : {
                  TapGestureRecognizer: GestureRecognizerFactoryWithHandlers<TapGestureRecognizer>(
                    () => TapGestureRecognizer(debugOwner: this),
                    (t) => t
                      ..onTapDown = _tapDown
                      ..onTapUp = _tapUp
                      ..onTap = _tap
                      ..onTapCancel = _tapCancel,
                  ),
                },
          child: child,
        );
        child = MouseRegion(
          cursor: inert ? MouseCursor.defer : (disabled ? SystemMouseCursors.basic : widget.cursor),
          onEnter: inert
              ? null
              : (_) {
                  _state._hovered.value = true;
                  widget.onHoverChange?.call(true);
                },
          onExit: inert
              ? null
              : (_) {
                  _state._hovered.value = false;
                  widget.onHoverChange?.call(false);
                },
          child: child,
        );
        child = Focus(
          focusNode: _node,
          autofocus: widget.autofocus,
          canRequestFocus: widget.canRequestFocus && !inert,
          skipTraversal: widget.skipTraversal,
          onFocusChange: (f) {
            _state._focused.value = f;
            if (!f && _spaceDown) {
              _spaceDown = false;
              _state._pressed.value = false;
            }
            widget.onFocusChange?.call(f);
          },
          onKeyEvent: _onKey,
          child: child,
        );
        return Semantics(
          container: true,
          button: widget.isButton && !widget.isLink && widget.semanticsRole == SemanticsRole.none,
          link: widget.isLink,
          role: widget.semanticsRole == SemanticsRole.none ? null : widget.semanticsRole,
          enabled: !disabled,
          label: widget.semanticLabel,
          value: widget.semanticValue?.value,
          selected: selected,
          checked: checked,
          toggled: toggled,
          expanded: expanded,
          excludeSemantics: widget.excludeChildSemantics,
          onTap: disabled ? null : () => _activate(ChangeSource.accessibility),
          child: Actions(
            actions: {
              ActivateIntent: CallbackAction<ActivateIntent>(
                onInvoke: (_) {
                  _activate(ChangeSource.keyboard);
                  return null;
                },
              ),
            },
            child: child,
          ),
        );
      },
    );
  }
}
