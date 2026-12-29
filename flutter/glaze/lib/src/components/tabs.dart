import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../behavior/change.dart';
import '../behavior/tabs.dart';
import '../foundation/fluid_hover.dart';
import '../foundation/interaction.dart';
import '../foundation/paint.dart';
import '../icons/icon.dart';
import '../motion/motion.dart';
import '../raw/tabs.dart';
import '../theme/text.dart';
import '../theme/theme.dart';
import '../tokens/tokens.g.dart';

/// `subtle` (FF Tabs): standalone pills with a tinted selection. `underline`
/// (a Glaze extension): text tabs over a hairline with a sliding underline.
enum GlazeTabsVariant { subtle, underline }

/// Whether the arrows select the tab they move to (UI SDK `activation`).
typedef GlazeTabsActivation = TabsActivation;

/// One tab of a [GlazeTabs]: static configuration, like the web's
/// `<TabsTab value label icon disabled>` (`src/components/tabs.tsx`).
@immutable
class GlazeTab<T> {
  const GlazeTab({required this.value, required this.label, this.icon, this.disabled});

  /// What the tabs' value is while this tab is selected.
  final T value;

  /// The tab's text; it names the tab and the panel.
  final String label;

  /// A leading glyph, before the label.
  final GlazeIconData? icon;

  /// Skipped by the arrows, cannot be focused or selected; half strength.
  final Readable<bool>? disabled;
}

/// Glaze's tabs: a tablist with one tab selected, an indicator that travels
/// to the selection, and the selected tab's panel below (or beside, vertical).
///
/// Look: `src/stylex/tabs.ts` and `src/styles/tabs.stylex.ts`.
/// [GlazeTabsVariant.subtle]: control-height pills, the selection tinted
/// `colors.active` on the `moderate` spring, a hover pill (the same tint at
/// 40%) that slides between tabs on the `fast` spring (never on the selected
/// one). [GlazeTabsVariant.underline]: control height + 8, a 1px hairline under
/// the tabs (down the start edge, vertical) and a 2px `brand.controlOn` bar under
/// the selected tab's content; the hover pill is `colors.hover`. While the
/// pointer rests on another tab the indicator dims to 80%. Labels are muted;
/// foreground on hover, keyboard focus and selection; semibold when selected
/// (the width is reserved, so nothing jumps). Keyboard focus draws a 1px
/// `brand.focusRing` band 1px outside the tab. Under reduced motion the
/// indicator lands at once and fades stay.
///
/// Behavior: UI SDK `Tabs` (`@ui-sdk/solid` `components/tabs.md`), through
/// [RawTabs] and its `TabsController`: one tab stop (the selected tab, else
/// the first enabled one); the arrows of the [orientation] move focus,
/// wrapping when [loop]; Home / End go to the ends; disabled tabs are skipped.
/// With [GlazeTabsActivation.automatic] moving focus selects; with `manual`,
/// Enter / Space or a click selects. [activation] defaults per variant as the
/// web's does: `manual` for subtle, `automatic` for underline. Only the
/// selected panel is built.
///
/// The selected value is controlled by [value] (read, never written; the app
/// writes its source in [onValueChange]) or, omitted, owned by the tabs,
/// seeded from [defaultValue].
/// [onValueChange] runs before a user or agent change is written and may
/// cancel or override it (`details.reason` is a [TabsChangeReason]); a write
/// to [value] is never reported. In a horizontal bar the width must be
/// bounded.
class GlazeTabs<T> extends StatelessWidget {
  const GlazeTabs({
    super.key,
    required this.items,
    this.panel,
    this.value,
    this.defaultValue,
    this.onValueChange,
    this.variant = GlazeTabsVariant.subtle,
    this.activation,
    this.orientation = Axis.horizontal,
    this.loop = true,
    this.size,
    this.semanticLabel,
    this.expand = false,
  });

  /// The tabs, in order.
  final List<GlazeTab<T>> items;

  /// Builds the selected tab's panel; only that one is built. Omitted, the
  /// widget is the tab list alone (a view switch whose content the app lays out
  /// itself, driven by [value]); no panel node reaches the semantics.
  final Widget Function(BuildContext context, T value)? panel;

  /// The selected value, controlled; null when none. Omitted, the tabs own it (see [defaultValue]).
  /// Controlled: read, never written (a signal or a computed). The app writes its own
  /// source in the change callback: `value: s, onValueChange: (v, _) => s.value = v`.
  final Readable<T?>? value;

  /// The initial value when [value] is omitted.
  final T? defaultValue;

  /// A user or agent is selecting a tab: called before the write, may cancel
  /// or override. Not called for writes to [value].
  final GlazeChangeCallback<T?, TabsChangeReason>? onValueChange;

  final GlazeTabsVariant variant;

  /// Omitted: `manual` for subtle, `automatic` for underline.
  final GlazeTabsActivation? activation;

  /// Horizontal: a row over the panel. Vertical: a column beside it.
  final Axis orientation;

  /// Arrows wrap from the last tab to the first.
  final bool loop;

  /// Pins one density step; omitted, the theme's.
  final GlazeSizeName? size;

  /// Names the tablist (`aria-label`).
  final String? semanticLabel;

  /// Fill a bounded parent: the panel takes the space the tab bar leaves (the
  /// height below a horizontal bar, the width and height beside a vertical
  /// one), so a scrolling panel scrolls under a pinned bar. Off, the tabs
  /// size to their content (they need no bounded parent).
  final bool expand;

  @override
  Widget build(BuildContext context) {
    final resolved =
        activation ??
        (variant == GlazeTabsVariant.underline ? GlazeTabsActivation.automatic : GlazeTabsActivation.manual);
    return RawTabs<T>(
      items: [for (final t in items) TabsItem<T>(t.value, t.label, disabled: t.disabled)],
      value: value,
      defaultValue: defaultValue,
      onValueChange: onValueChange,
      activation: resolved,
      loop: loop,
      orientation: orientation,
      semanticLabel: semanticLabel,
      tabBuilder: (context, tab) => _TabBody(
        tab: items[tab.index],
        theme: GlazeTheme.of(context),
        variant: variant,
        vertical: orientation == Axis.vertical,
        state: tab.interaction,
        selected: tab.state.selected,
        index: tab.index,
      ),
      builder: (context, parts) => _TabsLook<T>(
        parts: parts,
        count: items.length,
        panel: panel,
        variant: variant,
        orientation: orientation,
        size: size,
        expand: expand,
      ),
    );
  }
}

/// The look over a [RawTabs]: the indicator that travels to the selected
/// tab, the hover pill, the hairline and the panel's layout.
class _TabsLook<T> extends StatefulWidget {
  const _TabsLook({
    required this.parts,
    required this.count,
    required this.panel,
    required this.variant,
    required this.orientation,
    required this.size,
    required this.expand,
  });

  final RawTabsParts<T> parts;
  final int count;
  final Widget Function(BuildContext context, T value)? panel;
  final GlazeTabsVariant variant;
  final Axis orientation;
  final GlazeSizeName? size;
  final bool expand;

  @override
  State<_TabsLook<T>> createState() => _TabsLookState<T>();
}

class _TabsLookState<T> extends State<_TabsLook<T>> with TickerProviderStateMixin, ReactiveState<_TabsLook<T>> {
  final _rowKey = GlobalKey(debugLabel: 'tabs.row');
  Computed<int?> get _selected => widget.parts.controller.selected;

  // The indicator: the selected tab's rect in the row, on the `moderate`
  // spring; `_has` is false until the first measure (which jumps).
  late final GlazeMotion<Rect> _rect = motionRect(Rect.zero, name: 'tabs.rect');
  late final GlazeMotion<double> _dim = motionDouble(0, name: 'tabs.dim');
  final Signal<bool> _show = signal(false, name: 'tabs.show');
  final Signal<int?> _hover = signal(null, name: 'tabs.hover');
  bool _has = false;
  bool _syncQueued = false;
  final _stops = <void Function()>[];

  @override
  void initState() {
    super.initState();
    _stops.add(
      watch(() => _selected.value, (_, _, _) {
        _sync();
      }),
    );
    // The indicator dims while the pointer rests on another tab.
    _stops.add(
      watch(() => _hover.value != null, (v, _, _) {
        _dim.animateTo(v ? 1 : 0, GlazeTransition.fade, reduced: glazeReducedMotion(context));
      }),
    );
  }

  @override
  void dispose() {
    for (final s in _stops) {
      s();
    }
    _rect.dispose();
    _dim.dispose();
    super.dispose();
  }

  Rect? _measure() {
    final i = _selected.peek();
    if (i == null || i >= widget.count) return null;
    final item = widget.parts.tabKey(i).currentContext?.findRenderObject();
    final row = _rowKey.currentContext?.findRenderObject();
    if (item is! RenderBox || row is! RenderBox || !item.attached || !row.attached) return null;
    if (!item.hasSize || !row.hasSize) return null;
    return item.localToGlobal(Offset.zero, ancestor: row) & item.size;
  }

  void _sync() {
    if (!mounted) return;
    if (_selected.peek() == null) {
      _has = false;
      _show.value = false;
      return;
    }
    final r = _measure();
    if (r == null) {
      _queueSync();
      return;
    }
    _show.value = true;
    if (!_has) {
      _has = true;
      _rect.jumpTo(r);
    } else if (r != _rect.target) {
      _rect.animateTo(
        r,
        const GlazeTransition.spring(GlazeMotionTokens.moderate),
        reduced: glazeReducedMotion(context),
      );
    }
  }

  void _queueSync() {
    if (_syncQueued) return;
    _syncQueued = true;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _syncQueued = false;
      if (mounted) _sync();
    });
  }

  @override
  Widget build(BuildContext context) {
    final base = GlazeTheme.of(context);
    final t = widget.size == null ? base : base.copyWith(size: widget.size);
    final vertical = widget.orientation == Axis.vertical;
    final underline = widget.variant == GlazeTabsVariant.underline;
    final dir = Directionality.of(context);
    final parts = widget.parts;
    // Layout may have changed (size theme, labels): measure after it.
    _queueSync();

    final tabs = <Widget>[for (var i = 0; i < widget.count; i++) parts.tab(i)];
    Widget list = vertical
        ? IntrinsicWidth(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: tabs,
            ),
          )
        : Row(mainAxisSize: MainAxisSize.min, children: tabs);
    // The tabs are the tablist's only children (a scroller adds its own node).
    list = parts.list(list);
    list = ReactivePaint(
      key: _rowKey,
      painter: _IndicatorPainter(
        underline: underline,
        vertical: vertical,
        rtl: dir == TextDirection.rtl,
        fill: t.colors.active,
        bar: t.brand.controlOn,
        radius: t.shape.bg,
        inset: t.size.px,
        rect: _rect.value,
        show: _show,
        dim: _dim.value,
      ),
      child: list,
    );
    list = GlazeFluidHover(
      axis: widget.orientation,
      nearest: true,
      onActiveChange: (i) => _hover.value = i,
      highlight: GlazeFluidLook(
        color: underline ? t.colors.hover : t.colors.active.withValues(alpha: t.colors.active.a * 0.4),
        radius: t.shape.bg,
      ),
      child: list,
    );
    list = parts.roving(list);
    if (!vertical) {
      // The ring sits 2px outside a tab: the scroller's clip leaves it room.
      list = ClipRect(
        clipper: const _RingClipper(),
        child: SingleChildScrollView(scrollDirection: Axis.horizontal, clipBehavior: Clip.none, child: list),
      );
    }
    if (underline) {
      list = ReactivePaint(
        painter: _HairlinePainter(color: t.colors.border, vertical: vertical, rtl: dir == TextDirection.rtl),
        child: list,
      );
    }

    final build = widget.panel;
    if (build == null) return widget.size == null ? list : GlazeTheme(data: t, child: list);
    final panel = parts.panel(build);

    final expand = widget.expand;
    final body = vertical
        ? Row(
            crossAxisAlignment: expand ? CrossAxisAlignment.stretch : CrossAxisAlignment.start,
            spacing: 16,
            children: [
              expand ? Align(alignment: AlignmentDirectional.topStart, child: list) : list,
              expand ? Expanded(child: panel) : Flexible(child: panel),
            ],
          )
        : Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            mainAxisSize: expand ? MainAxisSize.max : MainAxisSize.min,
            children: [
              list,
              if (expand) Expanded(child: panel) else panel,
            ],
          );
    // A pinned size also resizes the tabs below.
    return widget.size == null ? body : GlazeTheme(data: t, child: body);
  }
}

class _RingClipper extends CustomClipper<Rect> {
  const _RingClipper();
  @override
  Rect getClip(Size size) => (Offset.zero & size).inflate(4);
  @override
  bool shouldReclip(_RingClipper old) => false;
}

/// The selected tab's indicator, under the tabs and over the hover pill.
class _IndicatorPainter extends ReactivePainter {
  _IndicatorPainter({
    required this.underline,
    required this.vertical,
    required this.rtl,
    required this.fill,
    required this.bar,
    required this.radius,
    required this.inset,
    required this.rect,
    required this.show,
    required this.dim,
  });

  final bool underline;
  final bool vertical;
  final bool rtl;
  final Color fill;
  final Color bar;
  final double radius;
  final double inset;
  final Readable<Rect> rect;
  final Readable<bool> show;
  final Readable<double> dim;

  @override
  void paint(Canvas canvas, Size size) {
    if (!show.value) return;
    final r = rect.value;
    final base = underline ? bar : fill;
    final paint = Paint()..color = base.withValues(alpha: base.a * (1 - 0.2 * dim.value));
    if (!underline) {
      canvas.drawRRect(rrectOf(r, radius), paint);
    } else if (vertical) {
      canvas.drawRect(
        rtl ? Rect.fromLTWH(r.right - 2, r.top, 2, r.height) : Rect.fromLTWH(r.left, r.top, 2, r.height),
        paint,
      );
    } else {
      canvas.drawRect(Rect.fromLTRB(r.left + inset, r.bottom - 2, r.right - inset, r.bottom), paint);
    }
  }
}

/// The underline variant's 1px hairline under the tabs (down the start edge).
class _HairlinePainter extends ReactivePainter {
  _HairlinePainter({required this.color, required this.vertical, required this.rtl});
  final Color color;
  final bool vertical;
  final bool rtl;

  @override
  void paint(Canvas canvas, Size size) {
    final r = vertical
        ? (rtl ? Rect.fromLTWH(size.width - 1, 0, 1, size.height) : Rect.fromLTWH(0, 0, 1, size.height))
        : Rect.fromLTWH(0, size.height - 1, size.width, 1);
    canvas.drawRect(r, Paint()..color = color);
  }
}

class _TabBody extends StatefulWidget {
  const _TabBody({
    required this.tab,
    required this.theme,
    required this.variant,
    required this.vertical,
    required this.state,
    required this.selected,
    required this.index,
  });
  final GlazeTab<dynamic> tab;
  final GlazeThemeData theme;
  final GlazeTabsVariant variant;
  final bool vertical;
  final GlazeInteraction state;
  final Readable<bool> selected;
  final int index;

  @override
  State<_TabBody> createState() => _TabBodyState();
}

class _TabBodyState extends State<_TabBody> with TickerProviderStateMixin, ReactiveState<_TabBody> {
  // 0 → 1: foreground over muted (selected, keyboard focus, hover) and the
  // semibold weight, both on the 80ms color fade.
  late final GlazeMotion<double> _lit = motionDouble(widget.selected.peek() ? 1 : 0, name: 'tab.lit');
  late final GlazeMotion<double> _bold = motionDouble(widget.selected.peek() ? 1 : 0, name: 'tab.bold');
  late final Computed<double> _stroke = computed(() => 1.5 + 0.5 * _bold.value.value, name: 'tab.stroke');
  void Function()? _stop;

  @override
  void initState() {
    super.initState();
    _stop = watch(
      () {
        final s = widget.state;
        final on = widget.selected.value;
        return (on: on, lit: on || s.focusVisible.value || (s.hovered.value && !s.disabled.value));
      },
      (v, _, _) {
        _lit.animateTo(v.lit ? 1 : 0, GlazeTransition.fade);
        _bold.animateTo(v.on ? 1 : 0, GlazeTransition.fade);
      },
    );
  }

  @override
  void dispose() {
    _stop?.call();
    _lit.dispose();
    _bold.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = widget.theme;
    final tab = widget.tab;
    final underline = widget.variant == GlazeTabsVariant.underline;
    final base = t.text.control;
    final semibold = base.weight(GlazeWeight.semibold);
    Color fg() => Color.lerp(t.colors.mutedForeground, t.colors.foreground, _lit.value.value)!;

    final label = Reactive(
      builder: (context) {
        final style = TextStyle.lerp(base, semibold, _bold.value.value)!.copyWith(color: fg());
        // Two stacked copies: the hidden semibold one reserves the selected width.
        return Stack(
          alignment: AlignmentDirectional.centerStart,
          children: [
            Opacity(opacity: 0, child: Text(tab.label, style: semibold, maxLines: 1, softWrap: false)),
            Text(tab.label, style: style, maxLines: 1, softWrap: false),
          ],
        );
      },
    );
    Widget content = Row(
      mainAxisSize: MainAxisSize.min,
      spacing: t.size.gap,
      children: [
        if (tab.icon != null)
          Reactive(
            builder: (context) => GlazeIcon(tab.icon!, size: t.size.icon, color: fg(), strokeWidthOf: _stroke),
          ),
        label,
      ],
    );
    content = Padding(
      padding: EdgeInsets.symmetric(horizontal: t.size.px),
      child: Align(
        alignment: AlignmentDirectional.centerStart,
        widthFactor: widget.vertical ? null : 1,
        heightFactor: 1,
        child: content,
      ),
    );
    // The hover pill sits on the control height: underline tabs are 4px taller
    // above and below it (horizontal).
    final pad = underline && !widget.vertical ? 4.0 : 0.0;
    final cell = content;
    content = Padding(
      padding: EdgeInsets.symmetric(vertical: pad),
      child: Reactive(
        builder: (context) => GlazeFluidItem(
          index: widget.index,
          disabled: widget.state.disabled.value || widget.selected.value,
          child: SizedBox(height: t.size.control, child: cell),
        ),
      ),
    );
    content = ReactivePaint(
      foregroundPainter: _FocusBandPainter(
        radius: t.shape.bg,
        color: t.brand.focusRing,
        focusVisible: widget.state.focusVisible,
      ),
      child: content,
    );
    // A disabled tab is half strength.
    final inner = content;
    return Reactive(
      builder: (context) => Opacity(opacity: widget.state.disabled.value ? 0.5 : 1, child: inner),
    );
  }
}

/// The tab's `:focus-visible` outline: 1px, offset 1px.
class _FocusBandPainter extends ReactivePainter {
  _FocusBandPainter({required this.radius, required this.color, required this.focusVisible});
  final double radius;
  final Color color;
  final Readable<bool> focusVisible;

  @override
  void paint(Canvas canvas, Size size) {
    if (!focusVisible.value) return;
    final box = rrectOf((Offset.zero & size).inflate(1), radius + 1);
    paintOuterRing(canvas, box, color);
  }
}
