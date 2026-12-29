import 'package:flutter/rendering.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../motion/motion.dart';
import '../theme/theme.dart';

/// The layout spring of the sidebar patterns (`patterns/shared/presets.ts`
/// `layoutSpring`): motion's physics spring, stiffness 360, damping 32, mass
/// 0.6.
final glazeLayoutSpring = GlazeTransition.physics(stiffness: 360, damping: 32, mass: 0.6);

/// The sidebar layout glide (`patterns/agents/sidebar-layout.motion.ts`):
/// rows under this scope that change position (a section opening above them,
/// a row moving) glide from where they were to where they are on
/// [glazeLayoutSpring], position only (rows never scale). An interrupted glide
/// continues from where it is. Reduced motion lands at once.
///
/// Put it around the column of [GlazeGlideItem]s, inside any scroll view, so
/// a change of the column's layout reaches it.
class GlazeLayoutGlide extends SingleChildRenderObjectWidget {
  const GlazeLayoutGlide({super.key, required super.child});

  @override
  RenderObject createRenderObject(BuildContext context) => _RenderGlideScope();
}

class _RenderGlideScope extends RenderProxyBox {
  final _items = <_GlazeGlideItemState>{};
  bool _scheduled = false;

  @override
  void performLayout() {
    super.performLayout();
    if (_scheduled || _items.isEmpty) return;
    _scheduled = true;
    SchedulerBinding.instance.addPostFrameCallback((_) {
      _scheduled = false;
      if (!attached) return;
      for (final item in _items.toList()) {
        item._measure(this);
      }
    });
  }
}

/// One row of a [GlazeLayoutGlide].
class GlazeGlideItem extends StatefulWidget {
  const GlazeGlideItem({super.key, required this.child});
  final Widget child;
  @override
  State<GlazeGlideItem> createState() => _GlazeGlideItemState();
}

class _GlazeGlideItemState extends State<GlazeGlideItem> with TickerProviderStateMixin {
  late final GlazeMotion<Offset> _offset = GlazeMotion(this, Offset.zero, lerp: (a, b, t) => Offset.lerp(a, b, t)!);
  _RenderGlideScope? _scope;
  Offset? _position;
  bool _reduced = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _reduced = glazeReducedMotion(context);
    final scope = context.findAncestorRenderObjectOfType<_RenderGlideScope>();
    if (!identical(scope, _scope)) {
      _scope?._items.remove(this);
      _scope = scope?.._items.add(this);
      _position = null;
    }
  }

  @override
  void dispose() {
    _scope?._items.remove(this);
    _offset.dispose();
    super.dispose();
  }

  void _measure(_RenderGlideScope scope) {
    final box = context.findRenderObject() as RenderBox?;
    if (box == null || !box.attached || !box.hasSize) return;
    // Layout position: the glide's own translation is applied at paint only.
    final next = box.localToGlobal(Offset.zero, ancestor: scope);
    final before = _position;
    _position = next;
    if (before == null || before == next) return;
    if (_reduced) {
      _offset.jumpTo(Offset.zero);
      return;
    }
    // Start where the row is on screen: the old place plus any glide in
    // flight, as the inverse of the move.
    _offset.jumpTo(_offset.value.peek() + (before - next));
    _offset.animateTo(Offset.zero, glazeLayoutSpring);
  }

  @override
  Widget build(BuildContext context) => _GlideTranslate(offset: _offset.value, child: widget.child);
}

class _GlideTranslate extends SingleChildRenderObjectWidget {
  const _GlideTranslate({required this.offset, required super.child});
  final Readable<Offset> offset;
  @override
  RenderObject createRenderObject(BuildContext context) => _RenderGlideTranslate(offset);
  @override
  void updateRenderObject(BuildContext context, _RenderGlideTranslate r) => r.offset = offset;
}

class _RenderGlideTranslate extends RenderProxyBox {
  _RenderGlideTranslate(this._offset);
  Readable<Offset> _offset;
  void Function()? _stop;

  set offset(Readable<Offset> v) {
    if (identical(v, _offset)) return;
    _offset = v;
    if (attached) _watch();
  }

  void _watch() {
    _stop?.call();
    _stop = effect(() => _offset.value, (_, _, _) {
      markNeedsPaint();
    });
  }

  @override
  void attach(PipelineOwner owner) {
    super.attach(owner);
    _watch();
  }

  @override
  void detach() {
    _stop?.call();
    _stop = null;
    super.detach();
  }

  @override
  void paint(PaintingContext context, Offset offset) {
    final d = _offset.peek();
    if (d == Offset.zero) {
      layer = null;
      super.paint(context, offset);
      return;
    }
    layer = context.pushTransform(
      needsCompositing,
      offset,
      Matrix4.translationValues(d.dx, d.dy, 0),
      super.paint,
      oldLayer: layer is TransformLayer ? layer! as TransformLayer : null,
    );
  }
}

/// A desktop shell: a sidebar column beside the content (an app's window).
///
/// A pattern, not a library component: compose it or copy it. The sidebar
/// sits on `surfaces.surface1` with a hairline `colors.border` edge; its
/// [header] and [footer] stay put while [body] scrolls. The body's rows can
/// glide with [GlazeLayoutGlide].
///
/// [collapsed] hides the sidebar: it slides out past the start edge on
/// [glazeLayoutSpring] while the content widens into its place (the sidebar
/// keeps its width and is clipped, so nothing in it reflows). Collapsed, it
/// takes no focus, pointer or semantics. Reduced motion lands at once.
class GlazeSidebarLayout extends StatelessWidget {
  const GlazeSidebarLayout({
    super.key,
    required this.body,
    required this.content,
    this.header,
    this.footer,
    this.width = 240,
    this.collapsed,
    this.padding = const EdgeInsets.all(8),
    this.semanticLabel = 'Sidebar',
  });

  final Widget body;
  final Widget content;
  final Widget? header;
  final Widget? footer;
  final double width;

  /// Whether the sidebar is hidden (the app's state, e.g. a ⌃⌘S toggle).
  /// Null: always shown.
  final Readable<bool>? collapsed;
  final EdgeInsetsGeometry padding;
  final String semanticLabel;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    Widget sidebar = Semantics(
      container: true,
      label: semanticLabel,
      explicitChildNodes: true,
      child: Container(
        width: width,
        decoration: BoxDecoration(
          color: t.surfaces.surface1,
          border: BorderDirectional(end: BorderSide(color: t.colors.border)),
        ),
        padding: padding,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            ?header,
            Expanded(
              child: SingleChildScrollView(child: GlazeLayoutGlide(child: body)),
            ),
            ?footer,
          ],
        ),
      ),
    );
    final collapsed = this.collapsed;
    if (collapsed != null) sidebar = _Collapsible(collapsed: collapsed, child: sidebar);
    return Row(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        sidebar,
        Expanded(
          child: ColoredBox(color: t.colors.background, child: content),
        ),
      ],
    );
  }
}

/// The sidebar's collapse: 0 shown → 1 hidden on the layout spring, read by
/// the layout (no rebuild per frame); the hidden sidebar is inert.
class _Collapsible extends StatefulWidget {
  const _Collapsible({required this.collapsed, required this.child});
  final Readable<bool> collapsed;
  final Widget child;

  @override
  State<_Collapsible> createState() => _CollapsibleState();
}

class _CollapsibleState extends State<_Collapsible> with TickerProviderStateMixin, ReactiveState<_Collapsible> {
  late final GlazeMotion<double> _hidden = GlazeMotion(
    this,
    widget.collapsed.peek() ? 1.0 : 0.0,
    lerp: GlazeLerp.number,
    name: 'sidebar.hidden',
  );
  late final WidgetInput<Readable<bool>> _source = input(widget.collapsed, name: 'sidebar.collapsedSource');

  @override
  void initState() {
    super.initState();
    watch(() => _source.readable.value.value, (collapsed, previous, _) {
      final to = collapsed ? 1.0 : 0.0;
      if (glazeReducedMotion(context)) {
        _hidden.jumpTo(to);
      } else {
        _hidden.animateTo(to, glazeLayoutSpring);
      }
    });
  }

  @override
  void didUpdateWidget(_Collapsible old) {
    super.didUpdateWidget(old);
    _source.sync(widget.collapsed);
  }

  @override
  void dispose() {
    _hidden.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return _CollapseBox(
      hidden: _hidden.value,
      child: Reactive(
        builder: (context) {
          final off = _source.readable.value.value;
          return ExcludeFocus(
            excluding: off,
            child: ExcludeSemantics(
              excluding: off,
              child: IgnorePointer(ignoring: off, child: widget.child),
            ),
          );
        },
      ),
    );
  }
}

class _CollapseBox extends SingleChildRenderObjectWidget {
  const _CollapseBox({required this.hidden, required super.child});
  final Readable<double> hidden;

  @override
  RenderObject createRenderObject(BuildContext context) => _RenderCollapse(hidden, Directionality.of(context));

  @override
  void updateRenderObject(BuildContext context, _RenderCollapse r) => r
    ..hidden = hidden
    ..direction = Directionality.of(context);
}

/// Lays the child out at its own width, takes that width less the hidden
/// share, and paints the child slid out past the start edge, clipped.
class _RenderCollapse extends RenderProxyBox {
  _RenderCollapse(this._hidden, this._direction);
  Readable<double> _hidden;
  TextDirection _direction;
  void Function()? _stop;
  double _slide = 0;

  set hidden(Readable<double> v) {
    if (identical(v, _hidden)) return;
    _hidden = v;
    if (attached) _watch();
  }

  set direction(TextDirection v) {
    if (v == _direction) return;
    _direction = v;
    markNeedsLayout();
  }

  void _watch() {
    _stop?.call();
    _stop = effect(() => _hidden.value, (_, _, _) => markNeedsLayout());
  }

  @override
  void attach(PipelineOwner owner) {
    super.attach(owner);
    _watch();
  }

  @override
  void detach() {
    _stop?.call();
    _stop = null;
    super.detach();
  }

  @override
  double computeMinIntrinsicWidth(double height) => super.computeMinIntrinsicWidth(height) * (1 - _shown);

  @override
  double computeMaxIntrinsicWidth(double height) => super.computeMaxIntrinsicWidth(height) * (1 - _shown);

  double get _shown => _hidden.peek().clamp(0.0, 1.0);

  @override
  void performLayout() {
    final child = this.child!;
    child.layout(constraints.loosen(), parentUsesSize: true);
    final full = child.size.width;
    _slide = full * _shown;
    size = constraints.constrain(Size(full - _slide, child.size.height));
  }

  Offset get _childOffset => Offset(_direction == TextDirection.ltr ? -_slide : 0, 0);

  @override
  bool hitTestChildren(BoxHitTestResult result, {required Offset position}) {
    if (!size.contains(position)) return false;
    return result.addWithPaintOffset(
      offset: _childOffset,
      position: position,
      hitTest: (result, transformed) => child!.hitTest(result, position: transformed),
    );
  }

  @override
  void applyPaintTransform(RenderBox child, Matrix4 transform) {
    final o = _childOffset;
    transform.translateByDouble(o.dx, o.dy, 0, 1);
  }

  final _clip = LayerHandle<ClipRectLayer>();

  @override
  void paint(PaintingContext context, Offset offset) {
    if (size.width <= 0) {
      _clip.layer = null;
      return;
    }
    if (_slide == 0) {
      _clip.layer = null;
      context.paintChild(child!, offset);
      return;
    }
    _clip.layer = context.pushClipRect(
      needsCompositing,
      offset,
      Offset.zero & size,
      (context, offset) => context.paintChild(child!, offset + _childOffset),
      oldLayer: _clip.layer,
    );
  }

  @override
  void dispose() {
    _clip.layer = null;
    super.dispose();
  }
}
