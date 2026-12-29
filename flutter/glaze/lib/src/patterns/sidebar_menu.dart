import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../foundation/interaction.dart';
import '../foundation/paint.dart';
import '../foundation/readable.dart';
import '../components/avatar.dart';
import '../components/menu.dart';
import '../components/nav_menu.dart';
import '../icons/icon.dart';
import '../motion/motion.dart';
import '../theme/text.dart';
import '../theme/theme.dart';

/// A group's caption above its rows (the web's
/// `SidebarGroupLabel`): the caption role in `mutedForeground` at 70%, 8px
/// above and below. Its text sits at the 12px inset of [GlazeNavMenu] rows and
/// of [GlazeSidebarMenuButton]'s `sm` and `md` rows, so a label lines up with
/// the rows it names (the design file draws both at 8px; the nav rows are 12).
/// Announced as a header.
class GlazeSidebarGroupLabel extends StatelessWidget {
  const GlazeSidebarGroupLabel(this.label, {super.key});

  final String label;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    return Semantics(
      header: true,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
        child: Text(
          label,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: t.text.caption.copyWith(color: t.colors.mutedForeground.withValues(alpha: 0.7)),
        ),
      ),
    );
  }
}

/// The height steps of a [GlazeSidebarMenuButton].
enum GlazeSidebarButtonSize {
  /// A sub-menu row: `size.navSub` (28px, FF h-7).
  sm,

  /// A menu row: `size.navRow` (32px, FF h-8), the height of a
  /// [GlazeNavMenu] row. The default.
  md,

  /// The 48px account row: a title, with a second line under it when there is
  /// a [GlazeSidebarMenuButton.description], and room for an avatar.
  lg,
}

/// A sidebar row (the web's `SidebarMenuButton`): a
/// pressable with a leading glyph or widget, a label, an optional second line
/// and an optional trailing glyph.
///
/// **Look**: radius `shape.item`; muted ink that fades to the foreground in
/// 80ms as the row lights (hover, keyboard focus, held or [active]), the
/// glyph thickening 1.5 → 2 as in [GlazeNavMenu]; `colors.hover` under the
/// pointer and `colors.active` while [active] or held, the label semibold
/// while [active] (its width held by an invisible semibold copy). Text is the
/// control role, `sm` and `md` rows are [GlazeNavMenu]'s size and ink (12px
/// inset, 8px gap, 16px glyph). The `lg` row is 48px with an 8px inset (the
/// leading slot is an avatar's, not a glyph's) and, given [description], the
/// caption role under the label in `mutedForeground` at 60%.
///
/// **As a menu trigger**: give it the [GlazeMenuTrigger]'s focus node and open
/// state, `trigger: (context, t) => GlazeSidebarMenuButton(label: ..., focusNode: t.focusNode, active:
/// t.open, onPressed: t.toggle)`. [expanded] adds the open state to the
/// semantics (`aria-expanded`).
///
/// **Semantics**: one button named by the label, and the description when
/// there is one (`label\ndescription`); [leading] and the trailing glyph are
/// decorative.
class GlazeSidebarMenuButton extends StatefulWidget {
  const GlazeSidebarMenuButton({
    super.key,
    required this.label,
    this.description,
    this.icon,
    this.leading,
    this.trailingIcon,
    this.size = GlazeSidebarButtonSize.md,
    this.active,
    this.disabled,
    this.expanded,
    this.onPressed,
    this.focusNode,
    this.autofocus = false,
  }) : assert(icon == null || leading == null, 'Give an icon or a leading widget, not both.'),
       assert(description == null || size == GlazeSidebarButtonSize.lg, 'A description needs size lg.');

  /// The row's title.
  final String label;

  /// The second line (a plan, an email); `lg` rows only.
  final String? description;

  /// A 16px glyph in the row's ink.
  final GlazeIconData? icon;

  /// Any widget in the leading slot (a [GlazeAvatar], a workspace's letter
  /// tile), as given; it is excluded from semantics.
  final Widget? leading;

  /// A glyph at the row's trailing edge in the row's ink (the chevrons
  /// up-down of an account switcher, a disclosure chevron).
  final GlazeIconData? trailingIcon;
  final GlazeSidebarButtonSize size;

  /// The current page, or the open menu of a trigger: `colors.active`.
  final Readable<bool>? active;
  final Readable<bool>? disabled;

  /// A disclosing row's open state, announced to assistive technology.
  final Readable<bool>? expanded;
  final VoidCallback? onPressed;
  final FocusNode? focusNode;
  final bool autofocus;

  @override
  State<GlazeSidebarMenuButton> createState() => _GlazeSidebarMenuButtonState();
}

class _GlazeSidebarMenuButtonState extends State<GlazeSidebarMenuButton> {
  @override
  Widget build(BuildContext context) {
    final w = widget;
    return GlazePressable(
      onPressed: w.onPressed,
      disabled: w.disabled,
      focusNode: w.focusNode,
      autofocus: w.autofocus,
      expanded: w.expanded,
      semanticLabel: w.description == null ? w.label : '${w.label}\n${w.description}',
      excludeChildSemantics: true,
      builder: (context, state) => _Row(widget: w, state: state),
    );
  }
}

class _Row extends StatefulWidget {
  const _Row({required this.widget, required this.state});
  final GlazeSidebarMenuButton widget;
  final GlazeInteraction state;
  @override
  State<_Row> createState() => _RowState();
}

class _RowState extends State<_Row> with TickerProviderStateMixin, ReactiveState<_Row> {
  GlazeInteraction get _s => widget.state;
  // The row follows whichever `active` the button was last given.
  late final WidgetInput<Readable<bool>> _activeIn = input(widget.widget.active ?? glazeNo, name: 'sidebar.active');
  bool get _active => _activeIn.now;

  late final Computed<bool> _held = computed(() => _s.pressed.value && !_s.disabled.value, name: 'sidebar.held');
  late final Computed<bool> _hot = computed(() => _s.hovered.value && !_s.disabled.value, name: 'sidebar.hot');
  late final Computed<bool> _lit = computed(
    () => _hot.value || _held.value || _active || _s.focusVisible.value,
    name: 'sidebar.lit',
  );
  // 80ms fades (`GlazeTransition.fade`): the hover fill, the active fill, and
  // the ink with the glyph's weight.
  late final GlazeMotion<double> _hover = motionDouble(0, name: 'sidebar.hover');
  late final GlazeMotion<double> _press = motionDouble(_activeIn.peekNow ? 1 : 0, name: 'sidebar.press');
  late final GlazeMotion<double> _glow = motionDouble(_lit.peek() ? 1 : 0, name: 'sidebar.glow');
  late final Computed<double> _stroke = computed(() => 1.5 + 0.5 * _glow.value.value, name: 'sidebar.stroke');
  final _stops = <void Function()>[];

  @override
  void initState() {
    super.initState();
    _stops.add(watch(() => _hot.value, (v, _, _) => _hover.animateTo(v ? 1 : 0, GlazeTransition.fade)));
    _stops.add(watch(() => _active || _held.value, (v, _, _) => _press.animateTo(v ? 1 : 0, GlazeTransition.fade)));
    _stops.add(watch(() => _lit.value, (v, _, _) => _glow.animateTo(v ? 1 : 0, GlazeTransition.fade)));
  }

  @override
  void didUpdateWidget(_Row old) {
    super.didUpdateWidget(old);
    _activeIn.sync(widget.widget.active ?? glazeNo);
  }

  @override
  void dispose() {
    for (final stop in _stops) {
      stop();
    }
    _hover.dispose();
    _press.dispose();
    _glow.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final w = widget.widget;
    final lg = w.size == GlazeSidebarButtonSize.lg;
    final height = switch (w.size) {
      GlazeSidebarButtonSize.sm => t.size.navSub,
      GlazeSidebarButtonSize.md => t.size.navRow,
      GlazeSidebarButtonSize.lg => 48.0,
    };
    final muted = t.colors.mutedForeground, ink = t.colors.foreground;
    Color tone() => Color.lerp(muted, ink, _glow.value.value)!;
    final base = t.text.control;

    Widget glyph(GlazeIconData icon) => Reactive(
      builder: (context) => GlazeIcon(icon, size: t.size.icon, color: tone(), strokeWidthOf: _stroke),
    );

    final label = Stack(
      alignment: AlignmentDirectional.centerStart,
      children: [
        // The bold sizer: holds the semibold width.
        Visibility.maintain(
          visible: false,
          child: Text(w.label, maxLines: 1, style: base.weight(GlazeWeight.semibold)),
        ),
        Reactive(
          builder: (context) => Text(
            w.label,
            maxLines: 1,
            softWrap: false,
            overflow: TextOverflow.ellipsis,
            style: base.copyWith(color: tone()).weight(_active ? GlazeWeight.semibold : GlazeWeight.normal),
          ),
        ),
      ],
    );

    Widget row = Padding(
      padding: EdgeInsets.symmetric(horizontal: lg ? 8 : 12),
      child: Row(
        spacing: t.size.gap,
        children: [
          if (w.icon != null) glyph(w.icon!) else if (w.leading != null) ExcludeSemantics(child: w.leading!),
          Expanded(
            child: w.description == null
                ? label
                : Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      label,
                      Reactive(
                        builder: (context) => Text(
                          w.description!,
                          maxLines: 1,
                          softWrap: false,
                          overflow: TextOverflow.ellipsis,
                          style: t.text.caption.copyWith(color: muted.withValues(alpha: 0.6)),
                        ),
                      ),
                    ],
                  ),
          ),
          if (w.trailingIcon != null) glyph(w.trailingIcon!),
        ],
      ),
    );
    row = SizedBox(height: height, child: row);
    row = ReactivePaint(
      painter: _RowPainter(
        hover: t.colors.hover,
        active: t.colors.active,
        ring: t.brand.focusRing,
        radius: t.shape.item,
        ringRadius: t.shape.focusRing,
        h: _hover.value,
        a: _press.value,
        focusVisible: _s.focusVisible,
      ),
      child: row,
    );
    return Reactive(
      builder: (context) => Opacity(opacity: _s.disabled.value ? 0.5 : 1, child: row),
    );
  }
}

class _RowPainter extends ReactivePainter {
  _RowPainter({
    required this.hover,
    required this.active,
    required this.ring,
    required this.radius,
    required this.ringRadius,
    required this.h,
    required this.a,
    required this.focusVisible,
  });

  final Color hover, active, ring;
  final double radius, ringRadius;
  final Readable<double> h, a;
  final Readable<bool> focusVisible;

  @override
  void paint(Canvas canvas, Size size) {
    final box = rrectOf(Offset.zero & size, radius);
    final fill = lerp3(hover.withValues(alpha: 0), hover, active, h.value, a.value);
    if (fill.a > 0) canvas.drawRRect(box, Paint()..color = fill);
    if (focusVisible.value) {
      // 1px focus ring 2px outside the row (as GlazeNavMenu's).
      final outer = rrectOf((Offset.zero & size).inflate(2), ringRadius);
      paintInnerRing(canvas, outer, ring);
    }
  }
}
