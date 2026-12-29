import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../foundation/fluid_hover.dart';
import '../foundation/interaction.dart';
import '../behavior/change.dart';
import '../behavior/nav_menu.dart';
import '../icons/icon.dart';
import '../motion/motion.dart';
import '../raw/nav_menu.dart';
import '../theme/color.dart';
import '../theme/text.dart';
import '../theme/theme.dart';
import '../tokens/tokens.g.dart';

/// Builds a slot of a nav row. [lit] is the row's lit state (hover, keyboard
/// focus or the current route), for content that changes with it; read it in
/// a `Reactive`. The slot already sits in the row's text color, which fades
/// muted → foreground in 80ms as the row lights (DefaultTextStyle and
/// IconTheme), so plain text and icons need nothing; set a color to opt out.
typedef GlazeNavSlotBuilder = Widget Function(BuildContext context, Readable<bool> lit);

/// An entry of a [GlazeNavMenu]: a link ([GlazeNavItem]) or a gap between
/// groups ([GlazeNavGap]).
@immutable
sealed class GlazeNavEntry<T> {
  const GlazeNavEntry();
}

/// Space between two groups of links in one menu. The menu stays one list:
/// one hover highlight, one route background, arrow keys run across groups.
/// The highlight fades out over the gap, as over any empty space.
final class GlazeNavGap<T> extends GlazeNavEntry<T> {
  const GlazeNavGap({this.size = 6});
  final double size;
}

/// One link of a [GlazeNavMenu] (web `NavItem`, src/components/nav-menu.tsx).
final class GlazeNavItem<T> extends GlazeNavEntry<T> {
  const GlazeNavItem({
    required this.value,
    required this.label,
    this.icon,
    this.leading,
    this.trailing,
    this.semanticValue,
    this.isNew = false,
    this.isUpdated = false,
    this.dotColor,
  }) : assert(icon == null || leading == null, 'Give an icon or a leading slot, not both.');

  /// Replaces [icon] with any widget in the 16px glyph slot (an app's own
  /// mark). It gets the row's tone like [trailing].
  final GlazeNavSlotBuilder? leading;

  /// Content at the row's end (a shortcut, a count, a status, a badge), after
  /// the label, which truncates first. Slots are visual: say what they mean
  /// with [semanticValue].
  final GlazeNavSlotBuilder? trailing;

  /// What the slots say, announced as the link's value ("3/4 online",
  /// "waiting for your answer"); null announces nothing.
  final Readable<String?>? semanticValue;

  /// The route this link goes to (the web's `href`).
  final T value;
  final String label;
  final GlazeIconData? icon;

  /// A status dot after the label (blue unless [dotColor]).
  final bool isNew;

  /// The dot, always blue.
  final bool isUpdated;
  final Color? dotColor;
}

/// Fluid Functionalism NavMenu (src/components/nav-menu.tsx,
/// src/styles/nav-menu.stylex.ts, src/motion/fluid/nav-menu.ts): a flat list
/// of links on one fluid hover scope.
///
/// - The hover highlight (`colors.hover`) glides to the row under the pointer
///   on the `fast` spring, fading in at the active route on a fresh pass.
/// - The active route keeps a `colors.active` background that springs between
///   rows on `moderate` (out on the moderate exit tween).
/// - Keyboard focus draws a 1px `brand.focusRing` ring 2px outside the row
///   (`fast`); arrows (all four), Home and End move between links, wrapping.
///   The route's link is the one Tab stop (the first link when none is
///   current). Enter follows the link.
/// - A lit row (hover, keyboard focus or route) fades its label and glyph to
///   the foreground in 80ms and thickens the glyph 1.5 → 2; the route's label
///   is semibold, its width held by an invisible semibold copy.
///
/// [value] is the current route, controlled: a click asks [onValueChange]
/// and the app writes its own source to navigate. Omit it and the menu owns
/// the route, starting at [defaultValue]. [onValueChange] runs before a user or agent navigation is
/// written and may cancel or override it (`details.reason` is a
/// [NavMenuChangeReason]); [onActivate] runs after every activation, even of
/// the current link (close a drawer); a write to [value] is never reported.
/// Hover from a touch pointer lights nothing (the fluid hover filters by
/// pointer kind); keyboard focus and the route's background stay.
class GlazeNavMenu<T> extends StatelessWidget {
  const GlazeNavMenu({
    super.key,
    required this.items,
    this.value,
    this.defaultValue,
    this.onValueChange,
    this.onActivate,
    this.semanticLabel,
  });

  /// Links, optionally in groups split by [GlazeNavGap].
  final List<GlazeNavEntry<T>> items;
  final Readable<T?>? value;
  final T? defaultValue;

  /// A user or agent is navigating to a link: called before the write, may
  /// cancel or override. Not called for the current link or for writes to
  /// [value].
  final GlazeChangeCallback<T?, NavMenuChangeReason>? onValueChange;

  /// A link was activated (press, tap, Enter), after the change was asked for.
  final void Function(T value, ChangeSource source)? onActivate;

  /// The navigation's accessible name (the web's `aria-label`).
  final String? semanticLabel;

  @override
  Widget build(BuildContext context) {
    final rows = [
      for (final entry in items)
        if (entry is GlazeNavItem<T>) entry,
    ];
    return RawNavMenu<T>(
      links: [for (final r in rows) NavMenuLink<T>(r.value, r.label)],
      value: value,
      defaultValue: defaultValue,
      onValueChange: onValueChange,
      onActivate: onActivate,
      semanticLabel: semanticLabel,
      linkBuilder: (context, link) => _NavRow<T>(item: rows[link.index], index: link.index, current: link.current),
      builder: (context, parts) => _NavLook<T>(parts: parts, entries: items),
    );
  }
}

/// The look over a [RawNavMenu]: the fluid hover, the route's background and
/// the keyboard ring, under the rows.
class _NavLook<T> extends StatefulWidget {
  const _NavLook({required this.parts, required this.entries});
  final RawNavMenuParts<T> parts;
  final List<GlazeNavEntry<T>> entries;

  @override
  State<_NavLook<T>> createState() => _NavLookState<T>();
}

class _NavLookState<T> extends State<_NavLook<T>> with ReactiveState<_NavLook<T>> {
  /// The keyboard-focused row while focus is visible (the ring's row).
  final Signal<int?> _focused = signal(null, name: 'nav.focused');
  late final Computed<int?> _ring = computed(
    () => GlazeModality.keyboard.value ? _focused.value : null,
    name: 'nav.ring',
  );
  final _hover = GlobalKey<GlazeFluidHoverState>();

  void _focusChanged(int i, bool focused) {
    if (focused) {
      _hover.currentState?.setActive(i);
      _focused.value = i;
      return;
    }
    // Focus left this row: if it left the menu, clear (decided after focus
    // settled on its new node).
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted || widget.parts.hasFocus) return;
      _focused.value = null;
      _hover.currentState?.setActive(null);
    });
  }

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final parts = widget.parts;
    var i = 0;
    final children = <Widget>[
      for (final entry in widget.entries)
        switch (entry) {
          GlazeNavGap(:final size) => SizedBox(height: size),
          final GlazeNavItem<T> item => () {
            final index = i++;
            return GlazeFluidItem(
              index: index,
              child: parts.link(
                index,
                semanticValue: item.semanticValue,
                onFocusChange: (f) => _focusChanged(index, f),
              ),
            );
          }(),
        },
    ];
    return parts.list(
      GlazeFluidHover(
        key: _hover,
        highlight: GlazeFluidLook(color: t.colors.hover, radius: t.shape.bg),
        from: () => parts.controller.route.peek(),
        layers: [
          GlazeFluidLayer(
            index: parts.controller.route,
            look: GlazeFluidLook(color: t.colors.active, radius: t.shape.bg),
            enter: GlazeMotionTokens.moderate,
            exit: GlazeMotionTokens.moderate,
          ),
          GlazeFluidLayer(
            index: _ring,
            look: GlazeFluidLook(color: const Color(0x00000000), border: t.brand.focusRing, radius: t.shape.focusRing),
            enter: GlazeMotionTokens.fast,
            exit: GlazeMotionTokens.fast,
            above: true,
            outset: 2,
          ),
        ],
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: children,
        ),
      ),
    );
  }
}

class _NavRow<T> extends StatefulWidget {
  const _NavRow({required this.item, required this.index, required this.current});

  final GlazeNavItem<T> item;
  final int index;
  final Readable<bool> current;

  @override
  State<_NavRow<T>> createState() => _NavRowState<T>();
}

class _NavRowState<T> extends State<_NavRow<T>> with TickerProviderStateMixin, ReactiveState<_NavRow<T>> {
  // The fluid hover's lit row, read from the scope this row sits in.
  late final Readable<int?> _lit = GlazeFluidScope.maybeOf(context)!.lit;
  Readable<bool> get _current => widget.current;
  late final Computed<bool> _isLit = computed(() => _current.value || _lit.value == widget.index, name: 'nav.row.lit');
  late final GlazeMotion<double> _glow = motionDouble(_isLit.peek() ? 1 : 0, name: 'nav.row.glow');
  late final Computed<double> _stroke = computed(() => 1.5 + 0.5 * _glow.value.value, name: 'nav.row.stroke');
  late final void Function() _stop;

  @override
  void initState() {
    super.initState();
    _stop = watch(() => _isLit.value, (lit, _, _) {
      _glow.animateTo(lit ? 1 : 0, GlazeTransition.fade);
    });
  }

  @override
  void dispose() {
    _stop();
    _glow.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final item = widget.item;
    final muted = t.colors.mutedForeground, ink = t.colors.foreground;
    Color tone() => Color.lerp(muted, ink, _glow.value.value)!;
    final base = t.text.control;

    return SizedBox(
      height: t.size.navRow,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 12),
        child: Row(
          children: [
            if (item.icon != null) ...[
              Reactive(
                builder: (context) => GlazeIcon(item.icon!, size: t.size.icon, color: tone(), strokeWidthOf: _stroke),
              ),
              const SizedBox(width: 8),
            ] else if (item.leading != null) ...[
              SizedBox.square(
                dimension: t.size.icon,
                child: _Toned(tone: tone, size: t.size.icon, child: item.leading!(context, _isLit)),
              ),
              const SizedBox(width: 8),
            ],
            Expanded(
              child: Stack(
                alignment: AlignmentDirectional.centerStart,
                children: [
                  // The bold sizer: holds the semibold width.
                  ExcludeSemantics(
                    child: Visibility.maintain(
                      visible: false,
                      child: Text(item.label, maxLines: 1, style: base.weight(GlazeWeight.semibold)),
                    ),
                  ),
                  Reactive(
                    builder: (context) => Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Flexible(
                          child: Text(
                            item.label,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: base
                                .copyWith(color: tone())
                                .weight(_current.value ? GlazeWeight.semibold : GlazeWeight.normal),
                          ),
                        ),
                        if (item.isNew || item.isUpdated) ...[
                          const SizedBox(width: 8),
                          _Dot(color: item.isUpdated ? _blue : (item.dotColor ?? _blue)),
                        ],
                      ],
                    ),
                  ),
                ],
              ),
            ),
            if (item.trailing != null) ...[
              const SizedBox(width: 8),
              _Toned(tone: tone, size: t.size.icon, child: item.trailing!(context, _isLit)),
            ],
          ],
        ),
      ),
    );
  }
}

/// A slot in the row's live tone: only the text and icons inside rebuild
/// through the fade, not the slot's own widgets.
class _Toned extends StatelessWidget {
  const _Toned({required this.tone, required this.size, required this.child});
  final Color Function() tone;
  final double size;
  final Widget child;
  @override
  Widget build(BuildContext context) => Reactive(
    builder: (context) {
      final c = tone();
      return IconTheme.merge(
        data: IconThemeData(color: c, size: size),
        child: DefaultTextStyle.merge(
          style: TextStyle(color: c),
          child: child,
        ),
      );
    },
  );
}

final _blue = GlazeColor.oklch(0.623, 0.214, 259.815);

class _Dot extends StatelessWidget {
  const _Dot({required this.color});
  final Color color;
  @override
  Widget build(BuildContext context) => Container(
    width: 6,
    height: 6,
    decoration: BoxDecoration(color: color, shape: BoxShape.circle),
  );
}
