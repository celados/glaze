import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../behavior/change.dart';
import '../behavior/radio.dart';
import '../foundation/fluid_hover.dart';
import '../foundation/interaction.dart';
import '../foundation/paint.dart';
import '../motion/motion.dart';
import '../raw/radio.dart';
import '../theme/text.dart';
import '../theme/theme.dart';
import '../tokens/tokens.g.dart';

/// One choice of a [GlazeRadioGroup]: static configuration, like the web's
/// `<Radio value label>` row (`src/components/radio.tsx`).
@immutable
class GlazeRadio<T> {
  const GlazeRadio({required this.value, required this.label, this.description, this.disabled});

  /// What the group's value is while this radio is checked.
  final T value;

  /// The row's text; it names the radio.
  final String label;

  /// A muted second line under the label.
  final String? description;

  /// Skipped by the arrows, cannot be focused or checked (UI SDK `Radio`
  /// `disabled`); drawn at half strength.
  final Readable<bool>? disabled;
}

/// Glaze's radio group: a list of rows of which exactly one is checked
/// (`src/components/radio.tsx`, `src/styles/radio.stylex.ts`; behavior from UI
/// SDK `RadioGroup`, `components/radio.md`).
///
/// Look: each row is a 16px circle and its label. The circle's 1.5px border
/// (`colors.border`, `borderStrong` while the row is lit) clears when checked
/// and the dot (`size.radioDot`, `brand.controlOn`) pops in from 30% on the `fast`
/// spring, shrinking out over 40ms; reduced motion keeps the fade and drops the
/// pop. The label is muted, foreground while the row is lit or checked, and
/// semibold while checked (the semibold width is reserved). The group shares
/// one fluid hover highlight, a selected background that springs to the checked
/// row and one keyboard ring (the web's `attachFluidGroup`).
///
/// Behavior (UI SDK): one Tab stop, on the checked radio or else the first
/// enabled one. Arrow keys of both axes move to the next or previous enabled
/// radio and check it, wrapping; Home / End go to the ends; Space checks the
/// focused radio; a press anywhere on a row checks it. Disabled radios are
/// skipped. Semantics: a radio group named by [semanticLabel] of radios with a
/// checked state.
///
/// The value is controlled by [value] (read, never written; the app writes its
/// source in [onValueChange]) or, omitted, owned by the group, seeded from
/// [defaultValue]. [onValueChange] runs only for user and agent changes,
/// before the write. Vertically the rows fill the width when it is bounded, else the
/// widest row.
class GlazeRadioGroup<T> extends StatelessWidget {
  const GlazeRadioGroup({
    super.key,
    required this.items,
    this.value,
    this.defaultValue,
    this.onValueChange,
    this.disabled,
    this.orientation = Axis.vertical,
    this.loop = true,
    this.semanticLabel,
    this.size,
  });

  /// The choices, in order. Static configuration.
  final List<GlazeRadio<T>> items;

  /// The checked value, controlled (`value` / `onValueChange`); null when nothing
  /// is checked. Omitted, the group owns its state (see [defaultValue]).
  /// Controlled: read, never written (a signal or a computed). The app writes its own
  /// source in the change callback: `value: s, onValueChange: (v, _) => s.value = v`.
  final Readable<T?>? value;

  /// The initial value when [value] is omitted (UI SDK `defaultValue`).
  final T? defaultValue;

  /// The user chose this value (press, arrows, Home / End, Space), asked
  /// before the write: `details.cancel()` keeps the current one,
  /// `details.override(v)` writes another. Not called for a write to [value].
  final GlazeChangeCallback<T?, RadioChangeReason>? onValueChange;

  /// Disables every radio (UI SDK `disabled`).
  final Readable<bool>? disabled;

  /// Which way the rows run. Arrows of both axes move either way.
  final Axis orientation;

  /// Arrow keys wrap from the last radio to the first (UI SDK `loop`).
  final bool loop;

  /// Names the radio group (`aria-label`).
  final String? semanticLabel;

  /// Pins one density step; omitted, the theme's.
  final GlazeSizeName? size;

  @override
  Widget build(BuildContext context) {
    final base = GlazeTheme.of(context);
    final t = size == null ? base : base.copyWith(size: size);
    final body = RawRadioGroup<T>(
      options: [
        for (final r in items) RadioOption<T>(r.value, r.label, description: r.description, disabled: r.disabled),
      ],
      value: value,
      defaultValue: defaultValue,
      onValueChange: onValueChange,
      disabled: disabled,
      loop: loop,
      semanticLabel: semanticLabel,
      builder: (context, scope) => _layout(t, scope),
    );
    return size == null ? body : GlazeTheme(data: t, child: body);
  }

  Widget _layout(GlazeThemeData t, RawRadioGroupScope<T> scope) {
    final rows = <Widget>[
      for (var i = 0; i < items.length; i++) _RadioRow<T>(item: items[i], theme: t, scope: scope, index: i),
    ];
    Widget body;
    if (orientation == Axis.horizontal) {
      body = Row(mainAxisSize: MainAxisSize.min, children: rows);
    } else {
      body = LayoutBuilder(
        builder: (context, c) {
          final column = Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: rows,
          );
          return c.hasBoundedWidth ? column : IntrinsicWidth(child: column);
        },
      );
    }
    return GlazeFluidHover(
      axis: orientation,
      highlight: GlazeFluidLook(color: t.colors.hover, radius: t.shape.bg),
      from: () => scope.controller.selectedIndex.peek(),
      layers: [
        GlazeFluidLayer(
          index: scope.controller.selectedIndex,
          look: GlazeFluidLook(color: t.colors.active, radius: t.shape.bg),
          enter: GlazeMotionTokens.moderate,
          exit: GlazeMotionTokens.moderate,
        ),
        GlazeFluidLayer(
          index: scope.focusVisible,
          look: GlazeFluidLook(color: const Color(0x00000000), border: t.brand.focusRing, radius: t.shape.focusRing),
          enter: GlazeMotionTokens.fast,
          exit: GlazeMotionTokens.fast,
          above: true,
          outset: 2,
        ),
      ],
      child: body,
    );
  }
}

/// One row: the raw radio's pressable around the circle and the label cell.
class _RadioRow<T> extends StatelessWidget {
  const _RadioRow({required this.item, required this.theme, required this.scope, required this.index});

  final GlazeRadio<T> item;
  final GlazeThemeData theme;
  final RawRadioGroupScope<T> scope;
  final int index;

  @override
  Widget build(BuildContext context) {
    final off = scope.disabled(index);
    final checked = scope.checked(index);
    // Only the disabled look moves with the group: the row alone rebuilds.
    return Reactive(
      builder: (context) {
        final disabled = off.value;
        return Opacity(
          opacity: disabled ? 0.5 : 1,
          child: GlazeFluidItem(
            index: index,
            disabled: disabled,
            child: scope.radio(
              index,
              builder: (context, state) =>
                  _RadioBody(item: item, theme: theme, state: state, checked: checked, index: index),
            ),
          ),
        );
      },
    );
  }
}

class _RadioBody extends StatefulWidget {
  const _RadioBody({
    required this.item,
    required this.theme,
    required this.state,
    required this.checked,
    required this.index,
  });
  final GlazeRadio<dynamic> item;
  final GlazeThemeData theme;
  final GlazeInteraction state;
  final Readable<bool> checked;
  final int index;

  @override
  State<_RadioBody> createState() => _RadioBodyState();
}

class _RadioBodyState extends State<_RadioBody> with TickerProviderStateMixin, ReactiveState<_RadioBody> {
  // The dot's presence (0 → 1: scale from 30% and opacity), the circle's
  // border clearing, the strong border and the label's color and weight.
  late final GlazeMotion<double> _dot = motionDouble(widget.checked.peek() ? 1 : 0, name: 'radio.dot');
  late final GlazeMotion<double> _clear = motionDouble(widget.checked.peek() ? 1 : 0, name: 'radio.clear');
  late final GlazeMotion<double> _lit = motionDouble(0, name: 'radio.lit');
  late final GlazeMotion<double> _bold = motionDouble(widget.checked.peek() ? 1 : 0, name: 'radio.bold');
  final _stops = <void Function()>[];
  GlazeFluidHoverState? _fluid;
  bool _reduced = false;

  @override
  void initState() {
    super.initState();
    _stops.add(
      watch(() => widget.checked.value, (on, _, _) {
        // Reduced motion keeps the fade and drops the pop (the painter's scale).
        _dot.animateTo(
          on ? 1 : 0,
          _reduced
              ? GlazeTransition.fade
              : (on
                    ? const GlazeTransition.spring(GlazeMotionTokens.fast)
                    : const GlazeTransition.tween(Duration(milliseconds: 40), Curves.easeIn)),
        );
        _clear.animateTo(on ? 1 : 0, GlazeTransition.fade);
        _bold.animateTo(on ? 1 : 0, GlazeTransition.fade);
      }),
    );
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _reduced = glazeReducedMotion(context);
    final fluid = GlazeFluidScope.maybeOf(context);
    if (_fluid == null) {
      _fluid = fluid;
      // The row the group's pointer lights, or the keyboard row.
      _stops.add(
        watch(
          () {
            final s = widget.state;
            return (fluid?.lit.value == widget.index && !s.disabled.value) || s.focusVisible.value;
          },
          (on, _, _) {
            _lit.animateTo(on ? 1 : 0, GlazeTransition.fade);
          },
        ),
      );
    }
  }

  @override
  void dispose() {
    for (final s in _stops) {
      s();
    }
    _dot.dispose();
    _clear.dispose();
    _lit.dispose();
    _bold.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = widget.theme;
    final item = widget.item;
    final reduced = glazeReducedMotion(context);
    final base = t.text.control;
    final semibold = base.weight(GlazeWeight.semibold);

    final circle = ReactivePaint(
      painter: _CirclePainter(
        border: t.colors.border,
        strong: t.colors.borderStrong,
        dot: t.brand.controlOn,
        dotRadius: t.size.radioDot / 2,
        radius: t.shape.round,
        lit: _lit.value,
        clear: _clear.value,
        dotProgress: _dot.value,
        pop: !reduced,
      ),
      child: SizedBox(width: t.size.checkSquare, height: t.size.checkSquare),
    );

    final label = Reactive(
      builder: (context) {
        final fg = Color.lerp(
          t.colors.mutedForeground,
          t.colors.foreground,
          _lit.value.value > _bold.value.value ? _lit.value.value : _bold.value.value,
        )!;
        final style = TextStyle.lerp(base, semibold, _bold.value.value)!.copyWith(color: fg);
        return Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Two stacked copies: the hidden semibold one reserves the width.
            Stack(
              children: [
                Opacity(opacity: 0, child: Text(item.label, style: semibold)),
                Text(item.label, style: style),
              ],
            ),
            if (item.description != null)
              Text(item.description!, style: t.text.caption.copyWith(color: t.colors.mutedForeground)),
          ],
        );
      },
    );

    return ConstrainedBox(
      constraints: BoxConstraints(minHeight: t.size.control),
      child: Padding(
        padding: EdgeInsets.symmetric(horizontal: t.size.px, vertical: (t.size.control - t.size.checkSquare) / 2),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.center,
          spacing: t.size.gap,
          children: [
            circle,
            Flexible(child: label),
          ],
        ),
      ),
    );
  }
}

/// The circle's border and the dot.
class _CirclePainter extends ReactivePainter {
  _CirclePainter({
    required this.border,
    required this.strong,
    required this.dot,
    required this.dotRadius,
    required this.radius,
    required this.lit,
    required this.clear,
    required this.dotProgress,
    required this.pop,
  });

  final Color border;
  final Color strong;
  final Color dot;
  final double dotRadius;
  final double radius;
  final Readable<double> lit;
  final Readable<double> clear;
  final Readable<double> dotProgress;
  final bool pop;

  @override
  void paint(Canvas canvas, Size size) {
    final c = clear.value;
    if (c < 1) {
      final edge = Color.lerp(border, strong, lit.value)!;
      final box = rrectOf(Offset.zero & size, radius);
      paintInnerBorder(canvas, box, edge.withValues(alpha: edge.a * (1 - c)), width: 1.5);
    }
    final p = dotProgress.value;
    if (p <= 0) return;
    final scale = pop ? 0.3 + 0.7 * p : 1.0;
    canvas.drawCircle(size.center(Offset.zero), dotRadius * scale, Paint()..color = dot.withValues(alpha: dot.a * p));
  }
}
