import 'dart:math' as math;

import 'package:clock/clock.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import 'agent.dart';
import '../behavior/agent.dart';
import '../behavior/change.dart';
import '../behavior/sheet_controller.dart';
import '../behavior/sheet_machine.dart' show SheetPointer;
import '../behavior/snap_points.dart';
import '../motion/motion.dart';
import '../motion/spring.dart';
import '../tokens/tokens.g.dart';
import 'follow.dart';

/// The screen edge a sheet is attached to.
enum SheetEdge {
  left,
  right,
  top,
  bottom;

  bool get horizontal => this == left || this == right;

  /// The unit vector toward the edge: the way the sheet leaves.
  Offset get toward => switch (this) {
    left => const Offset(-1, 0),
    right => const Offset(1, 0),
    top => const Offset(0, -1),
    bottom => const Offset(0, 1),
  };

  /// +1 when the edge is at the axis's far end (right, bottom).
  double get _sign => toward.dx + toward.dy;

  Axis get axis => horizontal ? Axis.horizontal : Axis.vertical;
}

/// Where focus goes when a [RawSheet] opens.
enum SheetInitialFocus {
  /// The first focusable control inside (UI SDK's default), else the sheet.
  first,

  /// Nowhere: focus stays where it is. For a non-modal sheet beside a list
  /// that keeps the keyboard (an inspector); Tab still reaches the sheet.
  none,
}

/// The labels a [RawSheet] gives screen readers. Localize them from the app.
final class RawSheetLabels {
  const RawSheetLabels({
    this.expand = 'Expand',
    this.collapse = 'Collapse',
    this.close = 'Close',
    this.expanded = 'Expanded',
    this.collapsed = 'Collapsed',
  });
  final String expand, collapse, close;

  /// Announced when the sheet rests on its largest, or a smaller, snap point.
  final String expanded, collapsed;
}

/// What a [RawSheet] hands its builder.
final class RawSheetScope {
  RawSheetScope._(this.controller, this.scrollController);

  /// The sheet's behavior: `open`, `snapPoint`, the per-frame `extent`.
  final SheetController controller;

  /// Give it to the one list directly inside the sheet: its drags move the
  /// sheet first (up to the largest snap point) and scroll the content after,
  /// in one gesture, both ways. Flutter's scroll physics stay.
  final ScrollController scrollController;

  /// Closes the sheet as a close part does.
  void close() => controller.requestClose(reason: SheetChangeReason.closePress, source: ChangeSource.mouse);
}

/// What a [RawSheet] hands its trigger builder.
final class RawSheetTrigger {
  RawSheetTrigger._(this.controller, this.focusNode);

  /// The sheet's behavior.
  final SheetController controller;

  /// Give it to the trigger button's `focusNode`: focus returns to it when the
  /// sheet closes.
  final FocusNode focusNode;

  /// The sheet's open state (reactive). Ask for a change with [toggle], never
  /// write it.
  Readable<bool> get open => controller.open;

  /// Opens or closes the sheet through the change funnel (reason
  /// [SheetChangeReason.triggerPress]): the trigger's `onPressed`.
  ChangeOutcome toggle({ChangeSource source = ChangeSource.mouse}) => controller.open.peek()
      ? controller.requestClose(reason: SheetChangeReason.triggerPress, source: source)
      : controller.requestOpen(reason: SheetChangeReason.triggerPress, source: source);
}

/// A headless sheet attached to a screen edge (UI SDK's Drawer behavior over
/// the ported sheet machine): it lays the sheet out at its edge, moves it by a
/// composited transform (never a rebuild), dims a scrim, follows drags with
/// rubber band and velocity-carrying release, hands drags off to the list
/// inside, and routes a trigger press, Escape, an outside press, the system
/// back and a screen reader's actions through the controller's change funnel.
///
/// With a [trigger], it owns the trigger, the overlay portal the sheet shows
/// in and the controller together: the trigger asks to open through
/// [RawSheetTrigger.toggle], the portal shows while
/// [SheetController.present] is true. Without one, it is the content of an
/// overlay the caller inserts, or is mounted in place by the app (filling its
/// parent, the sheet attached to that box's edge and clipped to it); either
/// way it builds nothing while [SheetController.present] is false, and
/// [onExited] reports when it has left. No look: [builder] paints the sheet.
///
/// A change of [size] while the sheet is shown travels on the `slow` spring
/// (jumps under reduced motion); the sheet stays flush with its edge on every
/// frame of it.
///
/// Configuration ([snapPoints], [dismissible], reduced motion from the
/// [MediaQuery]) reaches its own controller through a rill `WidgetInput`,
/// current in the frame it changes in; the sheet's measured size reaches it
/// after the frame it was laid out in.
class RawSheet extends StatefulWidget {
  const RawSheet({
    super.key,
    required this.builder,
    required this.edge,
    this.trigger,
    this.controller,
    this.open,
    this.defaultOpen = false,
    this.snapPoint,
    this.defaultSnapPoint,
    this.snapPoints = const [SnapPoint.content],
    this.dismissible = true,
    this.onOpenChange,
    this.onSnapPointChange,
    this.size,
    this.scrim,
    this.closeOnOutsidePress = true,
    this.tapRegionGroup,
    this.returnFocus,
    this.initialFocus = SheetInitialFocus.first,
    this.semanticLabel,
    this.labels = const RawSheetLabels(),
    this.onExited,
  });

  /// Builds the sheet: a surface, its header and content. Built once per
  /// configuration; motion never rebuilds it.
  final Widget Function(BuildContext context, RawSheetScope scope) builder;

  final SheetEdge edge;

  /// The trigger, built in this widget's place; the sheet then shows in an
  /// overlay portal this widget owns. Null: this widget is the overlay
  /// content itself.
  final Widget Function(BuildContext context, RawSheetTrigger trigger)? trigger;

  /// Takes this controller (its open state, snap point and options are the
  /// caller's; never disposed here); otherwise the sheet makes its own from
  /// the props below.
  final SheetController? controller;

  /// Controlled open state: read, never written; the app writes its own
  /// source in [onOpenChange].
  final Readable<bool>? open;

  /// The initial open state when [open] is omitted (uncontrolled).
  final bool defaultOpen;

  /// Controlled target snap point, read-only like [open].
  final Readable<SnapPoint>? snapPoint;

  /// The initial snap point when [snapPoint] is omitted (default: the first
  /// of [snapPoints]).
  final SnapPoint? defaultSnapPoint;

  /// Ascending. `SnapPoint.content` sizes the sheet to its content.
  final List<SnapPoint> snapPoints;
  final bool dismissible;
  final GlazeChangeCallback<bool, SheetChangeReason>? onOpenChange;
  final GlazeChangeCallback<SnapPoint, SheetChangeReason>? onSnapPointChange;

  /// A side sheet's width, a bottom or top sheet's maximum height. At most the
  /// window less 48px. A change while shown travels on the `slow` spring.
  final double? size;

  /// The scrim's full color. Null: not modal (no scrim, the page stays live).
  final Color? scrim;
  final bool closeOnOutsidePress;

  /// The tap region group the sheet counts as inside of. With a [trigger],
  /// the trigger and the sheet share one group by default.
  final Object? tapRegionGroup;

  /// Gets focus back when the sheet closes. With a [trigger], the trigger's
  /// focus node by default.
  final FocusNode? returnFocus;

  /// Where focus goes on opening (default: the first control inside).
  final SheetInitialFocus initialFocus;
  final String? semanticLabel;
  final RawSheetLabels labels;

  /// The sheet has closed and left (with a [trigger], the portal is already
  /// hidden; without one, remove the overlay).
  final VoidCallback? onExited;

  @override
  State<RawSheet> createState() => _RawSheetState();
}

class _RawSheetState extends State<RawSheet>
    with TickerProviderStateMixin, ReactiveState<RawSheet>, RawFollow<RawSheet> {
  // Configuration, synced in didUpdateWidget and (reduced motion)
  // didChangeDependencies: one record, one sync. Readers are in this subtree
  // (the sheet's transform and semantics, through the portal too).
  late final WidgetInput<SheetOptions> _options = input(_optionsFor(widget, false), name: 'sheet.options');
  late SheetController _controller;
  SheetController? _own;
  late final Ticker _ticker = createTicker((_) => _controller.frame());
  final _clock = clock.stopwatch()..start();
  late final _scroll = _HandoffScrollController(this);
  final _scope = FocusScopeNode(debugLabel: 'RawSheet');
  final _triggerFocus = FocusNode(debugLabel: 'RawSheet trigger');
  final _portal = OverlayPortalController();
  final _group = Object();
  bool _reduced = false;
  late SheetEdge _edge = widget.edge;

  // The sheet's size (null: the room) and its travel between two sizes. The
  // layout reads it; nothing builds from it.
  late final _sizeInput = input(widget.size ?? double.infinity, name: 'sheet.sizeInput');
  late final _size = GlazeMotion<double>(
    this,
    widget.size ?? double.infinity,
    lerp: GlazeLerp.number,
    name: 'sheet.size',
  );

  // Relayouts the sheet when its size travels or its measurement lands.
  late Listenable _relayout;

  // The sheet's translation per (edge, reduced) on the bound controller:
  // picked in build, so an edge change swaps the transform's source instead
  // of writing a signal.
  late Map<(SheetEdge, bool), Computed<Offset>> _offsets;

  // Reduced motion keeps a fade instead of the travel.
  late Computed<double> _fade;

  static double _restingExtent(SheetController c) {
    final snaps = c.resolved.value;
    final i = c.detentIndex.value;
    if (snaps.isEmpty) return 0;
    return c.present.value ? snaps[i < 0 ? 0 : i].extent : 0;
  }

  static SheetOptions _optionsFor(RawSheet w, bool reduced) => SheetOptions(
    snapPoints: w.snapPoints,
    dismissible: w.dismissible,
    enter: _enter,
    exit: _exit,
    reducedMotion: reduced,
  );

  static final _enterSpring = GlazeSpring.tier(GlazeMotionTokens.slow);
  static final _enter = SheetCurve(_enterSpring.settle.inMicroseconds / 1000, (t) {
    return t >= 1 ? 1 : _enterSpring.at(t * _enterSpring.settle.inMicroseconds / 1e6);
  });
  static final _exit = SheetCurve(GlazeMotionTokens.slow.exit * 1000, glazeEaseOut.transform);

  @override
  void initState() {
    super.initState();
    _bind();
    watch(() => _sizeInput.readable.value, (to, previous, _) {
      if (previous != null) _resize(to);
    });
  }

  final _agent = RawAgentSlot();

  void _bind() {
    final given = widget.controller;
    if (given != null) {
      _controller = given;
    } else {
      _own ??= SheetController(
        options: _options.readable,
        now: () => _clock.elapsedMicroseconds / 1000,
        open: widget.open,
        defaultOpen: widget.defaultOpen,
        snapPoint: widget.snapPoint,
        defaultSnapPoint: widget.defaultSnapPoint,
      );
      _controller = _own!;
    }
    final c = _controller;
    if (given == null) {
      c
        ..onOpenChange = widget.onOpenChange
        ..onSnapPointChange = widget.onSnapPointChange;
      _agent.bind(
        () => AgentTarget.of(c, kind: 'sheet', label: widget.semanticLabel, actions: SheetController.agentActions),
      );
    } else {
      _agent.dispose();
    }
    _offsets = {
      for (final edge in SheetEdge.values)
        for (final reduced in [false, true])
          (edge, reduced): computed(() {
            final shown = reduced ? _restingExtent(c) : c.extent.value;
            return -edge.toward * shown;
          }, name: 'sheet.offset'),
    };
    _relayout = Listenable.merge([_size.value.toListenable(), c.geometry.toListenable()]);
    _fade = computed(() {
      final rest = _restingExtent(c);
      return rest <= 0 ? 0 : (c.extent.value / rest).clamp(0.0, 1.0);
    }, name: 'sheet.fade');
    // The first applies run after the frame (previous == null).
    bindFollows(c, () {
      followOn(() => c.open.value, (open, previous) {
        c.followOpen(open);
        if (!open && previous != null) _returnFocus();
        if (open && previous != true && widget.initialFocus == SheetInitialFocus.first) _focusFirst();
      });
      followOn(() => c.snapPoint.value, (point, previous) {
        c.followSnapPoint(point);
        if (previous != null && c.open.peek()) _announce(point);
      });
      followOn(() => c.moving.value, (moving, _) {
        if (moving && !_ticker.isActive) _ticker.start();
        if (!moving && _ticker.isActive) _ticker.stop();
      });
      followOn(() => c.present.value, (present, previous) {
        if (present) {
          if (widget.trigger != null) _portal.show();
        } else if (previous == true) {
          if (widget.trigger != null) _portal.hide();
          widget.onExited?.call();
        }
      });
    });
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _reduced = glazeReducedMotion(context);
    _options.sync(_optionsFor(widget, _reduced));
  }

  @override
  void didUpdateWidget(RawSheet old) {
    super.didUpdateWidget(old);
    assert(
      widget.controller != null ||
          ((widget.open == null) == (old.open == null) && (widget.snapPoint == null) == (old.snapPoint == null)),
      'RawSheet switched between controlled (open / snapPoint given) and uncontrolled (defaultOpen / '
      'defaultSnapPoint) after mount.',
    );
    _edge = widget.edge;
    _options.sync(_optionsFor(widget, _reduced));
    _sizeInput.sync(widget.size ?? double.infinity);
    final c = _own;
    if (c != null && widget.controller == null) {
      c
        ..onOpenChange = widget.onOpenChange
        ..onSnapPointChange = widget.onSnapPointChange;
    }
    final signalsChanged = !identical(widget.open, old.open) || !identical(widget.snapPoint, old.snapPoint);
    if (!identical(widget.controller, old.controller) || (widget.controller == null && signalsChanged)) {
      if (widget.controller == null && signalsChanged) _own = null;
      _bind();
    }
  }

  void _resize(double to) {
    final from = _size.value.peek();
    if (_controller.present.peek() && !_reduced && from.isFinite && to.isFinite) {
      _size.animateTo(to, GlazeTransition.spring(GlazeMotionTokens.slow));
    } else {
      _size.jumpTo(to);
    }
  }

  void _measured(double container, double content) {
    SchedulerBinding.instance.addPostFrameCallback((_) {
      if (mounted) _controller.measure((container: container, content: content));
    });
  }

  FocusNode? get _returnTo => widget.returnFocus ?? (widget.trigger != null ? _triggerFocus : null);

  void _focusFirst([int attempt = 0]) {
    if (!mounted || !_controller.open.peek()) return;
    final layer = _scope.context;
    if (layer == null || !layer.mounted) {
      // The sheet's layer builds in the portal's next frame.
      if (attempt > 2) return;
      SchedulerBinding.instance
        ..addPostFrameCallback((_) => _focusFirst(attempt + 1))
        ..ensureVisualUpdate();
      return;
    }
    final first = FocusTraversalGroup.of(layer).findFirstFocus(_scope, ignoreCurrentFocus: true);
    (first == null || first == _scope ? _scope : first).requestFocus();
  }

  void _returnFocus() {
    if (!mounted || !_scope.hasFocus) return;
    final back = _returnTo;
    if (back != null && back.context != null && back.canRequestFocus) back.requestFocus();
  }

  void _announce(SnapPoint point) {
    final c = _controller;
    final snaps = c.resolved.peek();
    final i = findSnapIndex(snaps, point);
    if (i < 0) return;
    final l = widget.labels;
    final message = i == snaps.length - 1 ? l.expanded : l.collapsed;
    final view = View.maybeOf(context);
    if (view == null) return;
    // ignore: discarded_futures
    SemanticsService.sendAnnouncement(view, message, Directionality.of(context));
  }

  @override
  void dispose() {
    _agent.dispose();
    stopFollows();
    _ticker.dispose();
    _size.dispose();
    _scroll.dispose();
    _scope.dispose();
    _triggerFocus.dispose();
    super.dispose();
  }

  // ------------------------------------------------------------- gestures

  PointerDeviceKind? _kind;

  /// The finger along the sheet's axis (toward its edge), in the sheet's own
  /// logical px: local deltas accumulated, so a scaled or moving ancestor
  /// does not skew it.
  double _y = 0;

  static SheetPointer _pointer(PointerDeviceKind? kind) => switch (kind) {
    PointerDeviceKind.mouse || PointerDeviceKind.trackpad => SheetPointer.mouse,
    PointerDeviceKind.stylus || PointerDeviceKind.invertedStylus => SheetPointer.pen,
    _ => SheetPointer.touch,
  };

  static ChangeSource _source(PointerDeviceKind? kind) => switch (kind) {
    PointerDeviceKind.mouse || PointerDeviceKind.trackpad => ChangeSource.mouse,
    PointerDeviceKind.stylus || PointerDeviceKind.invertedStylus => ChangeSource.stylus,
    _ => ChangeSource.touch,
  };

  void _onDown(DragDownDetails d) => _controller.grab();

  void _onStart(DragStartDetails d) {
    _kind = d.kind;
    _y = 0;
    _controller.dragStart(_y, pointer: _pointer(d.kind));
  }

  void _onUpdate(DragUpdateDetails d) {
    _y += d.primaryDelta! * _edge._sign;
    _controller.dragUpdate(_y);
  }

  void _onEnd(DragEndDetails d) {
    // Flutter's VelocityTracker samples local positions: local px/s.
    _controller.dragEnd(d.primaryVelocity! * _edge._sign, source: _source(_kind));
  }

  void _onCancel() => _controller.dragEnd(0, source: _source(_kind));

  Map<Type, GestureRecognizerFactory> get _gestures => _edge.horizontal
      ? {
          HorizontalDragGestureRecognizer: GestureRecognizerFactoryWithHandlers<HorizontalDragGestureRecognizer>(
            () => HorizontalDragGestureRecognizer(debugOwner: this),
            _wire,
          ),
        }
      : {
          VerticalDragGestureRecognizer: GestureRecognizerFactoryWithHandlers<VerticalDragGestureRecognizer>(
            () => VerticalDragGestureRecognizer(debugOwner: this),
            _wire,
          ),
        };

  void _wire(DragGestureRecognizer r) => r
    ..onDown = _onDown
    ..onStart = _onStart
    ..onUpdate = _onUpdate
    ..onEnd = _onEnd
    ..onCancel = _onCancel;

  // ---------------------------------------------------------------- build

  @override
  Widget build(BuildContext context) {
    final trigger = widget.trigger;
    final c = _controller;
    if (trigger == null) {
      // In an overlay entry or in place: nothing while hidden, so a closed
      // sheet holds no focus scope, back handler or dialog node.
      return Reactive(
        builder: (context) => c.present.value ? ClipRect(child: _layer(context)) : const SizedBox.shrink(),
      );
    }
    final t = RawSheetTrigger._(c, _triggerFocus);
    return OverlayPortal(
      controller: _portal,
      overlayChildBuilder: _layer,
      child: TapRegion(
        groupId: widget.tapRegionGroup ?? _group,
        child: Reactive(
          builder: (context) => Semantics(expanded: c.open.value, child: trigger(context, t)),
        ),
      ),
    );
  }

  // The sheet's layer: the overlay content.
  Widget _layer(BuildContext context) {
    final c = _controller;
    final w = widget;
    final edge = _edge;
    final labels = w.labels;
    final scope = RawSheetScope._(c, _scroll);

    // Built once per configuration; the motion below never rebuilds it.
    Widget sheet = Builder(builder: (context) => w.builder(context, scope));
    // The drag is a gesture, not a scroll: screen readers get the custom
    // actions below instead of the recognizer's scroll actions.
    final body = RawGestureDetector(
      gestures: _gestures,
      behavior: HitTestBehavior.opaque,
      excludeFromSemantics: true,
      child: sheet,
    );
    // Semantics: a dialog with the actions a gesture performs. Rebuilt when
    // the snap point or open state lands, never per frame.
    sheet = Reactive(
      builder: (context) {
        final open = c.open.value;
        c.snapPoint.value;
        c.resolved.value;
        final expand = c.expandTarget;
        final collapse = c.collapseTarget;
        return Semantics(
          container: true,
          role: SemanticsRole.dialog,
          scopesRoute: true,
          namesRoute: true,
          explicitChildNodes: true,
          label: w.semanticLabel,
          customSemanticsActions: {
            if (open && expand != null)
              CustomSemanticsAction(label: labels.expand): () => c.requestSnapPoint(
                expand,
                reason: SheetChangeReason.semanticAction,
                source: ChangeSource.accessibility,
              ),
            if (open && collapse != null)
              CustomSemanticsAction(label: labels.collapse): () => c.requestSnapPoint(
                collapse,
                reason: SheetChangeReason.semanticAction,
                source: ChangeSource.accessibility,
              ),
            if (open && c.dismissible.value)
              CustomSemanticsAction(label: labels.close): () =>
                  c.requestClose(reason: SheetChangeReason.semanticAction, source: ChangeSource.accessibility),
          },
          child: IgnorePointer(ignoring: !open, child: body),
        );
      },
      // The sheet widget is the same instance across these rebuilds.
    );
    sheet = TapRegion(
      groupId: w.tapRegionGroup ?? (w.trigger != null ? _group : null),
      consumeOutsideTaps: false,
      onTapOutside: w.closeOnOutsidePress
          ? (_) => c.requestClose(reason: SheetChangeReason.outsidePress, source: ChangeSource.mouse)
          : null,
      child: sheet,
    );
    if (_reduced) sheet = ReactiveOpacity(opacity: _fade, child: sheet);
    sheet = ReactiveTransform.translate(offset: _offsets[(edge, _reduced)]!, child: sheet);
    sheet = CustomSingleChildLayout(
      delegate: _SheetLayout(edge, _size.value, () => c.geometry.peek(), w.snapPoints, _measured, _relayout),
      child: sheet,
    );

    final scrim = w.scrim;
    final Widget stage = Stack(
      fit: StackFit.expand,
      children: [
        if (scrim != null)
          // Blocks the page below; the press itself is the sheet's outside tap.
          Listener(
            behavior: HitTestBehavior.opaque,
            child: ReactiveOpacity(
              opacity: c.dim,
              child: ColoredBox(color: scrim),
            ),
          ),
        sheet,
      ],
    );

    return PopScope<Object?>(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) c.requestClose(reason: SheetChangeReason.back, source: ChangeSource.system);
      },
      child: Shortcuts(
        shortcuts: const {SingleActivator(LogicalKeyboardKey.escape): DismissIntent()},
        child: Actions(
          actions: {
            DismissIntent: CallbackAction<DismissIntent>(
              onInvoke: (_) => c.requestClose(reason: SheetChangeReason.escapeKey, source: ChangeSource.keyboard),
            ),
          },
          child: FocusScope(
            node: _scope
              ..traversalEdgeBehavior = scrim != null
                  ? TraversalEdgeBehavior.closedLoop
                  : TraversalEdgeBehavior.parentScope,
            child: stage,
          ),
        ),
      ),
    );
  }
}

/// Lays the sheet out at its edge, fully hidden beyond it (the transform
/// brings it in by the extent), and reports the measurement.
///
/// The extent follows the measurement a frame late, so until the controller
/// has the new content size the sheet is placed by the difference: a sheet
/// that grew or shrank stays flush with its edge in the frame it changed in.
class _SheetLayout extends SingleChildLayoutDelegate {
  _SheetLayout(this.edge, this.size, this.measured, this.snapPoints, this.onMeasured, Listenable relayout)
    : super(relayout: relayout);
  final SheetEdge edge;

  /// The side sheet's width or the cap (infinite: the room).
  final Readable<double> size;

  /// The geometry the controller has.
  final SheetGeometry? Function() measured;
  final List<SnapPoint> snapPoints;
  final void Function(double container, double content) onMeasured;

  @override
  BoxConstraints getConstraintsForChild(BoxConstraints constraints) {
    final s = constraints.biggest;
    final container = edge.horizontal ? s.width : s.height;
    final room = math.max(0.0, container - 48);
    final cap = math.min(size.peek(), room);
    if (edge.horizontal) return BoxConstraints.tightFor(width: cap, height: s.height);
    // Fixed snap points size the sheet to the largest; `content` lets the
    // content decide, up to the cap.
    if (snapPoints.any((p) => p is SnapContent)) {
      return BoxConstraints(minWidth: s.width, maxWidth: s.width, maxHeight: cap);
    }
    final largest = resolveSnapPoints(snapPoints, container: container, content: cap).lastOrNull?.extent ?? cap;
    return BoxConstraints.tightFor(width: s.width, height: math.min(largest, cap));
  }

  @override
  Offset getPositionForChild(Size size, Size childSize) {
    final content = edge.horizontal ? childSize.width : childSize.height;
    onMeasured(edge.horizontal ? size.width : size.height, content);
    // Content-sized: the extent is the measured content, so a size the
    // controller has not seen yet shifts the sheet by the difference.
    final known = measured()?.content;
    final lag = known == null || !snapPoints.any((p) => p is SnapContent) ? 0.0 : content - known;
    return switch (edge) {
      SheetEdge.bottom => Offset(0, size.height - lag),
      SheetEdge.top => Offset(0, -childSize.height + lag),
      SheetEdge.right => Offset(size.width - lag, 0),
      SheetEdge.left => Offset(-childSize.width + lag, 0),
    };
  }

  @override
  bool shouldRelayout(_SheetLayout old) => old.edge != edge || old.size != size || !_same(old.snapPoints, snapPoints);

  static bool _same(List<SnapPoint> a, List<SnapPoint> b) =>
      a.length == b.length && [for (var i = 0; i < a.length; i++) a[i] == b[i]].every((x) => x);
}

/// Called with each user delta's split (the sheet's share, the list's share,
/// both in px toward a larger sheet): the spike's falsifier 3 records it.
@visibleForTesting
void Function(double sheet, double scroll)? debugHandoffSplit;

/// The sheet's list controller: one position, which splits each drag delta
/// between the sheet and the content.
class _HandoffScrollController extends ScrollController {
  _HandoffScrollController(this.sheet) : super(debugLabel: 'RawSheet list');
  final _RawSheetState sheet;

  @override
  ScrollPosition createScrollPosition(ScrollPhysics physics, ScrollContext context, ScrollPosition? oldPosition) =>
      _HandoffPosition(sheet: sheet, physics: physics, context: context, oldPosition: oldPosition);

  @override
  void attach(ScrollPosition position) {
    assert(
      positions.isEmpty,
      'A RawSheet scroll controller drives exactly one list: the one directly inside the sheet.',
    );
    super.attach(position);
  }
}

/// `DraggableScrollableSheet`'s mechanism with UI SDK's decision: a user
/// delta is split at the boundary, the sheet's share moves the sheet and the
/// rest goes through Flutter's own scroll physics. Programmatic scrolls
/// (keyboard, semantics, `ensureVisible`, the wheel) never reach here.
class _HandoffPosition extends ScrollPositionWithSingleContext {
  _HandoffPosition({required this.sheet, required super.physics, required super.context, super.oldPosition});

  final _RawSheetState sheet;

  /// This gesture moved (or caught) the sheet: its end is the sheet's release.
  bool _sheetInGesture = false;

  /// The last delta's owner: the release velocity goes to it.
  bool _lastSheet = false;

  SheetController get _c => sheet._controller;

  bool get _aligned => axis == sheet._edge.axis && _c.open.peek();

  /// +1 or -1: sheet growth per unit of user offset (applyUserOffset's delta).
  double get _k => -(axisDirectionIsReversed(axisDirection) ? -1.0 : 1.0) * sheet._edge._sign;

  /// How far the content can move toward its end that a shrinking drag
  /// approaches, and whether it is already past it.
  double get _roomTowardShrinkEnd => _k < 0 ? pixels - minScrollExtent : maxScrollExtent - pixels;

  @override
  void applyUserOffset(double delta) {
    if (!_aligned || delta == 0) {
      super.applyUserOffset(delta);
      return;
    }
    final k = _k;
    final grow = delta * k;
    var toSheet = 0.0, toScroll = 0.0;
    if (grow > 0) {
      if (_roomTowardShrinkEnd < 0) {
        // Overscrolled at the start (a bounce): the content comes back first.
        toScroll = grow;
      } else {
        final room = _c.options.expandOnScroll ? math.max(0.0, _c.largestExtent - _c.currentExtent) : 0.0;
        final take = math.min(grow, room);
        if (take > 0) {
          toSheet = _c.takeDelta(take);
          _sheetInGesture = true;
        }
        toScroll = grow - toSheet;
      }
    } else {
      final shrink = -grow;
      final room = math.max(0.0, _roomTowardShrinkEnd);
      final scrollPart = math.min(shrink, room);
      toScroll = -scrollPart;
      final sheetPart = shrink - scrollPart;
      if (sheetPart > 0) {
        toSheet = -sheetPart;
        _c.takeDelta(-sheetPart);
        _sheetInGesture = true;
      }
    }
    if (toScroll != 0) super.applyUserOffset(toScroll / k);
    // The release velocity goes to whoever took the later part of the
    // update: growing, the sheet fills first and the list follows;
    // shrinking, the list empties first and the sheet follows.
    _lastSheet = grow > 0 ? toScroll == 0 && toSheet != 0 : toSheet != 0;
    debugHandoffSplit?.call(toSheet, toScroll);
  }

  @override
  ScrollHoldController hold(VoidCallback holdCancelCallback) {
    // A new pointer stops the sheet's settle at once.
    if (_aligned && _c.moving.peek()) {
      _c.grab();
      _sheetInGesture = true;
    }
    return super.hold(holdCancelCallback);
  }

  @override
  void goBallistic(double velocity) {
    if (!_sheetInGesture) {
      super.goBallistic(velocity);
      return;
    }
    _sheetInGesture = false;
    final toSheet = _lastSheet;
    _lastSheet = false;
    // Scroll-coordinate velocity → the finger's, along the sheet's axis
    // toward its edge (px/s).
    final finger = -velocity * (axisDirectionIsReversed(axisDirection) ? -1.0 : 1.0) * sheet._edge._sign;
    _c.dragEnd(toSheet ? finger : 0, source: ChangeSource.touch);
    super.goBallistic(toSheet ? 0 : velocity);
  }
}
