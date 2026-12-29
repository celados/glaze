import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../foundation/fluid_hover.dart';
import '../foundation/interaction.dart';
import '../foundation/paint.dart';
import '../foundation/readable.dart';
import '../icons/icon.dart';
import '../motion/motion.dart';
import '../theme/color.dart';
import '../theme/text.dart';
import '../theme/theme.dart';

// Fluid Functionalism Card (`src/components/card.tsx`, `src/stylex/card.ts`,
// `src/styles/card.stylex.ts`): shadcn's compositional card on FF tokens. The
// surface is transparent and borderless; a [GlazeCardGroup] owns layout, the
// hairline dividers and the magnetic hover highlight. Tailwind's `/60` and
// `/70` modifiers are oklab mixes with transparent (`GlazeColor.fade`).
//
// Left out of this port: `CardImage` and `CardMedia(logo:)` (no image
// pipeline; the inline-image reflow goes with it), `CardButton(href:,
// external:)` (no links, no arrow icon), `Card(href:)`.

/// How each card lays its content out (`CardOrientation`).
enum GlazeCardOrientation {
  /// Stacked vertically: media and header on top, footer below.
  card,

  /// A horizontal row: leading media, flexible header, trailing footer.
  inline,
}

/// `CardGroupOptions.border`.
enum GlazeCardBorder {
  /// Borderless, separated only by hairlines.
  none,

  /// One shared frame, or one per card when the group is `separated`.
  outlined,
}

/// `cardButton` variants (`CardButtonVariant`), minus the web's `link` href.
enum GlazeCardButtonVariant { primary, secondary, ghost, link }

Color _hairline(GlazeThemeData t) => GlazeColor.fade(t.colors.border, 0.6);

// ---------------------------------------------------------------------------
// Group
// ---------------------------------------------------------------------------

/// What a card in a group reads about it: its position and the group's shape.
class _CardSlot extends InheritedWidget {
  const _CardSlot({
    required this.index,
    required this.count,
    required this.columns,
    required this.orientation,
    required this.separated,
    required this.outlined,
    required this.active,
    required this.registry,
    required super.child,
  });

  final int index;
  final int count;
  final int columns;
  final GlazeCardOrientation orientation;
  final bool separated;
  final bool outlined;

  /// The card lit by the group's fluid hover.
  final Readable<int?> active;

  /// Each card's `selected` by index, so a card knows its neighbours'.
  final Map<int, Readable<bool>> registry;

  static _CardSlot? maybeOf(BuildContext context) => context.dependOnInheritedWidgetOfExactType<_CardSlot>();

  @override
  bool updateShouldNotify(_CardSlot old) =>
      index != old.index ||
      count != old.count ||
      columns != old.columns ||
      orientation != old.orientation ||
      separated != old.separated ||
      outlined != old.outlined;
}

/// The Fluid Functionalism card group (`CardGroup`): owns layout (a list, rows
/// or a grid), the hairlines between cards and the fluid hover highlight.
/// Cards join by position; only an enabled, pressable card is a hover target.
///
/// - [children]: [GlazeCard]s, in order.
/// - [orientation]: how each card lays its content out.
/// - [columns]: grid columns (cards fill rows left to right).
/// - [border]: [GlazeCardBorder.outlined] draws one shared frame (one per card
///   when [separated]).
/// - [separated]: individually shaped cards with an 8px gap instead of one
///   block divided by hairlines.
/// - [fluidHover]: the magnetic highlight that previews where a click lands.
class GlazeCardGroup extends StatefulWidget {
  const GlazeCardGroup({
    super.key,
    required this.children,
    this.orientation = GlazeCardOrientation.card,
    this.columns = 1,
    this.border = GlazeCardBorder.none,
    this.separated = false,
    this.fluidHover = true,
  });

  final List<Widget> children;
  final GlazeCardOrientation orientation;
  final int columns;
  final GlazeCardBorder border;
  final bool separated;
  final bool fluidHover;

  @override
  State<GlazeCardGroup> createState() => _GlazeCardGroupState();
}

class _GlazeCardGroupState extends State<GlazeCardGroup> {
  final Signal<int?> _active = signal(null, name: 'card.group.active');
  final _registry = <int, Readable<bool>>{};

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final w = widget;
    final cols = w.columns < 1 ? 1 : w.columns;
    final n = w.children.length;
    final outlined = w.border == GlazeCardBorder.outlined;

    Widget slot(int i) => _CardSlot(
      index: i,
      count: n,
      columns: cols,
      orientation: w.orientation,
      separated: w.separated,
      outlined: outlined,
      active: _active,
      registry: _registry,
      child: w.children[i],
    );

    final gap = w.separated ? 8.0 : 0.0;
    Widget grid;
    if (cols == 1) {
      grid = Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: gap,
        children: [for (var i = 0; i < n; i++) slot(i)],
      );
    } else {
      grid = Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: gap,
        children: [
          for (var r = 0; r * cols < n; r++)
            IntrinsicHeight(
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                spacing: gap,
                children: [
                  for (var c = 0; c < cols; c++)
                    Expanded(child: r * cols + c < n ? slot(r * cols + c) : const SizedBox.shrink()),
                ],
              ),
            ),
        ],
      );
    }

    if (w.fluidHover) {
      grid = GlazeFluidHover(
        highlight: GlazeFluidLook(color: t.colors.hover, radius: t.shape.container),
        onActiveChange: (i) => _active.value = i,
        child: grid,
      );
    }

    // A shared frame clips the highlight and dividers to its rounded corners.
    if (outlined && !w.separated) {
      grid = DecoratedBox(
        decoration: BoxDecoration(
          border: Border.all(color: _hairline(t)),
          borderRadius: BorderRadius.circular(t.shape.container),
        ),
        child: ClipRRect(borderRadius: BorderRadius.circular(t.shape.container - 1), child: grid),
      );
    }
    return DefaultTextStyle.merge(
      style: TextStyle(color: t.colors.foreground),
      child: grid,
    );
  }
}

// ---------------------------------------------------------------------------
// Card
// ---------------------------------------------------------------------------

/// What the parts of one card read from it.
class _CardScope extends InheritedWidget {
  const _CardScope({required this.inline, required this.selected, required this.dismissYield, required super.child});

  final bool inline;
  final Readable<bool> selected;

  /// An inline card yields room at its header's end for the corner dismiss
  /// while it is shown.
  final Readable<bool> dismissYield;

  static _CardScope? maybeOf(BuildContext context) => context.dependOnInheritedWidgetOfExactType<_CardScope>();

  @override
  bool updateShouldNotify(_CardScope old) =>
      inline != old.inline || !identical(selected, old.selected) || !identical(dismissYield, old.dismissYield);
}

/// The Fluid Functionalism Card (`Card`): transparent and borderless. A card
/// in a [GlazeCardGroup] takes the group's orientation and joins its fluid
/// hover and dividers; a standalone card is its own rounded, clipped tile.
///
/// - [children]: the parts ([GlazeCardMedia], [GlazeCardHeader],
///   [GlazeCardContent], [GlazeCardFooter]). Stacked, they form a column; in
///   an inline group a row (the header takes the remaining width).
/// - [onPressed]: makes the whole card a target (a stretched button; nested
///   buttons stay independently pressable). A standalone one gets its own
///   hover tint; in a group the fluid hover previews it.
/// - [label]: the accessible name of the pressable card.
/// - [selected]: persistent selected state (the `colors.active` fill and an
///   emphasized title), on top of the transient hover.
/// - [disabled]: half opacity, no pointer, no focus.
/// - [dismissible]: shows a corner dismiss button; [dismissOnHover] keeps it
///   hidden until the card is hovered or holds focus.
/// - [onDismiss]: called when the dismiss button is pressed.
class GlazeCard extends StatefulWidget {
  const GlazeCard({
    super.key,
    required this.children,
    this.onPressed,
    this.label,
    this.selected,
    this.disabled,
    this.dismissible = false,
    this.dismissOnHover = true,
    this.onDismiss,
    this.focusNode,
  });

  final List<Widget> children;
  final VoidCallback? onPressed;
  final String? label;
  final Readable<bool>? selected;
  final Readable<bool>? disabled;
  final bool dismissible;
  final bool dismissOnHover;
  final VoidCallback? onDismiss;
  final FocusNode? focusNode;

  @override
  State<GlazeCard> createState() => _GlazeCardState();
}

/// Nested targets (footer, action, dismiss) claim a press so the card's own
/// target, which hears every pointer in its box, does not also fire: the web
/// stacks those parts above the stretched overlay.
class _CardClaim {
  bool claimed = false;
}

class _CardClaimScope extends InheritedWidget {
  const _CardClaimScope({required this.claim, required super.child});
  final _CardClaim claim;

  static _CardClaim? of(BuildContext context) => context.getInheritedWidgetOfExactType<_CardClaimScope>()?.claim;

  @override
  bool updateShouldNotify(_CardClaimScope old) => false;
}

/// Wraps a nested target so a press on it is its own, not the card's.
class _Claim extends StatelessWidget {
  const _Claim({required this.child});
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final claim = _CardClaimScope.of(context);
    if (claim == null) return child;
    void release(PointerEvent _) => scheduleMicrotask(() => claim.claimed = false);
    return Listener(
      onPointerDown: (_) => claim.claimed = true,
      onPointerUp: release,
      onPointerCancel: release,
      child: child,
    );
  }
}

class _GlazeCardState extends State<GlazeCard> {
  final _claim = _CardClaim();

  @override
  Widget build(BuildContext context) {
    final w = widget;
    final slot = _CardSlot.maybeOf(context);
    Widget body(GlazeInteraction? state) => _CardBody(card: w, state: state, slot: slot);
    Widget card = w.onPressed == null
        ? body(null)
        : GlazePressable(
            onPressed: () {
              if (_claim.claimed) return;
              w.onPressed!();
            },
            disabled: w.disabled,
            focusNode: w.focusNode,
            semanticLabel: w.label,
            selected: w.selected,
            cursor: SystemMouseCursors.click,
            builder: (context, state) => body(state),
          );
    // A fluid-hover target only when it is a live click target.
    if (slot != null) {
      final inner = card;
      card = Reactive(
        builder: (context) => GlazeFluidItem(
          index: slot.index,
          disabled: w.onPressed == null || (w.disabled?.value ?? false),
          child: inner,
        ),
      );
    }
    final guarded = _CardClaimScope(claim: _claim, child: card);
    return Reactive(
      builder: (context) {
        final off = w.disabled?.value ?? false;
        return IgnorePointer(
          ignoring: off,
          child: Opacity(opacity: off ? 0.5 : 1, child: guarded),
        );
      },
    );
  }
}

class _CardBody extends StatefulWidget {
  const _CardBody({required this.card, required this.state, required this.slot});
  final GlazeCard card;
  final GlazeInteraction? state;
  final _CardSlot? slot;
  @override
  State<_CardBody> createState() => _CardBodyState();
}

class _CardBodyState extends State<_CardBody> with TickerProviderStateMixin, ReactiveState<_CardBody> {
  late final GlazeMotion<double> _hover = motionDouble(0, name: 'card.hover');
  late final GlazeMotion<double> _dismiss = motionDouble(
    widget.card.dismissible && !widget.card.dismissOnHover ? 1 : 0,
    name: 'card.dismiss',
  );
  final Signal<bool> _over = signal(false, name: 'card.over');
  final Signal<bool> _within = signal(false, name: 'card.within');
  late final Computed<bool> _shown = computed(() => _over.value || _within.value, name: 'card.dismissShown');
  late final Computed<bool> _yield = computed(
    () => !widget.card.dismissOnHover || _shown.value,
    name: 'card.headerYield',
  );
  final _stops = <void Function()>[];
  int? _registered;
  Map<int, Readable<bool>>? _registry;
  Readable<bool>? _registeredSelected;

  Readable<bool> get _selected => widget.card.selected ?? glazeNo;

  @override
  void initState() {
    super.initState();
    final s = widget.state;
    if (s != null) {
      _stops.add(
        watch(() => s.hovered.value && !s.disabled.value, (hovered, _, _) {
          _hover.animateTo(hovered ? 1 : 0, GlazeTransition.fade);
        }),
      );
    }
    _stops.add(
      watch(
        () =>
            widget.card.dismissible &&
            (!widget.card.dismissOnHover || _shown.value || (s?.focusVisible.value ?? false)),
        (show, _, _) {
          _dismiss.animateTo(show ? 1 : 0, GlazeTransition.fade);
        },
      ),
    );
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _register();
  }

  @override
  void didUpdateWidget(_CardBody old) {
    super.didUpdateWidget(old);
    // A card given another `selected` re-enters the group's registry with it.
    if (!identical(_registeredSelected, _selected)) _register();
  }

  void _register() {
    _unregister();
    final slot = widget.slot;
    if (slot != null) {
      _registered = slot.index;
      _registry = slot.registry;
      _registeredSelected = _selected;
      slot.registry[slot.index] = _selected;
    }
  }

  void _unregister() {
    if (_registered != null && identical(_registry?[_registered], _registeredSelected)) _registry?.remove(_registered);
    _registered = null;
  }

  @override
  void dispose() {
    _unregister();
    for (final stop in _stops) {
      stop();
    }
    _hover.dispose();
    _dismiss.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final size = t.size;
    final card = widget.card;
    final slot = widget.slot;
    final inline = slot?.orientation == GlazeCardOrientation.inline;
    final grouped = slot != null;
    final framed = grouped && slot.separated && slot.outlined;

    Widget content = inline
        ? Padding(
            padding: EdgeInsetsDirectional.only(start: size.cardPad),
            child: Row(crossAxisAlignment: CrossAxisAlignment.center, spacing: size.cardGap, children: card.children),
          )
        : Padding(
            padding: EdgeInsets.only(bottom: size.cardPad),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              mainAxisSize: MainAxisSize.min,
              children: card.children,
            ),
          );
    content = ConstrainedBox(constraints: const BoxConstraints(minHeight: 60), child: content);

    final children = <Widget>[content];
    if (card.dismissible) {
      children.add(
        PositionedDirectional(
          end: 8,
          top: 8,
          child: Reactive(
            builder: (context) => IgnorePointer(
              ignoring: _dismiss.value.value < 0.5,
              child: Opacity(
                opacity: _dismiss.value.value,
                child: _Claim(child: _DismissButton(onPressed: card.onDismiss)),
              ),
            ),
          ),
        ),
      );
    }

    Widget body = ReactivePaint(
      painter: _CardPainter(
        t: t,
        grouped: grouped,
        framed: framed,
        interactive: card.onPressed != null,
        selected: _selected,
        hover: _hover.value,
        focusVisible: widget.state?.focusVisible ?? glazeNo,
        slot: slot,
      ),
      child: Stack(clipBehavior: Clip.none, children: children),
    );

    // Standalone cards are their own tile; so are framed separated ones.
    if (!grouped || framed) {
      body = ClipRRect(borderRadius: BorderRadius.circular(t.shape.container), child: body);
    }

    body = Focus(
      canRequestFocus: false,
      skipTraversal: true,
      onFocusChange: (v) => _within.value = v,
      child: MouseRegion(
        opaque: false,
        onEnter: (_) => _over.value = true,
        onExit: (_) => _over.value = false,
        child: body,
      ),
    );

    return _CardScope(inline: inline, selected: _selected, dismissYield: _yield, child: body);
  }
}

class _CardPainter extends ReactivePainter {
  _CardPainter({
    required this.t,
    required this.grouped,
    required this.framed,
    required this.interactive,
    required this.selected,
    required this.hover,
    required this.focusVisible,
    required this.slot,
  });

  final GlazeThemeData t;
  final bool grouped;
  final bool framed;
  final bool interactive;
  final Readable<bool> selected;
  final Readable<double> hover;
  final Readable<bool> focusVisible;
  final _CardSlot? slot;

  static bool _touches(int i, int self, int step) => i == self || i == self + step;

  @override
  void paint(Canvas canvas, Size size) {
    final r = t.shape.container;
    final box = rrectOf(Offset.zero & size, r);
    final c = t.colors;

    // A standalone card carries its own hover tint (the group draws it
    // otherwise).
    if (!grouped && interactive) {
      final h = hover.value;
      if (h > 0) canvas.drawRRect(box, Paint()..color = GlazeColor.fade(c.hover, h));
    }
    final isSelected = selected.value;
    if (isSelected) canvas.drawRRect(box, Paint()..color = c.active);

    final s = slot;
    if (s != null && !s.separated) {
      // Hairlines toward the neighbours below and to the right, dropped next to
      // the lit or selected card so the highlight and the fill read clean.
      final active = s.active.value ?? -1;
      var selectedIndex = -1;
      final keys = s.registry.keys.toList()..sort();
      for (final k in keys) {
        if (s.registry[k]!.value) {
          selectedIndex = k;
          break;
        }
      }
      final self = s.index;
      final cols = s.columns;
      final showBottom =
          self + cols < s.count && !(_touches(active, self, cols) || _touches(selectedIndex, self, cols));
      final showRight =
          self % cols < cols - 1 &&
          self + 1 < s.count &&
          !(_touches(active, self, 1) || _touches(selectedIndex, self, 1));
      final line = Paint()..color = _hairline(t);
      if (showBottom) canvas.drawRect(Rect.fromLTWH(0, size.height - 1, size.width, 1), line);
      if (showRight) {
        canvas.drawRect(Rect.fromLTWH(size.width - 1, 0, 1, showBottom ? size.height - 1 : size.height), line);
      }
    }
    if (framed) paintInnerBorder(canvas, box, _hairline(t));
    // The web's overlay ring is an outer shadow its own clip hides; draw it
    // just inside so keyboard focus stays visible.
    if (focusVisible.value) paintInnerRing(canvas, box, t.brand.focusRing);
  }
}

/// The corner dismiss (`dismiss`): a 28px ghost button with an X.
class _DismissButton extends StatelessWidget {
  const _DismissButton({required this.onPressed});
  final VoidCallback? onPressed;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    return GlazePressable(
      onPressed: onPressed,
      semanticLabel: 'Dismiss',
      excludeChildSemantics: true,
      builder: (context, s) => ReactivePaint(
        painter: _DismissPainter(t, s.hovered, s.focusVisible),
        child: SizedBox.square(
          dimension: 28,
          child: Center(
            child: Reactive(
              builder: (context) => GlazeIcon(
                iconX,
                size: t.size.dismissIcon,
                strokeWidth: 1.5,
                color: s.hovered.value ? t.colors.foreground : t.colors.mutedForeground,
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _DismissPainter extends ReactivePainter {
  _DismissPainter(this.t, this.hovered, this.focusVisible);
  final GlazeThemeData t;
  final Readable<bool> hovered;
  final Readable<bool> focusVisible;

  @override
  void paint(Canvas canvas, Size size) {
    final box = rrectOf(Offset.zero & size, t.shape.button);
    if (hovered.value) canvas.drawRRect(box, Paint()..color = t.colors.hover);
    if (focusVisible.value) paintOuterRing(canvas, box, t.brand.focusRing);
  }
}

// ---------------------------------------------------------------------------
// Parts
// ---------------------------------------------------------------------------

/// Pinned to the header's top-right column, above the card's own target
/// (`CardAction`).
class GlazeCardAction extends StatelessWidget {
  const GlazeCardAction({super.key, required this.child});

  /// Usually an icon button.
  final Widget child;

  @override
  Widget build(BuildContext context) => _Claim(child: child);
}

/// The header grid (`CardHeader`): title and description stack with a 4px gap,
/// a [GlazeCardAction] among the children takes its own top-right column. In an
/// inline card it is the flexible text column.
class GlazeCardHeader extends StatelessWidget {
  const GlazeCardHeader({super.key, required this.children});

  /// [GlazeCardMedia], [GlazeCardEyebrow], [GlazeCardTitle],
  /// [GlazeCardDescription], [GlazeCardAction].
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    final size = GlazeTheme.of(context).size;
    final scope = _CardScope.maybeOf(context);
    final inline = scope?.inline ?? false;
    final action = children.whereType<GlazeCardAction>().firstOrNull;
    final rest = [
      for (final c in children)
        if (c is! GlazeCardAction) c,
    ];
    Widget column = Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      spacing: 4,
      children: rest,
    );
    if (action != null) {
      column = Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Expanded(child: column),
          action,
        ],
      );
    }
    if (!inline) {
      return Padding(padding: EdgeInsets.fromLTRB(size.cardPad, size.cardPad, size.cardPad, 0), child: column);
    }
    final yields = scope?.dismissYield;
    return Expanded(
      child: yields == null
          ? Padding(
              padding: EdgeInsets.symmetric(vertical: size.cardInlinePy),
              child: column,
            )
          : Reactive(
              builder: (context) => Padding(
                padding: EdgeInsetsDirectional.only(
                  top: size.cardInlinePy,
                  bottom: size.cardInlinePy,
                  end: yields.value ? 40 : 0,
                ),
                child: column,
              ),
            ),
    );
  }
}

/// The title (`CardTitle`): the subtitle role, semibold while the card is
/// selected. An invisible semibold copy reserves the width so the 80ms weight
/// change never reflows the row.
class GlazeCardTitle extends StatefulWidget {
  const GlazeCardTitle(this.text, {super.key});

  final String text;

  @override
  State<GlazeCardTitle> createState() => _GlazeCardTitleState();
}

class _GlazeCardTitleState extends State<GlazeCardTitle> with TickerProviderStateMixin, ReactiveState<GlazeCardTitle> {
  // Created on the first dependency pass, at the selected state's own value:
  // a motion's initial value cannot be written after build.
  late final GlazeMotion<double> _weight;
  var _ready = false;
  void Function()? _stop;
  Readable<bool>? _bound;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final selected = _CardScope.maybeOf(context)?.selected ?? glazeNo;
    if (!identical(selected, _bound)) {
      _stop?.call();
      _bound = selected;
      if (!_ready) {
        _ready = true;
        _weight = motionDouble(selected.peek() ? 1 : 0, name: 'card.title.weight');
      }
      _stop = watch(() => selected.value, (on, _, _) {
        _weight.animateTo(on ? 1 : 0, GlazeTransition.fade);
      });
    }
  }

  @override
  void dispose() {
    _stop?.call();
    if (_ready) _weight.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final base = t.text.subtitle.copyWith(color: t.colors.foreground);
    final semi = base.weight(GlazeWeight.semibold);
    Text line(TextStyle s) =>
        Text(widget.text, style: s, maxLines: 1, softWrap: false, overflow: TextOverflow.ellipsis);
    return Stack(
      children: [
        Visibility.maintain(visible: false, child: ExcludeSemantics(child: line(semi))),
        Positioned.fill(child: Reactive(builder: (context) => line(TextStyle.lerp(base, semi, _weight.value.value)!))),
      ],
    );
  }
}

/// The description (`CardDescription`): muted subtitle role, wrapping.
class GlazeCardDescription extends StatelessWidget {
  const GlazeCardDescription(this.text, {super.key});

  final String text;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    return Text(text, style: t.text.subtitle.copyWith(color: t.colors.mutedForeground));
  }
}

/// A small semibold muted label above the title (`CardEyebrow`).
class GlazeCardEyebrow extends StatelessWidget {
  const GlazeCardEyebrow(this.text, {super.key});

  final String text;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    return Text(text, style: t.text.caption.weight(GlazeWeight.semibold).copyWith(color: t.colors.mutedForeground));
  }
}

/// The content column (`CardContent`): stacks its parts on the card's rhythm
/// (12px gap, 16px inline padding). In an inline card it is unstyled, as on
/// the web.
class GlazeCardContent extends StatelessWidget {
  const GlazeCardContent({super.key, required this.children});

  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    final size = GlazeTheme.of(context).size;
    final column = Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      spacing: size.cardGap,
      children: children,
    );
    if (_CardScope.maybeOf(context)?.inline ?? false) return column;
    return Padding(padding: EdgeInsets.fromLTRB(size.cardPad, size.cardGap, size.cardPad, 0), child: column);
  }
}

/// The actions row (`CardFooter`): 4px apart, wrapping. In an inline card it
/// is the trailing slot.
class GlazeCardFooter extends StatelessWidget {
  const GlazeCardFooter({super.key, required this.children});

  /// Usually [GlazeCardButton]s.
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    final size = GlazeTheme.of(context).size;
    final inline = _CardScope.maybeOf(context)?.inline ?? false;
    final row = Wrap(spacing: 4, runSpacing: 4, crossAxisAlignment: WrapCrossAlignment.center, children: children);
    return Padding(
      padding: inline
          ? EdgeInsetsDirectional.only(end: size.cardPad)
          : EdgeInsets.fromLTRB(size.cardPad, size.cardGap, size.cardPad, 0),
      child: _Claim(child: row),
    );
  }
}

/// A leading icon in a 32px tinted tile (`CardMedia(icon:)`); in a stacked
/// card it sits 8px above the title.
class GlazeCardMedia extends StatelessWidget {
  const GlazeCardMedia({super.key, required this.icon});

  final GlazeIconData icon;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final inline = _CardScope.maybeOf(context)?.inline ?? false;
    final tile = DecoratedBox(
      decoration: BoxDecoration(color: t.colors.hover, borderRadius: BorderRadius.circular(t.shape.bg)),
      child: SizedBox.square(
        dimension: 32,
        child: Center(
          child: GlazeIcon(icon, size: t.size.cardMediaIcon, strokeWidth: 1.5, color: t.colors.mutedForeground),
        ),
      ),
    );
    return inline ? tile : Padding(padding: const EdgeInsets.only(bottom: 8), child: tile);
  }
}

/// An icon, title and description row for feature lists inside
/// [GlazeCardContent] (`CardFeature`).
class GlazeCardFeature extends StatelessWidget {
  const GlazeCardFeature({super.key, required this.title, this.description, this.icon});

  final String title;
  final String? description;
  final GlazeIconData? icon;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      spacing: t.size.gap,
      children: [
        if (icon != null)
          Padding(
            padding: const EdgeInsets.only(top: 2),
            child: GlazeIcon(icon!, size: t.size.icon, strokeWidth: 1.5, color: t.colors.mutedForeground),
          ),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            spacing: 2,
            children: [
              Text(title, style: t.text.control.weight(GlazeWeight.semibold).copyWith(color: t.colors.foreground)),
              if (description != null)
                Text(description!, style: t.text.caption.copyWith(color: t.colors.mutedForeground)),
            ],
          ),
        ),
      ],
    );
  }
}

/// A self-contained footer action (`CardButton`; the card does not depend on
/// Button): 28px tall, caption role, 80ms color fades.
///
/// - [label]: the text.
/// - [variant]: primary (the brand fill), secondary (neutral fill), ghost
///   (muted text, hover wash) or link (underline on hover).
/// - [icon] / [iconAtEnd]: a 14px glyph before or after the label; its stroke
///   goes from 1.5 to 2 on hover.
/// - [onPressed]: the action; [disabled] halves the opacity and blocks it.
class GlazeCardButton extends StatefulWidget {
  const GlazeCardButton({
    super.key,
    required this.label,
    this.variant = GlazeCardButtonVariant.ghost,
    this.icon,
    this.iconAtEnd = false,
    this.onPressed,
    this.disabled,
    this.focusNode,
  });

  final String label;
  final GlazeCardButtonVariant variant;
  final GlazeIconData? icon;
  final bool iconAtEnd;
  final VoidCallback? onPressed;
  final Readable<bool>? disabled;
  final FocusNode? focusNode;

  @override
  State<GlazeCardButton> createState() => _GlazeCardButtonState();
}

class _GlazeCardButtonState extends State<GlazeCardButton> {
  @override
  Widget build(BuildContext context) {
    final off = widget.disabled;
    final button = GlazePressable(
      onPressed: widget.onPressed,
      disabled: off,
      focusNode: widget.focusNode,
      semanticLabel: widget.label,
      excludeChildSemantics: true,
      builder: (context, s) => _CardButtonBody(button: widget, state: s),
    );
    if (off == null) return button;
    return Reactive(
      builder: (context) => Opacity(opacity: off.value ? 0.5 : 1, child: button),
    );
  }
}

class _CardButtonBody extends StatefulWidget {
  const _CardButtonBody({required this.button, required this.state});
  final GlazeCardButton button;
  final GlazeInteraction state;
  @override
  State<_CardButtonBody> createState() => _CardButtonBodyState();
}

class _CardButtonBodyState extends State<_CardButtonBody>
    with TickerProviderStateMixin, ReactiveState<_CardButtonBody> {
  late final GlazeMotion<double> _hover = motionDouble(0, name: 'cardButton.hover');
  late final GlazeMotion<double> _press = motionDouble(0, name: 'cardButton.press');
  late final Computed<double> _stroke = computed(() => 1.5 + 0.5 * _hover.value.value, name: 'cardButton.stroke');
  void Function()? _stop;

  @override
  void initState() {
    super.initState();
    final s = widget.state;
    _stop = watch(() => (hover: s.hovered.value && !s.disabled.value, held: s.pressed.value && !s.disabled.value), (
      v,
      _,
      _,
    ) {
      _hover.animateTo(v.hover ? 1 : 0, GlazeTransition.fade);
      _press.animateTo(v.held ? 1 : 0, GlazeTransition.fade);
    });
  }

  @override
  void dispose() {
    _stop?.call();
    _hover.dispose();
    _press.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final b = widget.button;
    final c = t.colors;
    final link = b.variant == GlazeCardButtonVariant.link;

    // rest / hover / active per channel.
    final (Color fg, Color? fgHover, Color bg, Color bgHover, Color bgActive) = switch (b.variant) {
      GlazeCardButtonVariant.primary => (
        t.brand.primaryForeground,
        null,
        t.brand.primary,
        GlazeColor.fade(t.brand.primary, 0.9),
        GlazeColor.fade(t.brand.primary, 0.8),
      ),
      GlazeCardButtonVariant.secondary => (c.foreground, null, c.accent, GlazeColor.fade(c.accent, 0.8), c.accent),
      GlazeCardButtonVariant.ghost => (c.mutedForeground, c.foreground, const Color(0x00000000), c.hover, c.active),
      GlazeCardButtonVariant.link => (
        c.foreground,
        null,
        const Color(0x00000000),
        const Color(0x00000000),
        const Color(0x00000000),
      ),
    };
    Color fgNow() => Color.lerp(fg, fgHover ?? fg, _hover.value.value)!;

    Widget glyph() => Reactive(
      builder: (context) => GlazeIcon(b.icon!, size: t.size.cardButtonIcon, color: fgNow(), strokeWidthOf: _stroke),
    );
    final label = Reactive(
      builder: (context) => Text(
        b.label,
        maxLines: 1,
        softWrap: false,
        style: t.text.caption.copyWith(
          color: fgNow(),
          decoration: link && _hover.value.value > 0.5 ? TextDecoration.underline : TextDecoration.none,
          decorationColor: fgNow(),
        ),
      ),
    );

    Widget content = Row(
      mainAxisSize: MainAxisSize.min,
      spacing: 6,
      children: [if (b.icon != null && !b.iconAtEnd) glyph(), label, if (b.icon != null && b.iconAtEnd) glyph()],
    );
    if (!link) {
      content = SizedBox(
        height: 28,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 10),
          child: Center(widthFactor: 1, child: content),
        ),
      );
    }
    return ReactivePaint(
      painter: _CardButtonPainter(
        radius: t.shape.button,
        focusRing: t.brand.focusRing,
        bg: bg,
        bgHover: bgHover,
        bgActive: bgActive,
        hover: _hover.value,
        press: _press.value,
        focusVisible: widget.state.focusVisible,
      ),
      child: content,
    );
  }
}

class _CardButtonPainter extends ReactivePainter {
  _CardButtonPainter({
    required this.radius,
    required this.focusRing,
    required this.bg,
    required this.bgHover,
    required this.bgActive,
    required this.hover,
    required this.press,
    required this.focusVisible,
  });
  final double radius;
  final Color focusRing;
  final Color bg;
  final Color bgHover;
  final Color bgActive;
  final Readable<double> hover;
  final Readable<double> press;
  final Readable<bool> focusVisible;

  @override
  void paint(Canvas canvas, Size size) {
    final box = rrectOf(Offset.zero & size, radius);
    final fill = lerp3(bg, bgHover, bgActive, hover.value, press.value);
    if (fill.a > 0) canvas.drawRRect(box, Paint()..color = fill);
    if (focusVisible.value) paintOuterRing(canvas, box, focusRing);
  }
}
