import 'dart:math' as math;

import 'package:flutter/rendering.dart';
import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../behavior/change.dart';
import '../behavior/collapsible.dart';
import '../foundation/interaction.dart';
import '../foundation/readable.dart';
import '../foundation/paint.dart';
import '../icons/icon.dart';
import '../motion/motion.dart';
import '../motion/spring.dart';
import '../raw/collapsible.dart';
import '../theme/text.dart';
import '../theme/theme.dart';
import '../tokens/tokens.g.dart';

/// The collapse curve of the web disclosure (`patterns/shared/presets.ts`
/// `easeOut`, cubic-bezier .16 1 .3 1).
const _ease = Cubic(0.16, 1, 0.3, 1);
const _enter = Duration(milliseconds: 220);
const _exit = Duration(milliseconds: 140);

/// A collapsible section: a header button and a panel under it (the web's
/// `AgentDisclosure` panel with the trigger that todo lists and citations put
/// above it). The first consumer folds an agent's tool calls and reasoning.
///
/// The header is a button with an expanded state: Enter (down) and Space (up)
/// toggle it, as does a press. It shows an optional [icon], the [title], an
/// optional [summary] pill (a count, a duration) and a chevron that turns over
/// as the panel opens. [open] is controlled when given: the
/// disclosure only reads it and the app writes its own source in
/// [onOpenChange] (`open: s, onOpenChange: (v, _) => s.value = v`); omitted,
/// the disclosure keeps its own, seeded from [defaultOpen]. [onOpenChange] is
/// asked for the user's (or an agent's) toggle, with the reason
/// ([CollapsibleOpenReason]); it may cancel or override. The app's own writes
/// to its source never call it (a [RawCollapsible]).
///
/// The panel is [GlazeAgentDisclosurePanel]: the content stays mounted while
/// closed (as on the web), built once.
class GlazeAgentDisclosure extends StatelessWidget {
  const GlazeAgentDisclosure({
    super.key,
    required this.title,
    required this.content,
    this.icon,
    this.summary,
    this.open,
    this.defaultOpen = false,
    this.onOpenChange,
    this.semanticLabel,
    this.flush = false,
  });

  final String title;

  /// A leading glyph, drawn at 16 in the muted tone.
  final GlazeIconData? icon;

  /// A muted pill after the title (a count, a duration).
  final String? summary;

  /// The panel's content. Built once, with the disclosure.
  final WidgetBuilder content;

  /// The open state, controlled: read, never written.
  final Readable<bool>? open;

  /// The initial state when [open] is omitted.
  final bool defaultOpen;

  /// Asked for the header's toggle (reason `triggerPress`); a controlled app
  /// writes its source here.
  final GlazeChangeCallback<bool, CollapsibleOpenReason>? onOpenChange;

  /// Names the header button; defaults to the title (and summary).
  final String? semanticLabel;

  /// Drops the header's 4px side padding so the title sits on the column's
  /// text edge (beside rows that align there); the focus ring still wraps it.
  final bool flush;

  @override
  Widget build(BuildContext context) => RawCollapsible(
    open: open,
    defaultOpen: defaultOpen,
    onOpenChange: onOpenChange,
    semanticLabel: semanticLabel ?? title,
    builder: (context, scope) => _DisclosureView(disclosure: this, scope: scope),
  );
}

class _DisclosureView extends StatefulWidget {
  const _DisclosureView({required this.disclosure, required this.scope});
  final GlazeAgentDisclosure disclosure;
  final RawCollapsibleScope scope;

  @override
  State<_DisclosureView> createState() => _DisclosureViewState();
}

class _DisclosureViewState extends State<_DisclosureView>
    with TickerProviderStateMixin, ReactiveState<_DisclosureView> {
  GlazeAgentDisclosure get _d => widget.disclosure;
  Readable<bool> get _open => widget.scope.open;
  late final GlazeMotion<double> _turn = motionDouble(_open.peek() ? 1 : 0, name: 'agentDisclosure.turn');
  bool _reduced = false;

  @override
  void initState() {
    super.initState();
    watch(() => _open.value, (open, _, _) {
      if (!mounted) return;
      _turn.animateTo(
        open ? 1 : 0,
        GlazeTransition.tween(GlazeMotionTokens.slow.settle, glazeTailwindEase),
        reduced: _reduced,
      );
    });
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _reduced = glazeReducedMotion(context);
  }

  @override
  void dispose() {
    _turn.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final summary = _d.summary;
    final name = _d.semanticLabel ?? (summary == null ? _d.title : '${_d.title}, $summary');
    final header = GlazePressable(
      expanded: _open,
      semanticLabel: name,
      excludeChildSemantics: true,
      onActivate: widget.scope.toggle,
      builder: (context, state) {
        Color tone() => state.hovered.value ? t.colors.foreground : t.colors.mutedForeground;
        return ReactivePaint(
          foregroundPainter: _HeaderRing(state.focusVisible, t.brand.focusRing, t.shape.button),
          child: ConstrainedBox(
            constraints: const BoxConstraints(minHeight: 32),
            child: Padding(
              padding: EdgeInsets.symmetric(horizontal: _d.flush ? 0 : 4),
              child: Reactive(
                builder: (context) {
                  final color = tone();
                  return Row(
                    mainAxisSize: MainAxisSize.min,
                    spacing: 8,
                    children: [
                      if (_d.icon != null) GlazeIcon(_d.icon!, size: 16, color: color),
                      Flexible(
                        child: Text(
                          _d.title,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: t.text.body.copyWith(color: color),
                        ),
                      ),
                      if (summary != null)
                        DecoratedBox(
                          decoration: BoxDecoration(color: t.colors.muted, borderRadius: BorderRadius.circular(9999)),
                          child: Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                            child: Text(
                              summary,
                              style: t.text.micro
                                  .weight(GlazeWeight.semibold)
                                  .copyWith(color: color, fontFeatures: const [FontFeature.tabularFigures()]),
                            ),
                          ),
                        ),
                      Opacity(
                        opacity: 0.45,
                        child: Reactive(
                          builder: (context) => Transform.rotate(
                            angle: _turn.value.value * math.pi,
                            child: GlazeIcon(iconChevronDown, size: 14, color: color),
                          ),
                        ),
                      ),
                    ],
                  );
                },
              ),
            ),
          ),
        );
      },
    );
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        Align(alignment: AlignmentDirectional.centerStart, child: header),
        Semantics(
          container: true,
          role: SemanticsRole.region,
          label: _d.title,
          child: GlazeAgentDisclosurePanel(
            open: _open,
            child: Builder(builder: _d.content),
          ),
        ),
      ],
    );
  }
}

class _HeaderRing extends ReactivePainter {
  _HeaderRing(this.focusVisible, this.color, this.radius);
  final Readable<bool> focusVisible;
  final Color color;
  final double radius;

  @override
  void paint(Canvas canvas, Size size) {
    if (!focusVisible.value) return;
    paintOuterRing(canvas, rrectOf(Offset.zero & size, radius), color, width: 2);
  }
}

/// The panel of a disclosure (`patterns/agents/agent-disclosure.tsx` with
/// `disclosure.motion.ts`): its height follows the child's measured height,
/// 0.22s open and 0.14s closed on the web's ease-out, while the content fades
/// and (travelling) slips 4px down and is wiped from the bottom. Reduced
/// motion lands the height at once and keeps the fade.
///
/// Closed, the child stays mounted but is inert: out of focus, pointer and
/// semantics (the web's `inert` and `aria-hidden`).
class GlazeAgentDisclosurePanel extends StatefulWidget {
  const GlazeAgentDisclosurePanel({super.key, required this.open, required this.child});

  final Readable<bool> open;
  final Widget child;

  @override
  State<GlazeAgentDisclosurePanel> createState() => _GlazeAgentDisclosurePanelState();
}

class _GlazeAgentDisclosurePanelState extends State<GlazeAgentDisclosurePanel>
    with TickerProviderStateMixin, ReactiveState<GlazeAgentDisclosurePanel> {
  late final WidgetInput<Readable<bool>> _openIn = input(widget.open, name: 'agentDisclosure.open');
  late final GlazeMotion<double> _height = motionDouble(_openIn.peekNow ? 1 : 0, name: 'agentDisclosure.height');
  late final GlazeMotion<double> _fade = motionDouble(_openIn.peekNow ? 1 : 0, name: 'agentDisclosure.fade');
  bool _reduced = false;

  @override
  void initState() {
    super.initState();
    watch(() => _openIn.now, (open, _, _) {
      if (!mounted) return;
      final to = open ? 1.0 : 0.0;
      final transition = GlazeTransition.tween(open ? _enter : _exit, _ease);
      _fade.animateTo(to, transition);
      _height.animateTo(to, transition, reduced: _reduced);
    });
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _reduced = glazeReducedMotion(context);
  }

  @override
  void didUpdateWidget(GlazeAgentDisclosurePanel old) {
    super.didUpdateWidget(old);
    _openIn.sync(widget.open);
  }

  @override
  void dispose() {
    _height.dispose();
    _fade.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final child = Reactive(
      builder: (context) {
        final closed = !_openIn.now;
        return ExcludeFocus(
          excluding: closed,
          child: ExcludeSemantics(
            excluding: closed,
            child: IgnorePointer(ignoring: closed, child: widget.child),
          ),
        );
      },
    );
    return _DisclosureBox(height: _height.value, fade: _fade.value, travel: !_reduced, child: child);
  }
}

class _DisclosureBox extends SingleChildRenderObjectWidget {
  const _DisclosureBox({required this.height, required this.fade, required this.travel, required super.child});
  final Readable<double> height;
  final Readable<double> fade;
  final bool travel;

  @override
  RenderObject createRenderObject(BuildContext context) => _RenderDisclosureBox(height, fade, travel);

  @override
  void updateRenderObject(BuildContext context, _RenderDisclosureBox r) {
    r
      ..height = height
      ..fade = fade
      ..travel = travel;
  }
}

class _RenderDisclosureBox extends RenderBox with RenderObjectWithChildMixin<RenderBox> {
  _RenderDisclosureBox(this._height, this._fade, this._travel);

  Readable<double> _height;
  Readable<double> _fade;
  bool _travel;
  void Function()? _stopHeight;
  void Function()? _stopFade;
  final _opacity = LayerHandle<OpacityLayer>();

  set height(Readable<double> v) {
    if (identical(v, _height)) return;
    _height = v;
    if (attached) _watchHeight();
    markNeedsLayout();
  }

  set fade(Readable<double> v) {
    if (identical(v, _fade)) return;
    _fade = v;
    if (attached) _watchFade();
    markNeedsPaint();
  }

  set travel(bool v) {
    if (v == _travel) return;
    _travel = v;
    markNeedsPaint();
  }

  void _watchHeight() {
    _stopHeight?.call();
    _stopHeight = effect(() => _height.value, (_, _, _) {
      markNeedsLayout();
    });
  }

  void _watchFade() {
    _stopFade?.call();
    _stopFade = effect(() => _fade.value, (_, _, _) {
      markNeedsPaint();
    });
  }

  @override
  void attach(PipelineOwner owner) {
    super.attach(owner);
    _watchHeight();
    _watchFade();
  }

  @override
  void detach() {
    _stopHeight?.call();
    _stopFade?.call();
    _stopHeight = _stopFade = null;
    super.detach();
  }

  @override
  void dispose() {
    _opacity.layer = null;
    super.dispose();
  }

  @override
  bool get alwaysNeedsCompositing => true;

  double get _h => _height.peek().clamp(0.0, 1.0);

  @override
  double computeMinIntrinsicWidth(double height) => child?.getMinIntrinsicWidth(double.infinity) ?? 0;
  @override
  double computeMaxIntrinsicWidth(double height) => child?.getMaxIntrinsicWidth(double.infinity) ?? 0;
  @override
  double computeMinIntrinsicHeight(double width) => (child?.getMinIntrinsicHeight(width) ?? 0) * _h;
  @override
  double computeMaxIntrinsicHeight(double width) => (child?.getMaxIntrinsicHeight(width) ?? 0) * _h;

  BoxConstraints _childConstraints(BoxConstraints c) =>
      BoxConstraints(minWidth: c.minWidth, maxWidth: c.maxWidth, maxHeight: double.infinity);

  @override
  Size computeDryLayout(BoxConstraints constraints) {
    final c = child;
    if (c == null) return constraints.smallest;
    final s = c.getDryLayout(_childConstraints(constraints));
    return constraints.constrain(Size(s.width, s.height * _h));
  }

  @override
  void performLayout() {
    final c = child;
    if (c == null) {
      size = constraints.smallest;
      return;
    }
    // The child lays out at its natural height; only the box is scaled.
    c.layout(_childConstraints(constraints), parentUsesSize: true);
    size = constraints.constrain(Size(c.size.width, c.size.height * _h));
  }

  @override
  bool hitTestChildren(BoxHitTestResult result, {required Offset position}) {
    final c = child;
    if (c == null || size.height <= 0) return false;
    final dy = _travel ? -4 * (1 - _fade.peek().clamp(0.0, 1.0)) : 0.0;
    return result.addWithPaintOffset(
      offset: Offset(0, dy),
      position: position,
      hitTest: (result, transformed) => c.hitTest(result, position: transformed),
    );
  }

  @override
  void paint(PaintingContext context, Offset offset) {
    final c = child;
    if (c == null || size.height <= 0) {
      layer = null;
      _opacity.layer = null;
      return;
    }
    final p = _fade.peek().clamp(0.0, 1.0);
    final clip = Rect.fromLTWH(0, 0, size.width, size.height * (_travel ? p : 1));
    final dy = _travel ? -4 * (1 - p) : 0.0;
    layer = context.pushClipRect(true, offset, clip, (context, offset) {
      void paintChild(PaintingContext context, Offset offset) => context.paintChild(c, offset + Offset(0, dy));
      if (p >= 1) {
        _opacity.layer = null;
        paintChild(context, offset);
      } else {
        _opacity.layer = context.pushOpacity(offset, (p * 255).round(), paintChild, oldLayer: _opacity.layer);
      }
    }, oldLayer: layer as ClipRectLayer?);
  }

  @override
  void applyPaintTransform(RenderBox child, Matrix4 transform) {
    final dy = _travel ? -4 * (1 - _fade.peek().clamp(0.0, 1.0)) : 0.0;
    transform.translateByDouble(0, dy, 0, 1);
  }
}
