import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../foundation/paint.dart';
import '../motion/motion.dart';
import '../theme/color.dart';
import '../theme/theme.dart';

/// The fades a control frame wears (web `controlFrameStyles`,
/// `src/styles/control-frame.stylex.ts`): hover fill, neutral focus ring,
/// danger ring, half strength while disabled, and the "wake" of a leading
/// glyph. Shared by the text controls ([GlazeInput], the textarea, the token
/// input); a State owns one, drives it from a `watch` with [animate] and
/// disposes it.
final class ControlFrameMotion {
  ControlFrameMotion(TickerProvider vsync, {required bool invalid, required bool disabled, String name = 'control'})
    : hover = vsync.motionDouble(0, name: '$name.hover'),
      focus = vsync.motionDouble(0, name: '$name.focus'),
      danger = vsync.motionDouble(invalid && !disabled ? 1 : 0, name: '$name.danger'),
      dim = vsync.motionDouble(disabled ? 1 : 0, name: '$name.dim'),
      wake = vsync.motionDouble(0, name: '$name.wake');

  final GlazeMotion<double> hover;
  final GlazeMotion<double> focus;
  final GlazeMotion<double> danger;
  final GlazeMotion<double> dim;
  final GlazeMotion<double> wake;

  /// The targets for the control's current state. Read it inside a `watch`
  /// compute, hand the result to [animate].
  static ({bool hover, bool focus, bool danger, bool dim, bool wake}) target({
    required bool hovered,
    required bool focused,
    required bool invalid,
    required bool disabled,
  }) {
    final f = focused && !disabled;
    final h = hovered && !disabled;
    return (hover: h && !f, focus: f, danger: invalid && !disabled, dim: disabled, wake: h || f);
  }

  void animate(({bool hover, bool focus, bool danger, bool dim, bool wake}) v) {
    hover.animateTo(v.hover ? 1 : 0, GlazeTransition.fade);
    focus.animateTo(v.focus ? 1 : 0, GlazeTransition.fade);
    danger.animateTo(v.danger ? 1 : 0, GlazeTransition.fade);
    dim.animateTo(v.dim ? 1 : 0, GlazeTransition.fade);
    wake.animateTo(v.wake ? 1 : 0, GlazeTransition.fade);
  }

  void dispose() {
    hover.dispose();
    focus.dispose();
    danger.dispose();
    dim.dispose();
    wake.dispose();
  }
}

/// The box of a text control: paints the hover fill and the 1px inset ring from
/// [motion], dims at half strength while disabled, tracks hover into [hovered]
/// and focuses the control ([onPress]) on a press anywhere in it (the padding,
/// a glyph). Sized by its parent; [radius] is the shape token.
class ControlFrame extends StatelessWidget {
  const ControlFrame({
    super.key,
    required this.motion,
    required this.radius,
    required this.disabled,
    required this.hovered,
    required this.onPress,
    required this.child,
  });

  final ControlFrameMotion motion;
  final double radius;
  final Readable<bool> disabled;
  final Signal<bool> hovered;
  final VoidCallback onPress;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final c = t.colors;
    Widget box = ReactivePaint(
      painter: ControlFramePainter(
        radius: radius,
        hairline: c.border,
        danger: t.danger.border,
        focusRing: GlazeColor.fade(c.foreground, 0.4),
        hoverFill: c.hover,
        hover: motion.hover.value,
        focus: motion.focus.value,
        invalid: motion.danger.value,
      ),
      child: child,
    );
    box = Listener(
      behavior: HitTestBehavior.translucent,
      onPointerDown: (_) {
        if (!disabled.peek()) onPress();
      },
      child: box,
    );
    box = TextFieldTapRegion(child: box);
    return Reactive(
      builder: (context) {
        final off = disabled.value;
        return Opacity(
          opacity: 1 - 0.5 * motion.dim.value.value,
          child: MouseRegion(
            cursor: off ? SystemMouseCursors.basic : SystemMouseCursors.text,
            onEnter: (_) => hovered.value = true,
            onExit: (_) => hovered.value = false,
            child: IgnorePointer(ignoring: off, child: box),
          ),
        );
      },
    );
  }
}

/// The frame's hover fill and 1px inset ring, drawn from the fades' live
/// values.
class ControlFramePainter extends ReactivePainter {
  ControlFramePainter({
    required this.radius,
    required this.hairline,
    required this.danger,
    required this.focusRing,
    required this.hoverFill,
    required this.hover,
    required this.focus,
    required this.invalid,
  });

  final double radius;
  final Color hairline;
  final Color danger;
  final Color focusRing;
  final Color hoverFill;
  final Readable<double> hover;
  final Readable<double> focus;
  final Readable<double> invalid;

  @override
  void paint(Canvas canvas, Size size) {
    final box = rrectOf(Offset.zero & size, radius);
    final h = hover.value;
    if (h > 0) canvas.drawRRect(box, Paint()..color = GlazeColor.fade(hoverFill, h));
    // The invalid ring replaces the hairline; focus replaces both and wins.
    final rest = Color.lerp(hairline, danger, invalid.value)!;
    paintInnerRing(canvas, box, Color.lerp(rest, focusRing, focus.value)!);
  }
}
