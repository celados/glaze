import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/semantics.dart';
import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../behavior/change.dart';
import '../behavior/collapsible.dart';
import '../foundation/interaction.dart';
import '../foundation/readable.dart';
import '../icons/icon.dart';
import '../motion/motion.dart';
import '../motion/spring.dart';
import '../theme/text.dart';
import '../theme/theme.dart';
import '../raw/collapsible.dart';
import '../tokens/tokens.g.dart';

/// Where a step is (`StepStatus`).
enum GlazeThinkingStatus {
  /// Done: the label at rest.
  complete,

  /// In progress: the label shimmers and ends in an ellipsis.
  active,

  /// Not started: nothing is drawn yet; the step opens its space when it
  /// leaves this status.
  pending,
}

/// A nested disclosure inside a step, for what the step looked at
/// (`ThinkingStepDetails`): a one-line [summary] that opens its [lines].
final class GlazeThinkingDetails {
  const GlazeThinkingDetails({required this.summary, this.lines = const [], this.defaultOpen = false});

  /// The disclosure row's label.
  final String summary;

  /// The text under it, one line (paragraph) each; they wrap.
  final List<String> lines;

  /// Whether it starts open.
  final bool defaultOpen;
}

/// One step of the chain of thought (`ThinkingStep`).
///
/// A step is immutable data with one live part: [status] is a [Readable] the
/// step's own leaves read, so flipping one step from active to complete
/// repaints that step's label and nothing else (the list, the other steps and
/// this step's layout do not rebuild). Text that changes (a description that
/// streams) is a new `GlazeThinkingStep` with the same [id] in the list: only
/// that step rebuilds, and it keeps its state.
final class GlazeThinkingStep {
  GlazeThinkingStep({
    required this.id,
    required this.label,
    this.description,
    this.details,
    this.icon,
    Readable<GlazeThinkingStatus>? status,
    this.content,
  }) : status = status ?? _complete;

  static final Readable<GlazeThinkingStatus> _complete = Readable.constant(GlazeThinkingStatus.complete);

  /// The step's identity in the list: its widget, motion state and open
  /// details follow it across list replacements.
  final Object id;

  /// The label, semibold. An active step ends it with an ellipsis.
  final String label;

  /// Muted text under the label.
  final String? description;

  /// A nested disclosure under the description.
  final GlazeThinkingDetails? details;

  /// The glyph in the step's column; a small dot when null.
  final GlazeIconData? icon;

  /// Live: complete, active or pending. Default constant complete.
  final Readable<GlazeThinkingStatus> status;

  /// Free-form content under the text (sources, an image): the web's children.
  /// Built with the step, once; wrap what changes in a `Reactive`.
  final WidgetBuilder? content;
}

/// Fluid Functionalism's ThinkingSteps (`src/components/thinking-steps.tsx`):
/// a chain-of-thought display. A header row ([label], a chevron) opens and
/// closes a connected list of [steps]; every step opens its own space on the
/// `slow` spring and fades its content in after it; the active step's label
/// shimmers.
///
/// - [steps]: the list, live. Replace the list to add, remove or reorder
///   steps (keep a step's `id`); statuses are each step's own readable.
///   Steps already in the list when the widget is built appear settled;
///   later ones animate in.
/// - [open]: the open state, controlled: read, never written; the keeper is
///   here (starting at [defaultOpen]) when null. Set your source to `false`
///   when the agent is done to collapse the steps into the header line, and
///   write it in [onOpenChange] for the user's toggles. The panel keeps the steps mounted while closed.
/// - [onOpenChange]: asked for a press, Enter or Space on the header (or an
///   agent) changing the state, with the reason ([CollapsibleOpenReason]);
///   it may cancel or override. The app's own writes to its source never call it.
/// - [label]: the header's text, live (`Thinking` by default; an app swaps in
///   `Thought for 12 s` when it collapses). It turns semibold while open.
/// - [semanticLabel]: names the list for assistive tech.
///
/// Keys: Enter and Space on the focused header toggle it. The shimmer is a
/// shared-clock repaint of the active label only; it runs while visible and
/// draws a still frame under reduced motion.
///
/// Differences: no source badges or images (pass them as a step's `content`);
/// a step's content growing after it opened does not re-spring its height.
class GlazeThinkingSteps extends StatefulWidget {
  const GlazeThinkingSteps({
    super.key,
    required this.steps,
    this.open,
    this.defaultOpen = true,
    this.onOpenChange,
    this.label,
    this.semanticLabel,
  });

  final Readable<List<GlazeThinkingStep>> steps;
  final Readable<bool>? open;
  final bool defaultOpen;
  final GlazeChangeCallback<bool, CollapsibleOpenReason>? onOpenChange;
  final Readable<String>? label;
  final String? semanticLabel;

  @override
  State<GlazeThinkingSteps> createState() => _GlazeThinkingStepsState();
}

final Readable<String> _thinking = Readable.constant('Thinking');

class _GlazeThinkingStepsState extends State<GlazeThinkingSteps> {
  // The ids present at the first build appear settled.
  late final Set<Object> _initial = {for (final s in widget.steps.peek()) s.id};
  final _cache = <Object, (GlazeThinkingStep, Widget)>{};

  @override
  void didUpdateWidget(GlazeThinkingSteps old) {
    super.didUpdateWidget(old);
    assert(identical(old.steps, widget.steps), 'GlazeThinkingSteps.steps keeps its identity.');
  }

  Widget _stepWidget(GlazeThinkingStep s) {
    final hit = _cache[s.id];
    if (hit != null && identical(hit.$1, s)) return hit.$2;
    final w = _StepView(key: ValueKey(s.id), step: s, steps: widget.steps, settled: _initial.contains(s.id));
    _cache[s.id] = (s, w);
    return w;
  }

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    // The list leaf: re-runs when the list is replaced. Steps whose data is
    // the same instance reuse their widget, so Flutter skips them.
    final list = Reactive(
      builder: (context) {
        final steps = widget.steps.value;
        _cache.removeWhere((id, _) => !steps.any((s) => s.id == id));
        return Semantics(
          container: true,
          role: SemanticsRole.list,
          label: widget.semanticLabel,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            mainAxisSize: MainAxisSize.min,
            children: [for (final s in steps) _stepWidget(s)],
          ),
        );
      },
    );
    return RawCollapsible(
      open: widget.open,
      defaultOpen: widget.defaultOpen,
      onOpenChange: widget.onOpenChange,
      semanticLabel: widget.semanticLabel,
      builder: (context, scope) => _Collapsible(
        open: scope.open,
        header: _DisclosureRow(scope: scope, label: widget.label ?? _thinking, theme: t, compact: false),
        panel: Padding(
          padding: EdgeInsets.fromLTRB(t.size.px, 4, t.size.px, 12),
          child: DefaultTextStyle(
            style: t.text.control.copyWith(color: t.colors.mutedForeground),
            child: list,
          ),
        ),
      ),
    );
  }
}

// ---------------------------------------------------------------------------
// Disclosure: the header row and the panel whose height follows the open state.

/// UI SDK's Collapsible, on the widgets layer: [header] over a [panel] that
/// stays mounted while closed. The panel's height is a factor of its measured
/// height on the `moderate` spring both ways; under reduced motion it lands at
/// once. Closed and settled, the panel is out of layout, paint, focus,
/// semantics and the ticker tree.
class _Collapsible extends StatefulWidget {
  const _Collapsible({required this.open, required this.header, required this.panel});
  final Readable<bool> open;
  final Widget header;
  final Widget panel;

  @override
  State<_Collapsible> createState() => _CollapsibleState();
}

class _CollapsibleState extends State<_Collapsible> with TickerProviderStateMixin, ReactiveState<_Collapsible> {
  late final GlazeMotion<double> _h = motionDouble(widget.open.peek() ? 1 : 0, name: 'thinkingSteps.panel');
  void Function()? _stop;

  @override
  void initState() {
    super.initState();
    _stop = watch(() => widget.open.value, (open, _, _) {
      if (!mounted) return;
      _h.animateTo(
        open ? 1 : 0,
        const GlazeTransition.spring(GlazeMotionTokens.moderate),
        reduced: glazeReducedMotion(context),
      );
    });
  }

  @override
  void dispose() {
    _stop?.call();
    _h.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final panel = widget.panel;
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Align(alignment: AlignmentDirectional.centerStart, widthFactor: 1, child: widget.header),
        Reactive(
          builder: (context) {
            final f = math.max(0.0, _h.value.value);
            return Visibility(
              visible: f > 0 || widget.open.value,
              maintainState: true,
              child: ClipRect(
                child: Align(alignment: AlignmentDirectional.topStart, heightFactor: f, child: panel),
              ),
            );
          },
        ),
      ],
    );
  }
}

/// The row that opens and closes a [_Collapsible]: label, chevron, the hover
/// fill and the focus ring. A press asks the raw collapsible's funnel.
class _DisclosureRow extends StatelessWidget {
  const _DisclosureRow({required this.scope, required this.label, required this.theme, required this.compact});
  final RawCollapsibleScope scope;
  final Readable<String> label;
  final GlazeThemeData theme;

  /// A nested disclosure's row: `py-1 px-3 gap-1.5`.
  final bool compact;

  @override
  Widget build(BuildContext context) => GlazePressable(
    onActivate: scope.toggle,
    expanded: scope.open,
    builder: (context, state) => _RowBody(open: scope.open, label: label, theme: theme, compact: compact, state: state),
  );
}

class _RowBody extends StatefulWidget {
  const _RowBody({
    required this.open,
    required this.label,
    required this.theme,
    required this.compact,
    required this.state,
  });
  final Readable<bool> open;
  final Readable<String> label;
  final GlazeThemeData theme;
  final bool compact;
  final GlazeInteraction state;

  @override
  State<_RowBody> createState() => _RowBodyState();
}

class _RowBodyState extends State<_RowBody> with TickerProviderStateMixin, ReactiveState<_RowBody> {
  // Lit (hover or open) and the semibold weight fade over 80ms; the chevron
  // turns on the `fast` spring; the hover fill fades in and out fast.
  late final GlazeMotion<double> _lit = motionDouble(widget.open.peek() ? 1 : 0, name: 'thinkingRow.lit');
  late final GlazeMotion<double> _bold = motionDouble(widget.open.peek() ? 1 : 0, name: 'thinkingRow.bold');
  late final GlazeMotion<double> _turn = motionDouble(widget.open.peek() ? 1 : 0, name: 'thinkingRow.turn');
  late final GlazeMotion<double> _fill = motionDouble(0, name: 'thinkingRow.fill');
  late final Computed<Color> _fg = computed(
    () => Color.lerp(widget.theme.colors.mutedForeground, widget.theme.colors.foreground, _lit.value.value)!,
    name: 'thinkingRow.fg',
  );
  late final Computed<double> _stroke = computed(() => 1.5 + 0.5 * _lit.value.value, name: 'thinkingRow.stroke');
  final _stops = <void Function()>[];

  @override
  void initState() {
    super.initState();
    _stops.add(
      watch(() => (open: widget.open.value, hover: widget.state.hovered.value), (v, _, _) {
        if (!mounted) return;
        _lit.animateTo(v.open || v.hover ? 1 : 0, GlazeTransition.fade);
        _bold.animateTo(v.open ? 1 : 0, GlazeTransition.fade);
        _turn.animateTo(
          v.open ? 1 : 0,
          const GlazeTransition.spring(GlazeMotionTokens.fast),
          reduced: glazeReducedMotion(context),
        );
        _fill.animateTo(
          v.hover ? 1 : 0,
          v.hover ? GlazeTransition.fade : const GlazeTransition.exit(GlazeMotionTokens.fast),
        );
      }),
    );
  }

  @override
  void dispose() {
    for (final s in _stops) {
      s();
    }
    _lit.dispose();
    _bold.dispose();
    _turn.dispose();
    _fill.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = widget.theme;
    final base = t.text.control;
    final semibold = base.weight(GlazeWeight.semibold);
    // The visible text takes the weight while open; an invisible semibold copy
    // reserves the width, so opening never moves the chevron.
    final text = Reactive(
      builder: (context) {
        final label = widget.label.value;
        final style = TextStyle.lerp(base, semibold, _bold.value.value)!.copyWith(color: _fg.value);
        return Semantics(
          label: label,
          excludeSemantics: true,
          child: Stack(
            alignment: AlignmentDirectional.centerStart,
            children: [
              Opacity(opacity: 0, child: Text(label, style: semibold, maxLines: 1, softWrap: false)),
              Text(label, style: style, maxLines: 1, softWrap: false),
            ],
          ),
        );
      },
    );
    final chevron = Reactive(
      builder: (context) => Transform.rotate(
        angle: _turn.value.value * math.pi / 2,
        child: GlazeIcon(iconChevronRight, size: t.size.icon, colorOf: _fg, strokeWidthOf: _stroke),
      ),
    );
    final row = Row(
      mainAxisSize: MainAxisSize.min,
      spacing: widget.compact ? 6 : 10,
      children: [
        Flexible(child: text),
        // The chevron sits 10px after the header label (8px cell gap plus 2),
        // 6px minus 2 in a nested row.
        chevron,
      ],
    );
    Widget content = Padding(
      padding: EdgeInsets.symmetric(
        horizontal: widget.compact ? 12 : t.size.px,
        vertical: widget.compact ? 4 : t.size.accordionPy,
      ),
      child: row,
    );
    content = ReactivePaint(
      painter: _FillPainter(t.colors.hover, t.shape.bg, _fill.value),
      foregroundPainter: _RingPainter(t.brand.focusRing, t.shape.bg, widget.state.focusVisible),
      child: content,
    );
    return content;
  }
}

class _FillPainter extends ReactivePainter {
  _FillPainter(this.color, this.radius, this.amount);
  final Color color;
  final double radius;
  final Readable<double> amount;

  @override
  void paint(Canvas canvas, Size size) {
    final a = amount.value;
    if (a <= 0) return;
    canvas.drawRRect(
      RRect.fromRectAndRadius(Offset.zero & size, Radius.circular(math.min(radius, size.shortestSide / 2))),
      Paint()..color = color.withValues(alpha: color.a * a),
    );
  }
}

class _RingPainter extends ReactivePainter {
  _RingPainter(this.color, this.radius, this.visible);
  final Color color;
  final double radius;
  final Readable<bool> visible;

  @override
  void paint(Canvas canvas, Size size) {
    if (!visible.value) return;
    final box = RRect.fromRectAndRadius(Offset.zero & size, Radius.circular(math.min(radius, size.shortestSide / 2)));
    canvas.drawDRRect(box.inflate(1), box, Paint()..color = color);
  }
}

// ---------------------------------------------------------------------------
// A step.

class _StepView extends StatefulWidget {
  const _StepView({super.key, required this.step, required this.steps, required this.settled});
  final GlazeThinkingStep step;
  final Readable<List<GlazeThinkingStep>> steps;
  final bool settled;

  @override
  State<_StepView> createState() => _StepViewState();
}

class _StepViewState extends State<_StepView> with TickerProviderStateMixin, ReactiveState<_StepView> {
  static const _spring = GlazeTransition.spring(GlazeMotionTokens.slow);
  // The content fades in over 0.24s, easeOut, after 0.08s.
  static const _fade = GlazeTransition.tween(Duration(milliseconds: 320), Interval(0.25, 1, curve: glazeEaseOut));

  // The step's status readable, followed through a swap: a step replaced in
  // the list (same id, new data) may bring another readable.
  late final WidgetInput<Readable<GlazeThinkingStatus>> _statusIn = input(
    widget.step.status,
    name: 'thinkingStep.status',
  );
  late final bool _startsVisible = _statusIn.peekNow != GlazeThinkingStatus.pending;
  // Opening: 0 → 1 of the measured height, and the content's opacity.
  late final GlazeMotion<double> _h = motionDouble(widget.settled && _startsVisible ? 1 : 0, name: 'thinkingStep.h');
  late final GlazeMotion<double> _alpha = motionDouble(
    widget.settled && _startsVisible ? 1 : 0,
    name: 'thinkingStep.alpha',
  );
  late final Computed<bool> _visible = computed(
    () => _statusIn.now != GlazeThinkingStatus.pending,
    name: 'thinkingStep.visible',
  );
  // The connector runs to the next step; the last shown step draws none.
  late final Computed<bool> _isLast = computed(() {
    final list = widget.steps.value;
    for (var i = list.length - 1; i >= 0; i--) {
      if (list[i].status.value != GlazeThinkingStatus.pending) return list[i].id == widget.step.id;
    }
    return false;
  }, name: 'thinkingStep.isLast');

  @override
  void initState() {
    super.initState();
    watch(() => _visible.value, (visible, _, _) {
      if (!mounted) return;
      final reduced = glazeReducedMotion(context);
      _h.animateTo(visible ? 1 : 0, _spring, reduced: reduced);
      _alpha.animateTo(visible ? 1 : 0, visible ? _fade : GlazeTransition.instant, reduced: reduced);
    });
  }

  @override
  void didUpdateWidget(_StepView old) {
    super.didUpdateWidget(old);
    _statusIn.sync(widget.step.status);
  }

  @override
  void dispose() {
    _h.dispose();
    _alpha.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final step = widget.step;
    final muted = t.colors.mutedForeground;
    final label = t.text.control.weight(GlazeWeight.semibold);

    final icon = SizedBox(
      width: 14,
      child: Column(
        children: [
          Padding(
            padding: const EdgeInsets.only(top: 2),
            child: step.icon == null
                ? SizedBox.square(
                    dimension: 14,
                    child: CustomPaint(painter: _DotPainter(muted.withValues(alpha: muted.a * 0.6))),
                  )
                : GlazeIcon(step.icon!, size: t.size.icon - 2, color: muted, strokeWidth: 1.5),
          ),
          Expanded(
            child: Reactive(
              builder: (context) => _isLast.value
                  ? const SizedBox.shrink()
                  : Padding(
                      padding: const EdgeInsets.only(top: 4),
                      child: SizedBox(
                        width: 1,
                        child: ColoredBox(color: t.colors.border.withValues(alpha: t.colors.border.a * 0.6)),
                      ),
                    ),
            ),
          ),
        ],
      ),
    );

    final text = Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      spacing: 4,
      children: [
        Reactive(
          builder: (context) => _statusIn.now == GlazeThinkingStatus.active
              ? _ShimmerLabel('${step.label}…', label, t)
              : Text(step.label, style: label.copyWith(color: t.colors.foreground)),
        ),
        if (step.description != null) Text(step.description!),
        if (step.details != null) _Details(step.details!, t),
        if (step.content != null) Builder(builder: step.content!),
      ],
    );

    final body = Padding(
      padding: const EdgeInsets.symmetric(vertical: 6, horizontal: 8),
      child: IntrinsicHeight(
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          spacing: 10,
          children: [
            icon,
            Expanded(child: text),
          ],
        ),
      ),
    );

    return Reactive(
      builder: (context) {
        final h = math.max(0.0, _h.value.value);
        final shown = h > 0 || _visible.value;
        final status = _statusIn.now;
        return Visibility(
          visible: shown,
          maintainState: true,
          child: Semantics(
            container: true,
            role: SemanticsRole.listItem,
            value: switch (status) {
              GlazeThinkingStatus.active => 'In progress',
              GlazeThinkingStatus.complete => 'Complete',
              GlazeThinkingStatus.pending => 'Pending',
            },
            liveRegion: status == GlazeThinkingStatus.active,
            child: ClipRect(
              child: Align(
                alignment: AlignmentDirectional.topStart,
                heightFactor: h,
                child: Opacity(opacity: _alpha.value.value.clamp(0.0, 1.0), child: body),
              ),
            ),
          ),
        );
      },
    );
  }
}

class _DotPainter extends CustomPainter {
  _DotPainter(this.color);
  final Color color;
  @override
  void paint(Canvas canvas, Size size) => canvas.drawCircle(size.center(Offset.zero), 3, Paint()..color = color);
  @override
  bool shouldRepaint(_DotPainter old) => old.color != color;
}

/// A nested disclosure inside a step.
class _Details extends StatefulWidget {
  const _Details(this.details, this.theme);
  final GlazeThinkingDetails details;
  final GlazeThemeData theme;

  @override
  State<_Details> createState() => _DetailsState();
}

class _DetailsState extends State<_Details> {
  late final Readable<String> _summary = Readable.constant(widget.details.summary);

  @override
  Widget build(BuildContext context) {
    final t = widget.theme;
    final d = widget.details;
    // `mt-1 -ml-3`: the row's 12px inset hangs outside the text column.
    return Padding(
      padding: const EdgeInsets.only(top: 4),
      child: Transform.translate(
        offset: const Offset(-12, 0),
        child: RawCollapsible(
          defaultOpen: d.defaultOpen,
          semanticLabel: d.summary,
          builder: (context, scope) => _Collapsible(
            open: scope.open,
            header: _DisclosureRow(scope: scope, label: _summary, theme: t, compact: true),
            panel: Padding(
              padding: EdgeInsets.fromLTRB(12, 4, 12, 12),
              child: Padding(
                padding: const EdgeInsets.only(top: 2),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  spacing: 2,
                  children: [
                    for (final line in d.lines)
                      Text(line, style: t.text.caption.copyWith(color: t.colors.mutedForeground)),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

// ---------------------------------------------------------------------------
// The shimmering label.

/// The active step's label: transparent text that gives the layout and the
/// semantics, with the same text painted over it through a gradient that
/// sweeps the 1.5s loop (`shimmer-text`). Repaints only; reads rill's shared
/// `Pulse.phase`, so it ticks while visible and not under reduced motion,
/// where it draws the resting (ink) frame.
class _ShimmerLabel extends StatelessWidget {
  const _ShimmerLabel(this.text, this.style, this.theme);
  final String text;
  final TextStyle style;
  final GlazeThemeData theme;

  static final Readable<double> _phase = Pulse.phase(const Duration(milliseconds: 1500));

  @override
  Widget build(BuildContext context) {
    final dark = theme.mode == GlazeMode.dark;
    final ink = dark ? const Color(0xFF525252) : const Color(0xFFA3A3A3);
    final bright = dark ? const Color(0xFFA3A3A3) : const Color(0xFF525252);
    final still = glazeReducedMotion(context);
    return Stack(
      children: [
        Text(text, style: style.copyWith(color: const Color(0x00000000))),
        Positioned.fill(
          child: ReactivePaint(
            painter: _ShimmerPainter(
              text: text,
              style: style.copyWith(color: ink),
              textScaler: MediaQuery.textScalerOf(context),
              direction: Directionality.of(context),
              ink: ink,
              bright: bright,
              phase: _phase,
              still: still,
            ),
          ),
        ),
      ],
    );
  }
}

class _ShimmerPainter extends ReactivePainter {
  _ShimmerPainter({
    required this.text,
    required this.style,
    required this.textScaler,
    required this.direction,
    required this.ink,
    required this.bright,
    required this.phase,
    required this.still,
  });
  final String text;
  final TextStyle style;
  final TextScaler textScaler;
  final TextDirection direction;
  final Color ink;
  final Color bright;
  final Readable<double> phase;
  final bool still;

  TextPainter? _tp;
  double _width = -1;

  @override
  void paint(Canvas canvas, Size size) {
    var tp = _tp;
    if (tp == null || _width != size.width) {
      tp = _tp = TextPainter(
        text: TextSpan(text: text, style: style),
        textDirection: direction,
        textScaler: textScaler,
      )..layout(maxWidth: size.width);
      _width = size.width;
    }
    // A 300%-wide gradient, its position sweeping 0% → 100% (ease-in-out): the
    // layer's left edge travels from 0 to -2 widths.
    final p = still ? 0.0 : Curves.easeInOut.transform(phase.value);
    final w = size.width;
    final left = -2 * w * p;
    final rect = Offset.zero & size;
    canvas.saveLayer(rect, Paint());
    tp.paint(canvas, Offset.zero);
    canvas.drawRect(
      rect,
      Paint()
        ..blendMode = BlendMode.srcIn
        ..shader = ui.Gradient.linear(
          Offset(left, 0),
          Offset(left + 3 * w, 0),
          [ink, ink, bright, ink, ink],
          const [0, 0.35, 0.5, 0.65, 1],
        ),
    );
    canvas.restore();
  }
}
