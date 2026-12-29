import 'dart:async';

import 'package:clock/clock.dart';
import 'package:flutter/rendering.dart' show OverflowBoxFit;
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';

import '../foundation/interaction.dart';
import '../foundation/placement.dart';
import '../raw/popup.dart';
import '../theme/theme.dart';
import '../tokens/tokens.g.dart';
import 'kbd.dart';

/// The Fluid tooltip (web `src/components/tooltip.tsx` over UI SDK's Tooltip,
/// docs `components/tooltip.md`): a few words that name or describe the
/// control it wraps, with an optional [shortcut] keycap.
///
/// **Look** (`src/styles/tooltip.stylex.ts`): the inverted label (the
/// foreground as its fill, the page color as its ink) in the caption size,
/// 4px × 8px padded, `shape.small` corners, at most 240px wide; the shortcut
/// is the inverted keycap ([GlazeKbd.inverted]). It sits on [side] of the
/// child ([sideOffset] away), flipping and shifting to stay on screen, and
/// scales in from the child on the `fast` spring ([RawPopupPose.scale]).
///
/// **Behavior** (UI SDK): a pointer resting on the child opens it after
/// [delay]; once one tooltip is open (or closed a moment ago) the next opens
/// at once, and only one is open at a time. Keyboard focus on the child
/// (focus-visible) opens it at once; leaving, blurring, pressing the child or
/// Escape closes it, and a press keeps it closed until the pointer leaves.
/// It never takes focus or pointer input. Screen readers get [label] as the
/// child's tooltip unless [semantics] is off (the child already says it: an
/// icon button named by the same words).
class GlazeTooltip extends StatefulWidget {
  const GlazeTooltip({
    super.key,
    required this.label,
    required this.child,
    this.shortcut,
    this.side = GlazeSide.top,
    this.sideOffset = 6,
    this.delay = const Duration(milliseconds: 600),
    this.disabled = false,
    this.semantics = true,
  });

  /// The words.
  final String label;

  /// A key hint shown as caps after [label] (`'⌃⌘S'`); it binds no keys.
  final String? shortcut;

  /// The control it names or describes.
  final Widget child;

  /// The side of the child it opens on.
  final GlazeSide side;

  /// The gap between the child and the label.
  final double sideOffset;

  /// How long a pointer rests before it opens (UI SDK: 600ms).
  final Duration delay;

  /// Never opens.
  final bool disabled;

  /// Adds [label] as the child's semantic tooltip.
  final bool semantics;

  @override
  State<GlazeTooltip> createState() => _GlazeTooltipState();
}

class _GlazeTooltipState extends State<GlazeTooltip> {
  /// The open tooltip (one at a time) and when the last one closed: the
  /// group's warm window.
  static _GlazeTooltipState? _shown;
  static DateTime? _closedAt;
  static const _warm = Duration(milliseconds: 400);

  final _open = signal(false, name: 'tooltip.open');
  Timer? _timer;
  bool _hovered = false;
  bool _focused = false;

  // A press keeps it closed until the pointer leaves.
  bool _suppressed = false;

  static bool get _isWarm {
    if (_shown != null) return true;
    final at = _closedAt;
    return at != null && clock.now().difference(at) < _warm;
  }

  void _show() {
    _timer?.cancel();
    _timer = null;
    if (!mounted || widget.disabled || _open.peek()) return;
    final other = _shown;
    if (other != null && other != this) other._hide();
    _shown = this;
    _open.value = true;
  }

  void _hide() {
    _timer?.cancel();
    _timer = null;
    if (!_open.peek()) return;
    _open.value = false;
    if (_shown == this) _shown = null;
    _closedAt = clock.now();
  }

  void _enter() {
    _hovered = true;
    if (_suppressed || widget.disabled || _open.peek()) return;
    if (_isWarm) {
      _show();
    } else {
      _timer?.cancel();
      _timer = Timer(widget.delay, _show);
    }
  }

  void _exit() {
    _hovered = false;
    _suppressed = false;
    if (!_focused) _hide();
    _timer?.cancel();
    _timer = null;
  }

  void _focus(bool focused) {
    _focused = focused;
    if (focused && GlazeModality.keyboard.peek() && !widget.disabled) {
      _show();
    } else if (!focused && !_hovered) {
      _hide();
    }
  }

  void _press() {
    _suppressed = true;
    _hide();
  }

  KeyEventResult _key(FocusNode node, KeyEvent event) {
    if (event is KeyDownEvent && event.logicalKey == LogicalKeyboardKey.escape && _open.peek()) {
      _hide();
      return KeyEventResult.handled;
    }
    return KeyEventResult.ignored;
  }

  @override
  void didUpdateWidget(GlazeTooltip old) {
    super.didUpdateWidget(old);
    if (widget.disabled && !old.disabled) {
      _timer?.cancel();
      _timer = null;
      // A frame-time close: after this frame, never inside build.
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) _hide();
      });
    }
  }

  @override
  void dispose() {
    _timer?.cancel();
    if (_shown == this) _shown = null;
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    Widget child = widget.child;
    if (widget.semantics) child = Semantics(tooltip: widget.label, child: child);
    return RawPopup(
      open: _open,
      side: widget.side,
      sideOffset: widget.sideOffset,
      tier: GlazeMotionTokens.fast,
      pose: RawPopupPose.scale,
      dismissible: false,
      onDismiss: (_) => _hide(),
      anchor: (context, _) => MouseRegion(
        onEnter: (_) => _enter(),
        onExit: (_) => _exit(),
        child: Listener(
          onPointerDown: (_) => _press(),
          child: Focus(
            canRequestFocus: false,
            skipTraversal: true,
            onFocusChange: _focus,
            onKeyEvent: _key,
            child: child,
          ),
        ),
      ),
      content: (context, _) => IgnorePointer(
        child: ExcludeSemantics(
          child: _Label(label: widget.label, shortcut: widget.shortcut),
        ),
      ),
    );
  }
}

class _Label extends StatelessWidget {
  const _Label({required this.label, this.shortcut});
  final String label;
  final String? shortcut;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final shortcut = this.shortcut;
    final text = Text(label, style: t.text.caption.copyWith(color: t.colors.background));
    return ConstrainedBox(
      constraints: const BoxConstraints(maxWidth: 240),
      child: DecoratedBox(
        decoration: BoxDecoration(color: t.colors.foreground, borderRadius: BorderRadius.circular(t.shape.small)),
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 4, horizontal: 8),
          child: shortcut == null
              ? text
              : Row(
                  mainAxisSize: MainAxisSize.min,
                  spacing: 6,
                  children: [
                    Flexible(child: text),
                    // The caps stay out of the row's height (FF's -my-[5px]).
                    SizedBox(
                      height: t.text.caption.height! * t.text.caption.fontSize!,
                      child: OverflowBox(
                        maxHeight: double.infinity,
                        fit: OverflowBoxFit.deferToChild,
                        child: GlazeKbd(shortcut, inverted: true, semanticLabel: ''),
                      ),
                    ),
                  ],
                ),
        ),
      ),
    );
  }
}
