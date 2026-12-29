import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../foundation/interaction.dart';
import '../foundation/paint.dart';
import '../foundation/readable.dart';
import '../icons/icon.dart';
import '../motion/motion.dart';
import '../motion/spring.dart';
import '../theme/color.dart';
import '../theme/theme.dart';
import '../tokens/tokens.g.dart';
import 'spinner.dart';
import 'tooltip.dart';

/// The looks of `button()` (`src/stylex/button.ts`).
enum GlazeButtonVariant {
  /// The brand fill (FF's ink when the brand sets none).
  primary,

  /// A soft tint.
  secondary,

  /// Outlined: a 1px border that moves inward when pressed.
  tertiary,

  /// No surface at rest; muted text that lights on hover.
  ghost,

  /// FF's red wash under red text, for an action that deletes or discards.
  destructive,

  /// FF's dark-mode primary in every mode, for one action on a dark surface.
  inverse,

  /// Text only: no surface, padding or height; underline on hover.
  link,

  /// The high-contrast neutral: `colors.foreground` fill under `colors.background`
  /// text (black on white in light, white on black in dark). Brand-neutral, so it
  /// is not the one-yellow action; Apple's sign-in button follows this look.
  ink,
}

/// The Fluid Functionalism Button (`src/styles/button.stylex.ts`).
///
/// Geometry: the surface sits 1px inside the button and a same-color 1px ring
/// fills it back to the full bounds; pressing collapses the ring (80ms; 180ms
/// back, `cubic-bezier(0.23, 1, 0.32, 1)`), so the surface shrinks 1px per
/// side. Colors fade in 80ms. Keyboard focus draws a 1px `brand.focusRing`
/// band outside the button. Disabled halves the opacity (a signage primary
/// instead turns neutral: tint fill, muted label). Loading keeps the label visible.
///
/// Inputs that change are [Readable]s, read by the leaf that paints them:
/// toggling [disabled] or [loading] rebuilds nothing above the button.
/// How an [GlazeButton.expand]ed button lays out its content.
enum GlazeButtonAlign {
  /// Centered, the default.
  center,

  /// Leading icon and label at the start, the trailing icon at the end.
  start,
}

class GlazeButton extends StatelessWidget {
  const GlazeButton({
    super.key,
    this.label,
    this.leadingIcon,
    this.trailingIcon,
    this.leadingBuilder,
    this.variant = GlazeButtonVariant.primary,
    this.onPressed,
    this.disabled,
    this.loading,
    this.active,
    this.expanded,
    this.focusableWhenDisabled = false,
    this.focusNode,
    this.autofocus = false,
    this.semanticLabel,
    this.expand = false,
    this.alignment = GlazeButtonAlign.center,
  }) : icon = null,
       tooltip = null,
       shortcut = null,
       showTooltip = false;

  /// A square, glyph-only button. Give it a [semanticLabel]: it is also the
  /// [GlazeTooltip] shown on hover and keyboard focus, unless [tooltip]
  /// says something else or [showTooltip] is off; [shortcut] adds its keys.
  const GlazeButton.icon({
    super.key,
    required GlazeIconData this.icon,
    required String this.semanticLabel,
    this.tooltip,
    this.shortcut,
    this.showTooltip = true,
    this.variant = GlazeButtonVariant.ghost,
    this.onPressed,
    this.disabled,
    this.loading,
    this.active,
    this.expanded,
    this.focusableWhenDisabled = false,
    this.focusNode,
    this.autofocus = false,
  }) : label = null,
       leadingIcon = null,
       trailingIcon = null,
       leadingBuilder = null,
       expand = false,
       alignment = GlazeButtonAlign.center;

  final String? label;
  final GlazeIconData? leadingIcon;
  final GlazeIconData? trailingIcon;

  /// A leading mark that is not a stroke glyph (a brand logo, an SVG). It is
  /// laid out in the icon slot, `icon` px square, and receives the label's
  /// current color to tint itself with (a multicolour mark ignores it). Wins
  /// over [leadingIcon].
  final Widget Function(BuildContext context, Color color)? leadingBuilder;
  final GlazeIconData? icon;
  final GlazeButtonVariant variant;
  final VoidCallback? onPressed;

  /// Native disabled: out of the Tab order, no pointer.
  final Readable<bool>? disabled;

  /// Busy (`aria-busy`): presses are ignored. A glyph slot is reserved for the spinner.
  final Readable<bool>? loading;

  /// Pressed colors at rest (its menu is open).
  final Readable<bool>? active;

  /// `aria-expanded` for a button that opens a popup (a menu, a popover).
  final Readable<bool>? expanded;

  /// `aria-disabled`: disabled but focusable and hoverable (a tooltip says why).
  final bool focusableWhenDisabled;
  final FocusNode? focusNode;
  final bool autofocus;
  final String? semanticLabel;

  /// Fill the available width (the web's `width: 100%` from a style).
  final bool expand;

  /// Where the content sits in an [expand]ed button. [GlazeButtonAlign.start]
  /// puts the leading icon and label at the start and pushes the trailing
  /// icon to the end (a profile switcher: name at the start, chevrons at the
  /// end). Without [expand] the button hugs its content and this has no
  /// effect.
  final GlazeButtonAlign alignment;

  /// An icon button's tooltip text (default its [semanticLabel]).
  final String? tooltip;

  /// The keys an icon button's tooltip shows (`'⌃⌘S'`).
  final String? shortcut;

  /// Whether an icon button shows its tooltip.
  final bool showTooltip;

  /// The variant [context]'s [GlazeButton] draws with: its [variant] after
  /// the nearest [GlazeButtonScope] (a demoted primary is secondary). Give it
  /// a button's element (`tester.element(find.byType(GlazeButton))`).
  static GlazeButtonVariant effectiveVariantOf(BuildContext context) {
    final button = context.widget;
    assert(button is GlazeButton, 'effectiveVariantOf takes a GlazeButton\'s context.');
    return GlazeButtonScope._resolve(
      (button as GlazeButton).variant,
      context.getInheritedWidgetOfExactType<GlazeButtonScope>(),
    );
  }

  @override
  Widget build(BuildContext context) {
    final variant = GlazeButtonScope._resolve(
      this.variant,
      context.dependOnInheritedWidgetOfExactType<GlazeButtonScope>(),
    );
    final pressable = GlazePressable(
      onPressed: onPressed,
      disabled: disabled,
      busy: loading,
      focusableWhenDisabled: focusableWhenDisabled,
      focusNode: focusNode,
      autofocus: autofocus,
      semanticLabel: semanticLabel ?? label,
      expanded: expanded,
      excludeChildSemantics: true,
      cursor: SystemMouseCursors.click,
      builder: (context, state) => _ButtonBody(button: this, variant: variant, state: state),
    );
    if (icon == null || !showTooltip) return pressable;
    // The label already names the button: the tooltip adds no semantics.
    return GlazeTooltip(label: tooltip ?? semanticLabel!, shortcut: shortcut, semantics: false, child: pressable);
  }
}

/// Rewrites the variant of every [GlazeButton] below it: with [demotePrimary]
/// a primary button draws as secondary, so one region (a page under an open
/// inspector) gives up its brand fill to another (the inspector's one
/// action). Read the result with [GlazeButton.effectiveVariantOf]. A nested
/// scope replaces the outer one (`demotePrimary: false` restores primary
/// inside a demoted region).
class GlazeButtonScope extends InheritedWidget {
  const GlazeButtonScope({super.key, this.demotePrimary = false, required super.child});

  /// Primary buttons below draw as [GlazeButtonVariant.secondary].
  final bool demotePrimary;

  static GlazeButtonVariant _resolve(GlazeButtonVariant variant, GlazeButtonScope? scope) =>
      scope != null && scope.demotePrimary && variant == GlazeButtonVariant.primary
      ? GlazeButtonVariant.secondary
      : variant;

  @override
  bool updateShouldNotify(GlazeButtonScope old) => old.demotePrimary != demotePrimary;
}

/// One variant's resolved paint: rest / hover / active per channel.
@immutable
class _Paint {
  const _Paint({
    required this.fg,
    required this.bg,
    required this.ring,
    this.fgHover,
    this.bgHover,
    this.bgActive,
    this.ringHover,
    this.ringActive,
    this.insetOnPress = false,
  });

  final Color fg;
  final Color? fgHover;
  final Color bg;
  final Color? bgHover;
  final Color? bgActive;
  final Color ring;
  final Color? ringHover;
  final Color? ringActive;

  /// Tertiary: the border hands off to an inset band when pressed.
  final bool insetOnPress;

  /// A disabled signage primary: neutral fill, muted label, no brand color.
  static _Paint disabled(GlazeThemeData t) =>
      _Paint(fg: t.colors.mutedForeground, bg: t.colors.tint, ring: t.colors.tint);

  static _Paint of(GlazeButtonVariant v, GlazeThemeData t) {
    final c = t.colors;
    final dark = t.isDark;
    switch (v) {
      case GlazeButtonVariant.primary:
        final p = t.brand.primary;
        final pressed = GlazeColor.mixOklab(p, c.background, 0.8);
        return _Paint(
          fg: t.brand.primaryForeground,
          bg: p,
          bgHover: t.brand.primaryHover,
          bgActive: pressed,
          ring: p,
          ringHover: t.brand.primaryHover,
          ringActive: pressed,
        );
      case GlazeButtonVariant.secondary:
        return _Paint(
          fg: c.foreground,
          bg: c.tint,
          bgHover: c.tintHover,
          bgActive: c.tint,
          ring: c.tint,
          ringHover: c.tintHover,
          ringActive: c.tint,
        );
      case GlazeButtonVariant.tertiary:
        return _Paint(
          fg: c.foreground,
          bg: const Color(0x00000000),
          bgHover: c.hover,
          bgActive: c.active,
          ring: c.border,
          insetOnPress: true,
        );
      case GlazeButtonVariant.ghost:
        return _Paint(
          fg: c.mutedForeground,
          fgHover: c.foreground,
          bg: const Color(0x00000000),
          bgHover: c.hover,
          bgActive: c.active,
          ring: const Color(0x00000000),
          ringHover: c.hover,
          ringActive: c.active,
        );
      case GlazeButtonVariant.destructive:
        final rest = GlazeColor.fade(_red500, dark ? 0.2 : 0.15);
        final hover = GlazeColor.fade(_red500, dark ? 0.3 : 0.25);
        return _Paint(
          fg: dark ? GlazeColor.oklch(0.704, 0.191, 22.216) : GlazeColor.oklch(0.505, 0.213, 27.518),
          bg: rest,
          bgHover: hover,
          bgActive: rest,
          ring: rest,
          ringHover: hover,
          ringActive: rest,
        );
      case GlazeButtonVariant.inverse:
        const ink = Color(0xFFF5F5F5), on = Color(0xFF171717);
        final hover = GlazeColor.mixOklab(ink, on, 0.9), pressed = GlazeColor.mixOklab(ink, on, 0.8);
        return _Paint(
          fg: on,
          bg: ink,
          bgHover: hover,
          bgActive: pressed,
          ring: ink,
          ringHover: hover,
          ringActive: pressed,
        );
      case GlazeButtonVariant.ink:
        final fg = c.foreground;
        final hover = GlazeColor.mixOklab(fg, c.background, 0.9), pressed = GlazeColor.mixOklab(fg, c.background, 0.8);
        return _Paint(
          fg: c.background,
          bg: fg,
          bgHover: hover,
          bgActive: pressed,
          ring: fg,
          ringHover: hover,
          ringActive: pressed,
        );
      case GlazeButtonVariant.link:
        return _Paint(fg: t.brand.text, bg: const Color(0x00000000), ring: const Color(0x00000000));
    }
  }
}

final _red500 = GlazeColor.oklch(0.637, 0.237, 25.331);

class _ButtonBody extends StatefulWidget {
  const _ButtonBody({required this.button, required this.variant, required this.state});
  final GlazeButton button;
  final GlazeButtonVariant variant;
  final GlazeInteraction state;
  @override
  State<_ButtonBody> createState() => _ButtonBodyState();
}

class _ButtonBodyState extends State<_ButtonBody> with TickerProviderStateMixin, ReactiveState<_ButtonBody> {
  GlazeInteraction get _s => widget.state;
  Readable<bool> get _active => widget.button.active ?? glazeNo;
  Readable<bool> get _busy => widget.button.loading ?? glazeNo;
  // The watcher follows whichever `active` / `loading` the button was last given.
  late final WidgetInput<Readable<bool>> _activeIn = input(_active, name: 'button.active');
  late final WidgetInput<Readable<bool>> _busyIn = input(_busy, name: 'button.busy');

  // 0 → 1: hover and press as the CSS transitions run them (80ms fades).
  late final GlazeMotion<double> _hover = motionDouble(0, name: 'button.hover');
  late final GlazeMotion<double> _press = motionDouble(_activeIn.peekNow ? 1 : 0, name: 'button.press');
  // The ring spread, 1px at rest, 0 while held (geometric press, not colors).
  late final GlazeMotion<double> _ring = motionDouble(1, name: 'button.ring');
  late final Computed<double> _stroke = computed(() => 1.5 + 0.5 * _hover.value.value, name: 'button.iconStroke');
  final _stops = <void Function()>[];

  @override
  void initState() {
    super.initState();
    _stops.add(
      watch(
        () {
          final off = _s.disabled.value || _busyIn.now;
          return (hover: _s.hovered.value && !off, held: _s.pressed.value && !off, forced: _activeIn.now);
        },
        (v, _, _) {
          _hover.animateTo(v.hover ? 1 : 0, GlazeTransition.fade);
          _press.animateTo(v.held || v.forced ? 1 : 0, GlazeTransition.fade);
          _ring.animateTo(
            v.held ? 0 : 1,
            v.held
                ? const GlazeTransition.tween(Duration(milliseconds: 80), glazePressEase)
                : const GlazeTransition.tween(Duration(milliseconds: 180), glazePressEase),
          );
        },
      ),
    );
  }

  @override
  void didUpdateWidget(_ButtonBody old) {
    super.didUpdateWidget(old);
    _activeIn.sync(_active);
    _busyIn.sync(_busy);
  }

  @override
  void dispose() {
    for (final stop in _stops) {
      stop();
    }
    _hover.dispose();
    _press.dispose();
    _ring.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final b = widget.button;
    final disabled = b.disabled;
    // Signage's primary is a luminous yellow: at half strength it turns olive
    // on dark and gray-green on light, and its dark label drops under 3:1. A
    // disabled signage primary draws as a neutral fill with muted text at full
    // opacity instead; every other look keeps half strength.
    if (disabled != null && widget.variant == GlazeButtonVariant.primary && t.brandName == GlazeBrandName.signage) {
      return Reactive(
        builder: (context) {
          final off = disabled.value && !_busy.value;
          return _body(t, off ? _Paint.disabled(t) : _Paint.of(widget.variant, t), halveWhenOff: false);
        },
      );
    }
    return _body(t, _Paint.of(widget.variant, t), halveWhenOff: true);
  }

  Widget _body(GlazeThemeData t, _Paint paint, {required bool halveWhenOff}) {
    final b = widget.button;
    final link = widget.variant == GlazeButtonVariant.link;
    final size = t.size;
    final iconOnly = b.icon != null;

    // FF: a glyph sits 4px closer to its edge than text.
    final hasLeading = b.leadingIcon != null || b.leadingBuilder != null;
    final padStart = link ? 0.0 : (iconOnly ? 0.0 : (hasLeading ? size.buttonIconPx : size.buttonPx));
    final padEnd = link ? 0.0 : (iconOnly ? 0.0 : (b.trailingIcon != null ? size.buttonIconPx : size.buttonPx));

    // The stroke cue repaints only; a glyph whose color fades on hover
    // (ghost) rebuilds its own leaf through the 80ms fade.
    Widget glyph(GlazeIconData icon) => paint.fgHover == null
        ? GlazeIcon(icon, size: size.icon, color: paint.fg, strokeWidthOf: _stroke)
        : Reactive(
            builder: (context) => GlazeIcon(icon, size: size.icon, color: _fgColor(paint), strokeWidthOf: _stroke),
          );

    final label = b.label == null
        ? null
        : Reactive(
            builder: (context) {
              final style = t.text.control.copyWith(
                color: _fgColor(paint),
                decoration: link && _hover.value.value > 0.5 ? TextDecoration.underline : TextDecoration.none,
                decorationColor: _fgColor(paint),
              );
              return Text(b.label!, style: style, maxLines: 1, softWrap: false, overflow: TextOverflow.ellipsis);
            },
          );

    final start = b.expand && b.alignment == GlazeButtonAlign.start;
    final reserveLeading = b.loading != null && !hasLeading && b.trailingIcon == null;
    final content = Reactive(
      builder: (context) {
        final busy = _busy.value;
        Widget spinner(double extent) => GlazeSpinner(label: null, size: extent, color: paint.fg);
        if (iconOnly) return busy ? spinner(size.control) : glyph(b.icon!);

        final row = Row(
          mainAxisSize: b.expand ? MainAxisSize.max : MainAxisSize.min,
          mainAxisAlignment: start ? MainAxisAlignment.start : MainAxisAlignment.center,
          spacing: size.buttonGap,
          children: [
            if (b.leadingBuilder != null)
              busy
                  ? spinner(size.icon)
                  : Reactive(
                      builder: (context) =>
                          SizedBox.square(dimension: size.icon, child: b.leadingBuilder!(context, _fgColor(paint))),
                    )
            else if (b.leadingIcon != null)
              busy ? spinner(size.icon) : glyph(b.leadingIcon!)
            else if (busy && reserveLeading)
              spinner(size.icon),
            if (label != null)
              start
                  ? Expanded(
                      child: Align(alignment: AlignmentDirectional.centerStart, child: label),
                    )
                  : Flexible(child: label),
            if (label == null && start) const Spacer(),
            if (b.trailingIcon != null) busy && !hasLeading ? spinner(size.icon) : glyph(b.trailingIcon!),
          ],
        );
        // A text-only button reserves the spinner's space at rest, split
        // evenly so a centered label stays centered until the spinner enters.
        if (!busy && reserveLeading && !b.expand) {
          return Padding(
            padding: EdgeInsets.symmetric(horizontal: (size.icon + size.buttonGap) / 2),
            child: row,
          );
        }
        return row;
      },
    );

    Widget body = Padding(
      padding: EdgeInsetsDirectional.only(start: padStart, end: padEnd),
      child: Center(widthFactor: b.expand ? null : 1, heightFactor: 1, child: content),
    );
    body = SizedBox(
      height: link ? null : size.control,
      width: iconOnly ? size.control : (b.expand ? double.infinity : null),
      child: body,
    );
    body = ReactivePaint(
      painter: _ButtonPainter(
        look: paint,
        radius: t.shape.button,
        focusRing: t.brand.focusRing,
        hover: _hover.value,
        press: _press.value,
        ring: _ring.value,
        focusVisible: _s.focusVisible,
        link: link,
      ),
      child: body,
    );
    // Disabled at half strength; a loading button stays full (busy, not off).
    if (!halveWhenOff) return body;
    return Reactive(
      builder: (context) {
        final off = (b.disabled?.value ?? false) && !_busy.value;
        return Opacity(opacity: off ? 0.5 : 1, child: body);
      },
    );
  }

  Color _fgColor(_Paint p) => Color.lerp(p.fg, p.fgHover ?? p.fg, _hover.value.value)!;
}

class _ButtonPainter extends ReactivePainter {
  _ButtonPainter({
    required this.look,
    required this.radius,
    required this.focusRing,
    required this.hover,
    required this.press,
    required this.ring,
    required this.focusVisible,
    required this.link,
  });

  final _Paint look;
  final double radius;
  final Color focusRing;
  final Readable<double> hover;
  final Readable<double> press;
  final Readable<double> ring;
  final Readable<bool> focusVisible;
  final bool link;

  @override
  void paint(Canvas canvas, Size size) {
    final box = rrectOf(Offset.zero & size, radius);
    if (!link) {
      final h = hover.value, a = press.value, spread = ring.value;
      final p = look;
      final bg = lerp3(p.bg, p.bgHover ?? p.bg, p.bgActive ?? p.bgHover ?? p.bg, h, a);
      final rc = lerp3(p.ring, p.ringHover ?? p.ring, p.ringActive ?? p.ringHover ?? p.ring, h, a);
      // `::before` at inset 1, corners inherited; the spread ring around it.
      final surface = rrectOf((Offset.zero & size).deflate(1), radius);
      if (bg.a > 0) canvas.drawRRect(surface, Paint()..color = bg);
      paintOuterRing(canvas, surface, rc, width: spread);
      // Tertiary: the outer band hands off to an inset band as it collapses.
      if (p.insetOnPress) paintInnerRing(canvas, surface, rc, width: 1 - spread);
    }
    if (focusVisible.value) paintOuterRing(canvas, box, focusRing);
  }
}
