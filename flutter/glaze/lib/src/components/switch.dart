import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../behavior/change.dart';
import '../behavior/switch.dart';
import '../foundation/interaction.dart';
import '../foundation/paint.dart';
import '../foundation/readable.dart';
import '../foundation/surface.dart';
import '../motion/motion.dart';
import '../raw/switch.dart';
import '../theme/theme.dart';
import '../tokens/tokens.g.dart';

/// Glaze's switch: turn a setting on or off (`src/components/switch.tsx`,
/// `src/styles/switch.stylex.ts`, `src/motion/fluid/switch.ts`; behavior from
/// UI SDK `Switch`, `@ui-sdk/solid` `components/switch.md`).
///
/// Look: a pill track (`colors.accent` off, `brand.controlOn` on, each darkening
/// under the pointer) with a white thumb. The thumb travels on the `moderate`
/// spring, grows into a pill on hover (`switchPillExtend`) and further on press
/// (`switchPressExtend`) where it also squashes (`switchPressShrink`); checked,
/// the extra width grows inward so the outer edge stays put. Keyboard focus
/// draws the web's ring: 2px of the page background, then 1px `brand.focusRing`.
///
/// Layout: with a [label] the whole row (track, then the text) is one
/// pressable, like the web's `<label>` around the switch: a press anywhere on
/// it toggles, hovering it darkens the track and shapes the thumb. The label
/// is foreground on and off (FF's web label is muted while off, which on a
/// desktop settings page read as disabled; Flutter departs on purpose); only
/// [disabled] dims it, with the row. [description] is a second muted
/// line under the label. Without a label the track alone is the control and
/// carries no padding; name it with [semanticLabel]. [controlAtEnd] puts the
/// track after the text, the settings-row shape ("label + description + switch
/// at the end"); the text then takes the width left.
///
/// Behavior (UI SDK): Space toggles on key up (Enter does not); a press on the
/// row toggles; [disabled] takes the switch out of focus and pointer and draws
/// it at half strength. Semantics: a toggle with a checked state, enabled,
/// named by [semanticLabel] or the label (with the description).
///
/// The state is controlled by [checked] (a readable the switch only reads; the
/// app writes its own source in [onCheckedChange]) or, when [checked] is
/// omitted, owned by the switch, seeded from [defaultChecked]. The app's
/// writes to its source move the thumb without rebuilding the switch.
/// [onCheckedChange] runs only for user and agent changes, before the write
/// (controlled: before the app's own write).
class GlazeSwitch extends StatelessWidget {
  const GlazeSwitch({
    super.key,
    this.checked,
    this.defaultChecked = false,
    this.disabled,
    this.label,
    this.description,
    this.onCheckedChange,
    this.semanticLabel,
    this.controlAtEnd = false,
    this.size,
  });

  /// The on state, controlled (`checked` / `onCheckedChange`). Omitted, the switch
  /// owns its state (see [defaultChecked]).
  /// Controlled: read, never written (a signal or a computed). The app writes its own
  /// source in the change callback: `value: s, onValueChange: (v, _) => s.value = v`.
  final Readable<bool>? checked;

  /// The initial state when [checked] is omitted (UI SDK `defaultChecked`).
  final bool defaultChecked;

  /// Native-disabled (UI SDK `disabled`).
  final Readable<bool>? disabled;

  /// The visible label; the row toggles as one. Omit for a bare track.
  final String? label;

  /// A muted second line under the [label].
  final String? description;

  /// The user turned the switch to this state (press, label press, Space),
  /// asked before the write: `details.cancel()` keeps the state,
  /// `details.override(v)` writes another one. Not called for a write to
  /// [checked].
  final GlazeChangeCallback<bool, SwitchChangeReason>? onCheckedChange;

  /// Names the switch (`aria-label`); defaults to the label.
  final String? semanticLabel;

  /// The track after the text instead of before it.
  final bool controlAtEnd;

  /// Pins one density step (`size` of the web component); omitted, the theme's.
  final GlazeSizeName? size;

  @override
  Widget build(BuildContext context) {
    final base = GlazeTheme.of(context);
    final t = size == null ? base : base.copyWith(size: size);
    final label = this.label;
    final description = this.description;
    final name = semanticLabel ?? (label == null ? null : (description == null ? label : '$label, $description'));
    Widget body = RawSwitch(
      checked: checked,
      defaultChecked: defaultChecked,
      onCheckedChange: onCheckedChange,
      disabled: disabled,
      semanticLabel: name,
      builder: (context, scope) => _SwitchBody(
        theme: t,
        state: scope.interaction,
        checked: scope.checked,
        label: label,
        description: description,
        controlAtEnd: controlAtEnd,
      ),
    );
    // Half strength while disabled: the row's (or, bare, the track's) look.
    final off = disabled.orNo;
    final inner = body;
    body = Reactive(
      builder: (context) => Opacity(opacity: off.value ? 0.5 : 1, child: inner),
    );
    return size == null ? body : GlazeTheme(data: t, child: body);
  }
}

class _SwitchBody extends StatefulWidget {
  const _SwitchBody({
    required this.theme,
    required this.state,
    required this.checked,
    required this.label,
    required this.description,
    required this.controlAtEnd,
  });

  final GlazeThemeData theme;
  final GlazeInteraction state;
  final Readable<bool> checked;
  final String? label;
  final String? description;
  final bool controlAtEnd;

  @override
  State<_SwitchBody> createState() => _SwitchBodyState();
}

class _SwitchBodyState extends State<_SwitchBody> with TickerProviderStateMixin, ReactiveState<_SwitchBody> {
  static const _spring = GlazeTransition.spring(GlazeMotionTokens.moderate);

  // The thumb's travel (0 off, 1 on) and its shape: extra width (hover pill,
  // press stretch) and squash, all on the `moderate` spring. The colors fade
  // over 80ms.
  late final GlazeMotion<double> _travel = motionDouble(widget.checked.peek() ? 1 : 0, name: 'switch.travel');
  late final GlazeMotion<double> _grow = motionDouble(0, name: 'switch.grow');
  late final GlazeMotion<double> _squash = motionDouble(0, name: 'switch.squash');
  late final GlazeMotion<double> _on = motionDouble(widget.checked.peek() ? 1 : 0, name: 'switch.on');
  late final GlazeMotion<double> _hover = motionDouble(0, name: 'switch.hover');
  void Function()? _stop;
  bool _reduced = false;

  @override
  void initState() {
    super.initState();
    _stop = watch(
      () {
        final s = widget.state;
        final off = s.disabled.value;
        return (on: widget.checked.value, hover: s.hovered.value && !off, press: s.pressed.value && !off);
      },
      (v, _, _) {
        final t = widget.theme.size;
        // Reduced motion lands the travel at once and keeps the morph.
        _travel.animateTo(v.on ? 1 : 0, _spring, reduced: _reduced);
        _on.animateTo(v.on ? 1 : 0, GlazeTransition.fade);
        _hover.animateTo(v.hover || v.press ? 1 : 0, GlazeTransition.fade);
        _grow.animateTo(v.press ? t.switchPressExtend : (v.hover ? t.switchPillExtend : 0), _spring);
        _squash.animateTo(v.press ? t.switchPressShrink : 0, _spring);
      },
    );
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _reduced = glazeReducedMotion(context);
  }

  @override
  void dispose() {
    _stop?.call();
    _travel.dispose();
    _grow.dispose();
    _squash.dispose();
    _on.dispose();
    _hover.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = widget.theme;
    final label = widget.label;

    final track = ReactivePaint(
      painter: _SwitchPainter(
        theme: t,
        travel: _travel.value,
        grow: _grow.value,
        squash: _squash.value,
        on: _on.value,
        hover: _hover.value,
        focusVisible: widget.state.focusVisible,
      ),
      child: SizedBox(width: t.size.switchTrackWidth, height: t.size.switchTrackHeight),
    );
    if (label == null) return track;

    final text = Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: t.text.control.copyWith(color: t.colors.foreground)),
        if (widget.description != null)
          Text(widget.description!, style: t.text.caption.copyWith(color: t.colors.mutedForeground)),
      ],
    );
    final end = widget.controlAtEnd;
    return Padding(
      padding: EdgeInsets.symmetric(horizontal: t.size.px, vertical: t.size.switchRowPy),
      child: Row(
        mainAxisSize: end ? MainAxisSize.max : MainAxisSize.min,
        spacing: t.size.gap,
        children: end ? [Expanded(child: text), track] : [track, Flexible(child: text)],
      ),
    );
  }
}

/// The track, the thumb and the focus ring.
class _SwitchPainter extends ReactivePainter {
  _SwitchPainter({
    required this.theme,
    required this.travel,
    required this.grow,
    required this.squash,
    required this.on,
    required this.hover,
    required this.focusVisible,
  });

  final GlazeThemeData theme;
  final Readable<double> travel;
  final Readable<double> grow;
  final Readable<double> squash;
  final Readable<double> on;
  final Readable<double> hover;
  final Readable<bool> focusVisible;

  static const _inset = 2.0;
  static const _thumbShadow = [
    GlazeBoxShadow(dx: 0, dy: 1, blur: 3, spread: 0, color: Color(0x1A000000)),
    GlazeBoxShadow(dx: 0, dy: 1, blur: 2, spread: -1, color: Color(0x1A000000)),
  ];

  @override
  void paint(Canvas canvas, Size size) {
    final t = theme;
    final h = hover.value;
    // Off is the accent, on the control fill; each darkens under the pointer
    // (the accent 10% toward the overlay ink).
    final off = Color.lerp(t.colors.accent, Color.lerp(t.colors.accent, t.colors.overlayInk, 0.1), h)!;
    final onColor = Color.lerp(t.brand.controlOn, t.brand.controlOnHover, h)!;
    final fill = Color.lerp(off, onColor, on.value)!;
    final box = rrectOf(Offset.zero & size, t.shape.round);

    if (focusVisible.value) {
      // 0 0 0 2px background, 0 0 0 3px focusRing.
      canvas.drawDRRect(box.inflate(3), box.inflate(2), Paint()..color = t.brand.focusRing);
      canvas.drawDRRect(box.inflate(2), box, Paint()..color = t.colors.background);
    }
    canvas.drawRRect(box, Paint()..color = fill);

    final w = t.size.switchThumb + grow.value;
    final th = t.size.switchThumb - squash.value;
    // The outer edge stays put as the thumb widens.
    final left = GlazeLerp.number(_inset, size.width - _inset - w, travel.value);
    final thumb = rrectOf(Rect.fromLTWH(left, (size.height - th) / 2, w, th), t.shape.round);
    paintBoxShadows(canvas, thumb, _thumbShadow);
    // White off; on, the glyph color of the on fill (white on a brand fill,
    // the page's ground on an ink fill).
    canvas.drawRRect(
      thumb,
      Paint()..color = Color.lerp(const Color(0xFFFFFFFF), t.brand.controlOnForeground, on.value)!,
    );
  }
}
