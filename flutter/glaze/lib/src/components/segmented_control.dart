import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../behavior/change.dart';
import '../behavior/segmented_control.dart';
import '../foundation/interaction.dart';
import '../foundation/paint.dart';
import '../foundation/surface.dart';
import '../icons/icon.dart';
import '../motion/motion.dart';
import '../raw/segmented_control.dart';
import '../theme/text.dart';
import '../theme/theme.dart';
import '../tokens/tokens.g.dart';

/// One option of a [GlazeSegmentedControl]: static configuration, like the web's
/// `<SegmentedControlItem value label icon disabled>`
/// (`src/components/segmented-control.tsx`).
@immutable
class GlazeSegment<T> {
  const GlazeSegment({required this.value, required this.label, this.icon, this.disabled = false});

  /// What the control's value is while this segment is checked.
  final T value;

  /// The segment's text; it names the radio.
  final String label;

  /// A leading glyph, before the label.
  final GlazeIconData? icon;

  /// Skipped by the arrows, cannot be focused or checked (UI SDK item
  /// `disabled`); drawn at half strength.
  final bool disabled;
}

/// Glaze's segmented control: a row of options where exactly one is on, a
/// muted track with a raised pill that slides to the checked one.
///
/// Look: `src/stylex/segmented-control.ts` and
/// `src/styles/segmented-control.stylex.ts`. The track is `colors.muted` with
/// `size.segmentPad` padding and radius `shape.bg + segmentPad`; the pill is
/// `layer.indicator` with `shadows.indicator` (a soft shadow in light, an
/// inner hairline and shadow in dark; pill fill is three levels above the
/// surface the control sits on, [GlazeElevation]), and travels on the
/// `moderate` spring (it lands at once under reduced motion). Labels are muted;
/// foreground on hover, keyboard focus and while checked; semibold while
/// checked, with the semibold width reserved so the pill never jumps. A glyph
/// strokes at 1.5, 2 while checked. Keyboard focus draws a 1px
/// `brand.focusRing` band 1px outside the item.
///
/// Behavior: UI SDK `SegmentedControl` (`@ui-sdk/solid`
/// `components/segmented-control.md`), through [RawSegmentedControl] and its
/// `SegmentedControlController`: a radio group with one tab stop (the checked
/// item, else the first enabled one). Arrow keys on both axes move to the
/// next or previous enabled item and check it, wrapping unless [loop] is
/// false; Home / End go to the first / last enabled item and check it; Space
/// checks the focused item; a click checks. Disabled items are skipped.
///
/// The selected value is controlled by [value] (read, never written; the app
/// writes its source in [onValueChange]) or, omitted, owned by the control,
/// seeded from [defaultValue]. An
/// external write to the app's source moves the pill and restyles the labels without rebuilding
/// the control. [onValueChange] runs before a user or agent change is written
/// and may cancel or override it (`details.reason` is a
/// [SegmentedControlChangeReason]); a write to [value] is never reported.
class GlazeSegmentedControl<T> extends StatelessWidget {
  const GlazeSegmentedControl({
    super.key,
    required this.segments,
    this.value,
    this.defaultValue,
    this.onValueChange,
    this.disabled,
    this.loop = true,
    this.orientation = Axis.horizontal,
    this.size,
    this.semanticLabel,
  });

  /// The options, in order. Static configuration.
  final List<GlazeSegment<T>> segments;

  /// The checked value, controlled (`value` / `onValueChange`); null when nothing
  /// is checked. Omitted, the control owns its state (see [defaultValue]).
  /// Controlled: read, never written (a signal or a computed). The app writes its own
  /// source in the change callback: `value: s, onValueChange: (v, _) => s.value = v`.
  final Readable<T?>? value;

  /// The initial value when [value] is omitted (UI SDK `defaultValue`). Without
  /// it nothing starts checked and Tab enters on the first enabled item.
  final T? defaultValue;

  /// A user or agent is changing the value (click, arrows, Home / End,
  /// Space): called before the write, may cancel or override. Not called for
  /// writes to [value].
  final GlazeChangeCallback<T?, SegmentedControlChangeReason>? onValueChange;

  /// Disables every item (UI SDK `disabled`): no focus, no change; the track
  /// drops to half strength as the web's `root` does.
  final Readable<bool>? disabled;

  /// Arrow keys wrap from the last item to the first (UI SDK `loop`).
  final bool loop;

  /// Which way the items run (UI SDK `orientation`); arrows of both axes move
  /// either way.
  final Axis orientation;

  /// Pins one density step (`size` of the web component); omitted, the theme's.
  final GlazeSizeName? size;

  /// Names the radio group (`aria-label`).
  final String? semanticLabel;

  @override
  Widget build(BuildContext context) => RawSegmentedControl<T>(
    items: [for (final s in segments) SegmentedItem<T>(s.value, s.label, disabled: s.disabled)],
    value: value,
    defaultValue: defaultValue,
    onValueChange: onValueChange,
    disabled: disabled,
    loop: loop,
    semanticLabel: semanticLabel,
    itemBuilder: (context, item) => _SegmentBody(
      segment: segments[item.index],
      theme: GlazeTheme.of(context),
      state: item.interaction,
      checked: item.checked,
    ),
    builder: (context, parts) =>
        _SegmentedLook<T>(parts: parts, count: segments.length, orientation: orientation, size: size),
  );
}

/// The look over a [RawSegmentedControl]: the track and the pill that slides
/// to the checked item.
class _SegmentedLook<T> extends StatefulWidget {
  const _SegmentedLook({required this.parts, required this.count, required this.orientation, required this.size});

  final RawSegmentedControlParts<T> parts;
  final int count;
  final Axis orientation;
  final GlazeSizeName? size;

  @override
  State<_SegmentedLook<T>> createState() => _SegmentedLookState<T>();
}

class _SegmentedLookState<T> extends State<_SegmentedLook<T>>
    with TickerProviderStateMixin, ReactiveState<_SegmentedLook<T>> {
  final _trackKey = GlobalKey(debugLabel: 'segmented.track');
  SegmentedControlController<T> get _c => widget.parts.controller;

  // The pill: its rect in the track's coordinates, travelling on the
  // `moderate` spring. `_has` is false while nothing was measured (first
  // placement jumps instead of sliding in).
  late final GlazeMotion<Rect> _rect = motionRect(Rect.zero, name: 'segmented.rect');
  final Signal<bool> _show = signal(false, name: 'segmented.show');
  bool _has = false;
  bool _syncQueued = false;
  void Function()? _stop;

  @override
  void initState() {
    super.initState();
    // The first apply runs after the frame, once the segments are laid out:
    // it places the pill.
    _stop = watch(() => _c.selected.value, (_, _, _) {
      _sync();
    });
  }

  @override
  void dispose() {
    _stop?.call();
    _rect.dispose();
    super.dispose();
  }

  /// The checked item's rect in the track, or null while not laid out.
  Rect? _measure() {
    final i = _c.selected.peek();
    if (i == null || i >= widget.count) return null;
    final item = widget.parts.itemKey(i).currentContext?.findRenderObject();
    final track = _trackKey.currentContext?.findRenderObject();
    if (item is! RenderBox || track is! RenderBox || !item.attached || !track.attached) return null;
    if (!item.hasSize || !track.hasSize) return null;
    return item.localToGlobal(Offset.zero, ancestor: track) & item.size;
  }

  void _sync() {
    if (!mounted) return;
    if (_c.selected.peek() == null) {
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
    final parts = widget.parts;
    // Layout may have changed (size theme, labels): measure after it.
    _queueSync();

    final items = <Widget>[for (var i = 0; i < widget.count; i++) parts.item(i)];
    Widget body = vertical
        ? IntrinsicWidth(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              spacing: 2,
              children: items,
            ),
          )
        : Row(mainAxisSize: MainAxisSize.min, spacing: 2, children: items);
    body = Padding(padding: EdgeInsets.all(t.size.segmentPad), child: body);

    final level = (GlazeElevation.of(context) + 3).clamp(1, 8);
    body = ReactivePaint(
      key: _trackKey,
      painter: _TrackPainter(
        track: t.colors.muted,
        border: t.colors.border,
        pill: t.surface(level),
        shadow: t.shadowLadder.indicator,
        radius: t.shape.bg,
        pad: t.size.segmentPad,
        rect: _rect.value,
        show: _show,
      ),
      child: body,
    );
    body = parts.roving(body);
    body = parts.group(body);
    final inner = body;
    body = Reactive(
      builder: (context) => Opacity(opacity: _c.disabled.value ? 0.5 : 1, child: inner),
    );
    // A pinned size also resizes the items below.
    return widget.size == null ? body : GlazeTheme(data: t, child: body);
  }
}

/// The track and the sliding pill, painted under the items.
class _TrackPainter extends ReactivePainter {
  _TrackPainter({
    required this.track,
    required this.border,
    required this.pill,
    required this.shadow,
    required this.radius,
    required this.pad,
    required this.rect,
    required this.show,
  });

  final Color track;
  final Color border;
  final Color pill;
  final List<GlazeBoxShadow> shadow;
  final double radius;
  final double pad;
  final Readable<Rect> rect;
  final Readable<bool> show;

  @override
  void paint(Canvas canvas, Size size) {
    final bounds = rrectOf(Offset.zero & size, radius + pad);
    canvas.drawRRect(bounds, Paint()..color = track);
    paintInnerBorder(canvas, bounds, border);
    if (!show.value) return;
    final box = rrectOf(rect.value, radius);
    canvas.drawRRect(box, Paint()..color = pill);
    paintBoxShadows(canvas, box, shadow);
  }
}

class _SegmentBody extends StatefulWidget {
  const _SegmentBody({required this.segment, required this.theme, required this.state, required this.checked});
  final GlazeSegment<dynamic> segment;
  final GlazeThemeData theme;
  final GlazeInteraction state;
  final Readable<bool> checked;

  @override
  State<_SegmentBody> createState() => _SegmentBodyState();
}

class _SegmentBodyState extends State<_SegmentBody> with TickerProviderStateMixin, ReactiveState<_SegmentBody> {
  // 0 → 1: foreground over muted (checked, keyboard focus, hover), and the
  // semibold weight; both on the 80ms color fade.
  late final GlazeMotion<double> _lit = motionDouble(widget.checked.peek() ? 1 : 0, name: 'segment.lit');
  late final GlazeMotion<double> _bold = motionDouble(widget.checked.peek() ? 1 : 0, name: 'segment.bold');
  late final Computed<double> _stroke = computed(() => 1.5 + 0.5 * _bold.value.value, name: 'segment.stroke');
  void Function()? _stop;

  @override
  void initState() {
    super.initState();
    _stop = watch(
      () {
        final s = widget.state;
        final off = s.disabled.value;
        final on = widget.checked.value;
        return (on: on, lit: on || s.focusVisible.value || (s.hovered.value && !off));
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
    final seg = widget.segment;
    final base = t.text.control;
    final semibold = base.weight(GlazeWeight.semibold);
    Color fg() => Color.lerp(t.colors.mutedForeground, t.colors.foreground, _lit.value.value)!;

    final label = Reactive(
      builder: (context) {
        final style = TextStyle.lerp(base, semibold, _bold.value.value)!.copyWith(color: fg());
        // Two stacked copies: the hidden semibold one reserves the checked width.
        return Stack(
          alignment: AlignmentDirectional.centerStart,
          children: [
            Opacity(opacity: 0, child: Text(seg.label, style: semibold, maxLines: 1, softWrap: false)),
            Text(seg.label, style: style, maxLines: 1, softWrap: false),
          ],
        );
      },
    );

    Widget content = Row(
      mainAxisSize: MainAxisSize.min,
      mainAxisAlignment: MainAxisAlignment.center,
      spacing: t.size.gap,
      children: [
        if (seg.icon != null)
          Reactive(
            builder: (context) => GlazeIcon(seg.icon!, size: t.size.icon, color: fg(), strokeWidthOf: _stroke),
          ),
        label,
      ],
    );
    content = ConstrainedBox(
      constraints: BoxConstraints(minHeight: t.size.segmentItem),
      child: Padding(
        padding: EdgeInsets.symmetric(horizontal: t.size.px),
        child: Center(widthFactor: 1, heightFactor: 1, child: content),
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
    // A disabled item is half strength (`item` `[data-disabled]`); a disabled
    // control is dimmed by the track instead.
    return seg.disabled ? Opacity(opacity: 0.5, child: content) : content;
  }
}

/// The item's `:focus-visible` outline: 1px, offset 1px.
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
