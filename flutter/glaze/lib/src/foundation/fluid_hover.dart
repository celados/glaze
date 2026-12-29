import 'package:flutter/gestures.dart' show PointerDeviceKind;
import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../motion/motion.dart';
import '../tokens/tokens.g.dart';
import 'paint.dart';

/// The look of a layer that travels between the rows of a fluid list.
@immutable
class GlazeFluidLook {
  const GlazeFluidLook({required this.color, required this.radius, this.border});

  /// The fill (`colors.hover` for the hover highlight).
  final Color color;
  final double radius;

  /// A 1px ring instead of a fill (the keyboard ring).
  final Color? border;

  @override
  bool operator ==(Object other) =>
      other is GlazeFluidLook && other.color == color && other.radius == radius && other.border == border;
  @override
  int get hashCode => Object.hash(color, radius, border);
}

/// Fluid hover (`src/motion/fluid/fluid-hover-controller.ts`, FF
/// use-fluid-hover): one highlight per list. The row under the pointer lights
/// (the innermost, when rows nest); empty space puts the highlight out. The
/// highlight springs to the lit row's rect on the `fast` tier; a fresh pointer
/// session (the highlight was dark) fades it in at [from] (or the row) instead
/// of sliding over; leaving fades it out on the `fast` exit tween.
///
/// Hover is filtered by pointer kind, not by device (behavior-layer.md §8):
/// a touch pointer lights nothing and creates no motion; a mouse, trackpad or
/// stylus hover does, and keyboard focus ([GlazeFluidScope.setActive]) and the
/// other layers are unaffected.
///
/// Rows are [GlazeFluidItem]s below this widget. The lit index is a
/// [Readable] ([GlazeFluidScope.lit]) so a row's label can follow it, and
/// [GlazeFluidScope.setActive] lets keyboard focus drive the highlight.
///
/// [layers] draws more layers under the rows on the same coordinate space
/// (the nav menu's route background and focus ring).
class GlazeFluidHover extends StatefulWidget {
  const GlazeFluidHover({
    super.key,
    required this.child,
    required this.highlight,
    this.axis = Axis.vertical,
    this.nearest = false,
    this.from,
    this.onActiveChange,
    this.layers = const [],
    this.visible,
  });

  final Widget child;
  final GlazeFluidLook highlight;
  final Axis axis;

  /// Empty space lights the nearest row along [axis] (FF `nearest`).
  final bool nearest;

  /// Where a fresh session fades in (a menu's checked row, the active route).
  final int? Function()? from;
  final ValueChanged<int?>? onActiveChange;
  final List<GlazeFluidLayer> layers;

  /// Show nothing while false (a closed popup keeps its state).
  final Readable<bool>? visible;

  @override
  State<GlazeFluidHover> createState() => GlazeFluidHoverState();
}

/// A layer that follows one row, under the rows.
@immutable
class GlazeFluidLayer {
  const GlazeFluidLayer({
    required this.index,
    required this.look,
    required this.enter,
    required this.exit,
    this.above = false,
    this.outset = 0,
  });

  /// Grows the layer past the row on every side (the keyboard ring: 2px).
  final double outset;

  /// The row it sits on, or null for none.
  final Readable<int?> index;
  final GlazeFluidLook look;

  /// How it travels between rows.
  final GlazeMotionTier enter;

  /// How it leaves when [index] goes null.
  final GlazeMotionTier exit;

  /// Paint above the rows (a focus ring).
  final bool above;
}

/// What rows read from their [GlazeFluidHover].
class GlazeFluidScope extends InheritedWidget {
  const GlazeFluidScope._({required this.state, required super.child});
  final GlazeFluidHoverState state;

  static GlazeFluidHoverState? maybeOf(BuildContext context) =>
      context.getInheritedWidgetOfExactType<GlazeFluidScope>()?.state;

  @override
  bool updateShouldNotify(GlazeFluidScope old) => false;
}

class GlazeFluidHoverState extends State<GlazeFluidHover> with TickerProviderStateMixin {
  final _items = <int, _GlazeFluidItemState>{};
  final _disabled = <int>{};
  final Signal<int?> _lit = signal(null, name: 'fluid.lit');
  late final GlazeMotion<Rect> _rect = motionRect(Rect.zero, name: 'fluid.rect');

  /// The highlight's rect now (tests).
  @visibleForTesting
  Rect get debugHighlightRect => _rect.value.peek();

  /// The rects of the [GlazeFluidHover.layers] showing now (tests).
  @visibleForTesting
  List<Rect> get debugLayerRects => [
    for (final l in _slots)
      if (l.opacity.value.peek() > 0) l.rect.value.peek(),
  ];
  late final GlazeMotion<double> _opacity = motionDouble(0, name: 'fluid.opacity');
  // One slot per position in `widget.layers`. A rebuild hands new layer
  // objects (a parent's build makes them): the slot keeps its motions and
  // takes the new config, so travel continues across rebuilds.
  final _slots = <_LayerSlot>[];
  bool _reduced = false;

  /// The lit row (hover or keyboard), or null.
  Readable<int?> get lit => _lit;

  /// Light [index] from the keyboard (or clear with null).
  void setActive(int? index) => _light(index);

  /// The rows moved under the highlight by [dy] (a scroll of a lazy list the
  /// hover wraps): the highlight rides with the lit row this frame, then the
  /// next frame lands it on the row's real rect and lights whatever the
  /// resting pointer is over now. Call it from the scroll notification.
  void scrolled(double dy) {
    if (_lit.peek() != null) _rect.jumpTo(_rect.value.peek().shift(Offset(0, -dy)));
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      final cur = _lit.peek();
      if (cur != null) {
        final r = rectOf(cur);
        if (r == null) {
          _light(null);
        } else {
          _rect.jumpTo(r);
        }
      }
      final p = _pointer;
      if (p != null) {
        final i = _pick(p);
        if (i != _lit.peek()) _light(i);
      }
    });
  }

  // Where the pointer rests over this widget, or null.
  Offset? _pointer;

  /// The row's rect in this widget's coordinates.
  Rect? rectOf(int index) {
    final item = _items[index];
    final box = item?.context.findRenderObject() as RenderBox?;
    final self = context.findRenderObject() as RenderBox?;
    if (box == null || self == null || !box.attached || !box.hasSize) return null;
    final origin = box.localToGlobal(Offset.zero, ancestor: self);
    return origin & box.size;
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _reduced = glazeReducedMotion(context);
  }

  @override
  void initState() {
    super.initState();
    _syncSlots();
  }

  @override
  void didUpdateWidget(GlazeFluidHover oldWidget) {
    super.didUpdateWidget(oldWidget);
    _syncSlots();
  }

  void _syncSlots() {
    final layers = widget.layers;
    while (_slots.length > layers.length) {
      _slots.removeLast().dispose();
    }
    for (var i = 0; i < layers.length; i++) {
      if (i < _slots.length) {
        _slots[i].layer = layers[i];
      } else {
        _slots.add(_LayerSlot(this, layers[i]));
      }
    }
  }

  @override
  void dispose() {
    for (final s in _slots) {
      s.dispose();
    }
    _slots.clear();
    _rect.dispose();
    _opacity.dispose();
    super.dispose();
  }

  void _register(int index, _GlazeFluidItemState item, bool disabled) {
    _items[index] = item;
    disabled ? _disabled.add(index) : _disabled.remove(index);
  }

  void _unregister(int index, _GlazeFluidItemState item) {
    if (identical(_items[index], item)) {
      _items.remove(index);
      _disabled.remove(index);
      if (_lit.peek() == index) {
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (mounted && !_items.containsKey(index)) _light(null);
        });
      }
    }
  }

  int? _pick(Offset p) {
    // The innermost row holding the pointer: the smallest rect containing it.
    int? best;
    double bestArea = double.infinity;
    final rects = <int, Rect>{};
    for (final i in _items.keys) {
      final r = rectOf(i);
      if (r == null) continue;
      rects[i] = r;
      if (r.contains(p) && r.width * r.height < bestArea) {
        best = i;
        bestArea = r.width * r.height;
      }
    }
    if (best != null) return _disabled.contains(best) ? null : best;
    if (!widget.nearest || rects.isEmpty) return null;
    // FF pickNearest: the row containing the pointer along the axis, else the
    // nearest center along it; ties keep the first.
    double d(Rect r) => widget.axis == Axis.vertical ? (r.center.dy - p.dy).abs() : (r.center.dx - p.dx).abs();
    final sorted = rects.entries.where((e) => !_disabled.contains(e.key)).toList()..sort((a, b) => a.key - b.key);
    int? nearest;
    var dist = double.infinity;
    for (final e in sorted) {
      final inAxis = widget.axis == Axis.vertical
          ? p.dy >= e.value.top && p.dy <= e.value.bottom
          : p.dx >= e.value.left && p.dx <= e.value.right;
      final v = inAxis ? -1.0 : d(e.value);
      if (v < dist) {
        dist = v;
        nearest = e.key;
      }
    }
    return nearest;
  }

  void _light(int? index) {
    if (_lit.peek() == index) return;
    final fresh = _lit.peek() == null || _opacity.target == 0;
    _lit.value = index;
    widget.onActiveChange?.call(index);
    final r = index == null ? null : rectOf(index);
    if (r == null) {
      _opacity.animateTo(0, const GlazeTransition.exit(GlazeMotionTokens.fast), reduced: _reduced);
      return;
    }
    if (fresh) {
      final fromIndex = widget.from?.call();
      final start = (fromIndex == null ? null : rectOf(fromIndex)) ?? r;
      _rect.jumpTo(start);
      _opacity.animateTo(1, const GlazeTransition.spring(GlazeMotionTokens.fast), reduced: _reduced);
      if (start != r) _rect.animateTo(r, const GlazeTransition.spring(GlazeMotionTokens.fast), reduced: _reduced);
    } else {
      _rect.animateTo(r, const GlazeTransition.spring(GlazeMotionTokens.fast), reduced: _reduced);
    }
  }

  @override
  Widget build(BuildContext context) {
    final below = [
      for (final l in _slots)
        if (!l.layer.above) l,
    ];
    final above = [
      for (final l in _slots)
        if (l.layer.above) l,
    ];
    final visible = widget.visible ?? _always;
    return GlazeFluidScope._(
      state: this,
      child: MouseRegion(
        opaque: false,
        hitTestBehavior: HitTestBehavior.translucent,
        // A pointer that appears over a row (enter without a move) lights it.
        onEnter: (e) {
          if (e.kind == PointerDeviceKind.touch) return;
          _pointer = e.localPosition;
          _light(_pick(e.localPosition));
        },
        onHover: (e) {
          if (e.kind == PointerDeviceKind.touch) return;
          _pointer = e.localPosition;
          _light(_pick(e.localPosition));
        },
        onExit: (_) {
          _pointer = null;
          _light(null);
        },
        child: ReactivePaint(
          painter: _LayersPainter(
            visible: visible,
            layers: [
              for (final l in below) (l.rect.value, l.opacity.value, l.layer.look),
              (_rect.value, _opacity.value, widget.highlight),
            ],
          ),
          foregroundPainter: above.isEmpty
              ? null
              : _LayersPainter(
                  visible: visible,
                  layers: [for (final l in above) (l.rect.value, l.opacity.value, l.layer.look)],
                ),
          child: widget.child,
        ),
      ),
    );
  }

  static final Readable<bool> _always = signal(true, name: 'fluid.visible');
}

class _LayersPainter extends ReactivePainter {
  _LayersPainter({required this.visible, required this.layers});
  final Readable<bool> visible;
  final List<(Readable<Rect>, Readable<double>, GlazeFluidLook)> layers;

  @override
  void paint(Canvas canvas, Size size) {
    if (!visible.value) return;
    for (final (rect, opacity, look) in layers) {
      final o = opacity.value;
      if (o <= 0) continue;
      final r = rrectOf(rect.value, look.radius);
      if (look.border != null) {
        paintInnerBorder(canvas, r, look.border!.withValues(alpha: look.border!.a * o));
      } else {
        canvas.drawRRect(r, Paint()..color = look.color.withValues(alpha: look.color.a * o));
      }
    }
  }
}

/// A row of a [GlazeFluidHover]: registers its box under [index] (rows are
/// numbered from 0 in order). A [disabled] row is never lit, and the pointer
/// resting on it lights nothing.
class GlazeFluidItem extends StatefulWidget {
  const GlazeFluidItem({super.key, required this.index, this.disabled = false, required this.child});
  final int index;
  final bool disabled;
  final Widget child;
  @override
  State<GlazeFluidItem> createState() => _GlazeFluidItemState();
}

class _GlazeFluidItemState extends State<GlazeFluidItem> {
  GlazeFluidHoverState? _scope;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final next = GlazeFluidScope.maybeOf(context);
    if (!identical(next, _scope)) {
      _scope?._unregister(widget.index, this);
      _scope = next;
    }
    _scope?._register(widget.index, this, widget.disabled);
  }

  @override
  void didUpdateWidget(GlazeFluidItem old) {
    super.didUpdateWidget(old);
    if (old.index != widget.index) _scope?._unregister(old.index, this);
    _scope?._register(widget.index, this, widget.disabled);
  }

  @override
  void dispose() {
    _scope?._unregister(widget.index, this);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => widget.child;
}

/// The motions of one [GlazeFluidLayer] position. It follows its layer's
/// index after layout: the first placement lands without travel, later ones
/// spring. A post-frame placement queued before [dispose] does nothing.
class _LayerSlot {
  _LayerSlot(this._host, GlazeFluidLayer layer) : _layer = layer {
    _bind();
  }

  final GlazeFluidHoverState _host;
  GlazeFluidLayer _layer;
  late final GlazeMotion<Rect> rect = _host.motionRect(Rect.zero, name: 'fluid.layer.rect');
  late final GlazeMotion<double> opacity = _host.motionDouble(0, name: 'fluid.layer.opacity');
  bool _placed = false;
  bool _disposed = false;
  void Function()? _stop;

  GlazeFluidLayer get layer => _layer;
  set layer(GlazeFluidLayer next) {
    final rebind = !identical(next.index, _layer.index);
    _layer = next;
    if (rebind) _bind();
  }

  void _bind() {
    _stop?.call();
    _stop = effect(() => _layer.index.value, (i, _, _) {
      WidgetsBinding.instance.addPostFrameCallback((_) => _place(i));
      WidgetsBinding.instance.ensureVisualUpdate();
    });
  }

  void _place(int? i) {
    if (_disposed || !_host.mounted) return;
    final l = _layer;
    final reduced = _host._reduced;
    final r = i == null ? null : _host.rectOf(i)?.inflate(l.outset);
    final first = !_placed;
    _placed = true;
    if (r == null) {
      opacity.animateTo(0, GlazeTransition.exit(l.exit), reduced: reduced);
    } else if (first) {
      // Present from the first frame (the route at mount): no fade.
      rect.jumpTo(r);
      opacity.jumpTo(1);
    } else if (opacity.target == 0) {
      rect.jumpTo(r);
      opacity.animateTo(1, GlazeTransition.spring(l.enter), reduced: reduced);
    } else {
      rect.animateTo(r, GlazeTransition.spring(l.enter), reduced: reduced);
    }
  }

  void dispose() {
    _disposed = true;
    _stop?.call();
    rect.dispose();
    opacity.dispose();
  }
}
