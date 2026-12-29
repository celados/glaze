import 'package:rill/rill.dart';

import 'agent.dart';
import 'change.dart';
import 'physics.dart';
import 'sheet_machine.dart';
import 'snap_points.dart';
import 'spring.dart';

/// Why a sheet's open state or snap point changed.
enum SheetChangeReason implements ChangeReason {
  /// A drag or fling released.
  drag('swipe', dismissal: true),

  /// Escape.
  escapeKey('escape-key', dismissal: true),

  /// A press outside the sheet.
  outsidePress('outside-press', dismissal: true),

  /// The system back gesture or button.
  back('back', dismissal: true),

  /// A close part (a button inside the sheet).
  closePress('close-press', dismissal: false),

  /// A trigger outside the sheet that opens or toggles it.
  triggerPress('trigger-press', dismissal: false),

  /// A screen reader's custom action (expand, collapse, close).
  semanticAction('semantic-action', dismissal: false),

  /// An agent's call.
  agent('agent', dismissal: false);

  const SheetChangeReason(this.vocabulary, {required bool dismissal}) : isDismissal = dismissal;

  @override
  final String vocabulary;

  /// A user dismissal: refused (nudged) when the sheet is not dismissible.
  @override
  final bool isDismissal;
}

/// A time-defined curve for state transitions (`GlazeSpring`, the exit
/// tween), handed in by the Flutter layer: [progress] maps 0..1 of
/// [durationMs] to 0..1 of the travel.
final class SheetCurve {
  const SheetCurve(this.durationMs, this.progress);
  final double durationMs;
  final double Function(double t) progress;
}

/// The sheet's configuration. The raw widget owns the [Readable] that
/// carries it.
final class SheetOptions {
  const SheetOptions({
    this.snapPoints = const [SnapPoint.content],
    this.dismissible = true,
    this.expandOnScroll = true,
    this.physics = SheetPhysics.ios,
    required this.enter,
    required this.exit,
    this.reducedMotion = false,
  });

  /// Where it can rest, ascending.
  final List<SnapPoint> snapPoints;

  /// Whether a swipe, Escape, an outside press or back can close it.
  final bool dismissible;
  final bool expandOnScroll;
  final SheetPhysics physics;

  /// Opening and programmatic snap point changes.
  final SheetCurve enter;

  /// Closing without a gesture.
  final SheetCurve exit;

  /// A released drag lands at once; transitions still run (the Flutter layer
  /// shows them as a fade in place).
  final bool reducedMotion;

  @override
  bool operator ==(Object other) =>
      other is SheetOptions &&
      _sameList(other.snapPoints, snapPoints) &&
      other.dismissible == dismissible &&
      other.expandOnScroll == expandOnScroll &&
      identical(other.physics, physics) &&
      identical(other.enter, enter) &&
      identical(other.exit, exit) &&
      other.reducedMotion == reducedMotion;

  @override
  int get hashCode => Object.hash(Object.hashAll(snapPoints), dismissible, reducedMotion);
}

bool _sameList(List<SnapPoint> a, List<SnapPoint> b) {
  if (a.length != b.length) return false;
  for (var i = 0; i < a.length; i++) {
    if (a[i] != b[i]) return false;
  }
  return true;
}

/// The layout the sheet was measured in: the container along the sheet's
/// axis and the sheet's own size, in px.
typedef SheetGeometry = ({double container, double content});

/// A time-defined travel (open, close, a programmatic snap).
final class _Transition {
  _Transition(this.from, this.to, this.targetIndex, this.start, this.curve);
  final double from, to;
  final int targetIndex;
  final double start;
  final SheetCurve curve;
}

/// The sheet's behavior: open state and snap point (the app's controlled readables or its own signals), the
/// per-frame extent as a plain signal, UI SDK's sheet machine for gestures,
/// and the change funnel for what a gesture, a key, back or an agent asks.
///
/// Pure Dart: the Flutter layer feeds it pointer and scroll input (velocities
/// in px/s), calls [frame] from a ticker while [moving] is true, and follows
/// [open] / [snapPoint] with `ReactiveState.watch`, calling [followOpen] and
/// [followSnapPoint].
final class SheetController {
  /// [open] and [snapPoint] are the app's controlled state: read, never
  /// written (a change is asked through [onOpenChange] / [onSnapPointChange]
  /// and the app writes its own source). Omitted, the controller owns them
  /// (starting at [defaultOpen] / [defaultSnapPoint]) and writes them itself.
  SheetController({
    required Readable<SheetOptions> options,
    required double Function() now,
    Readable<bool>? open,
    bool defaultOpen = false,
    Readable<SnapPoint>? snapPoint,
    SnapPoint? defaultSnapPoint,
  }) : this._(
         options,
         now,
         open,
         open == null ? signal(defaultOpen, name: 'sheet.open') : null,
         snapPoint,
         snapPoint == null
             ? signal(defaultSnapPoint ?? options.peek().snapPoints.first, name: 'sheet.snapPoint')
             : null,
       );

  SheetController._(
    this._options,
    this.now,
    Readable<bool>? open,
    Signal<bool>? ownOpen,
    Readable<SnapPoint>? snapPoint,
    Signal<SnapPoint>? ownSnap,
  ) : open = open ?? ownOpen!,
      snapPoint = snapPoint ?? ownSnap!,
      _openFunnel = open == null
          ? ChangeFunnel<bool, SheetChangeReason>(ownOpen!)
          : ChangeFunnel<bool, SheetChangeReason>.controlled(open),
      _snapFunnel = snapPoint == null
          ? ChangeFunnel<SnapPoint, SheetChangeReason>(ownSnap!)
          : ChangeFunnel<SnapPoint, SheetChangeReason>.controlled(snapPoint) {
    resolved = computed(() {
      final g = _geometry.value;
      if (g == null) return const <ResolvedSnapPoint>[];
      return resolveSnapPoints(_options.value.snapPoints, container: g.container, content: g.content);
    }, name: 'sheet.resolved');
    extent = computed(() {
      final moving = _motion.value;
      if (moving != null) return moving;
      final rest = _rest.value;
      if (rest == null) return 0.0;
      final snaps = resolved.value;
      // At rest on a snap point: its extent under the current geometry and
      // configuration, so a resize or new snap points move it in the same
      // frame without a write.
      var i = findSnapIndex(snaps, rest);
      if (i < 0) i = findSnapIndex(snaps, this.snapPoint.value);
      if (i < 0 && snaps.isNotEmpty) i = 0;
      return i < 0 ? 0.0 : snaps[i].extent;
    }, name: 'sheet.extent');
    present = computed(() => this.open.value || extent.value > 0.5, name: 'sheet.present');
    dim = computed(() {
      final snaps = resolved.value;
      if (snaps.isEmpty) return 0.0;
      return (extent.value / snaps.first.extent).clamp(0.0, 1.0);
    }, name: 'sheet.dim');
    detentIndex = computed(() => findSnapIndex(resolved.value, this.snapPoint.value), name: 'sheet.detentIndex');
  }

  final Readable<SheetOptions> _options;

  /// The input clock, in ms.
  final double Function() now;

  /// The open state: the app's `open` (read, never written) or the controller's own.
  /// A write from the app to its source is a programmatic change.
  final Readable<bool> open;

  /// The target snap point: the app's `snapPoint` (read, never written) or the
  /// controller's own.
  final Readable<SnapPoint> snapPoint;

  /// What an agent may do with a sheet (behavior-layer.md §9). `snapTo`
  /// takes the snap point's index in the configured list (0 the smallest).
  static final agentActions = <AgentAction<SheetController>>[
    AgentAction(
      id: 'open',
      label: 'Open',
      enabled: (c) => !c.open.peek(),
      invoke: (c, call) => c.requestOpen(reason: _reasonOf(call), source: call.source),
    ),
    AgentAction(
      id: 'close',
      label: 'Close',
      enabled: (c) => c.open.peek(),
      invoke: (c, call) => c.requestClose(reason: _reasonOf(call), source: call.source),
    ),
    AgentAction(
      id: 'snapTo',
      label: 'Snap to',
      arguments: const [AgentArgument('index', description: 'The snap point by position in snapPoints, 0 first.')],
      enabled: (c) => c.open.peek(),
      invoke: (c, call) {
        final points = c.options.snapPoints;
        final i = call.arg<int>('index');
        if (i < 0 || i >= points.length) throw AgentCallError('index $i is outside 0..${points.length - 1}');
        return c.requestSnapPoint(points[i], reason: _reasonOf(call), source: call.source);
      },
    ),
  ];

  static SheetChangeReason _reasonOf(AgentCall call) =>
      call.source == ChangeSource.agent ? SheetChangeReason.agent : SheetChangeReason.semanticAction;

  /// What a user or agent change asks, before it lands.
  GlazeChangeCallback<bool, SheetChangeReason>? get onOpenChange => _openFunnel.onChange;
  set onOpenChange(GlazeChangeCallback<bool, SheetChangeReason>? callback) => _openFunnel.onChange = callback;
  GlazeChangeCallback<SnapPoint, SheetChangeReason>? get onSnapPointChange => _snapFunnel.onChange;
  set onSnapPointChange(GlazeChangeCallback<SnapPoint, SheetChangeReason>? callback) => _snapFunnel.onChange = callback;

  final ChangeFunnel<bool, SheetChangeReason> _openFunnel;
  final ChangeFunnel<SnapPoint, SheetChangeReason> _snapFunnel;
  // The motion: the extent while the sheet travels, settles or follows a
  // finger, null at rest. At rest the extent is derived from [_rest].
  final _motion = signal<double?>(null, name: 'sheet.motion');
  // The snap point the sheet rests on, null when closed (or in motion).
  final _rest = signal<SnapPoint?>(null, name: 'sheet.rest');
  final _geometry = signal<SheetGeometry?>(null, name: 'sheet.geometry');
  final _moving = signal(false, name: 'sheet.moving');

  SheetState _machine = initialState(0, -1);
  _Transition? _transition;
  bool _openPending = false;

  /// The sheet's shown extent from its edge, in px: the per-frame value,
  /// read only by the render layer. In motion it is the motion's; at rest it
  /// is derived from the resting snap point and the measurement.
  late final Readable<double> extent;

  /// Whether a settle or a transition runs: the Flutter layer ticks [frame].
  Readable<bool> get moving => _moving;

  /// The snap points resolved against the last measurement, ascending.
  late final Readable<List<ResolvedSnapPoint>> resolved;

  /// Open, or still on screen while it leaves.
  late final Readable<bool> present;

  /// 0 closed, 1 at the smallest snap point and above: the scrim's amount.
  late final Readable<double> dim;

  /// The index of [snapPoint] among [resolved], -1 before measurement.
  late final Readable<int> detentIndex;

  /// Whether the machine is in a drag (the sheet follows a finger).
  bool get isDragging => _machine is SheetDragging;

  SheetOptions get options => _options.peek();

  /// Whether a user dismissal may close it (reactive, from the options).
  late final Readable<bool> dismissible = computed(() => _options.value.dismissible, name: 'sheet.dismissible');

  // ---------------------------------------------------------------- geometry

  /// The layout measured the sheet. From a post-frame callback: a value
  /// measured at layout cannot drive the frame it was measured in. A sheet at
  /// rest follows through [extent]'s derivation; only the machine's own
  /// record is brought along here.
  /// The last measured geometry (null before the first layout).
  Readable<SheetGeometry?> get geometry => _geometry;

  void measure(SheetGeometry geometry) {
    final previous = _geometry.peek();
    if (previous == geometry) return;
    _geometry.value = geometry;
    final snaps = resolved.peek();
    if (snaps.isEmpty) return;
    if (_openPending) {
      _openPending = false;
      followOpen(true);
      return;
    }
    _syncRest();
  }

  // The machine records where the sheet rests in px: at rest, bring it to
  // the derived extent (snap points or the geometry changed).
  void _syncRest() {
    final m = _machine;
    final rest = _rest.peek();
    if (m is! SheetIdle || rest == null || _transition != null) return;
    final snaps = resolved.peek();
    final i = findSnapIndex(snaps, rest);
    if (i >= 0) _machine = initialState(snaps[i].extent, i);
  }

  SheetConfig? _config() {
    final g = _geometry.peek();
    final snaps = resolved.peek();
    if (g == null || snaps.isEmpty) return null;
    final o = _options.peek();
    return SheetConfig(
      snapPoints: [for (final s in snaps) (id: s.id, extent: s.extent)],
      dimension: g.container,
      dismissible: o.dismissible,
      expandOnScroll: o.expandOnScroll,
      // The gesture arena already applied the slop.
      physics: o.physics.copyWith(touchSlop: 0, mouseSlop: 0),
    );
  }

  // ------------------------------------------------------------------ input

  /// A pointer went down on the sheet: a settling sheet stops where it is
  /// (the ticker stops; the machine continues from the live position).
  void grab() {
    final config = _config();
    if (config == null) return;
    if (!_interruptTransition()) return;
    if (_machine is SheetSettling) {
      _virtualY = 0;
      _dispatch(SheetDown(time: now(), x: 0, y: 0, pointer: SheetPointer.touch), config);
    }
  }

  /// A drag starts at [y] along the sheet's axis (growing toward its edge).
  /// Catches a settling sheet where it is.
  void dragStart(double y, {SheetPointer pointer = SheetPointer.touch}) {
    final config = _config();
    if (config == null) return;
    if (!_interruptTransition()) return;
    final m = _machine;
    if (m is SheetDragging) {
      // Caught at the pointer's down: follow from where the arena accepted it.
      _machine = startDragging(m, y);
      return;
    }
    _dispatch(SheetDown(time: now(), x: 0, y: y, pointer: pointer), config);
    // The arena already passed its slop: the first move starts the drag.
    if (_machine is SheetPending) _dispatch(SheetMove(time: now(), x: 0, y: y), config);
  }

  /// The finger is at [y].
  void dragUpdate(double y) {
    final config = _config();
    if (config == null || _machine is! SheetDragging) return;
    _dispatch(SheetMove(time: now(), x: 0, y: y), config);
  }

  /// The finger lifted at [velocity] px/s along y (toward the edge positive).
  void dragEnd(double velocity, {required ChangeSource source}) {
    final config = _config();
    if (config == null) return;
    if (_machine is SheetPending) _machine = initialState(_machine.extent, _machine.restingIndex);
    if (_machine is! SheetDragging) return;
    // Glaze carries px/s; the ported machine takes px/ms.
    _dispatch(
      SheetUp(time: now(), velocity: velocity / 1000),
      config,
      source: source,
    );
  }

  /// The y the scroll hand-off drives: a virtual finger, so the machine sees
  /// one drag whose deltas are the sheet's share of the scroll's.
  double _virtualY = 0;

  /// Moves the sheet by the sheet's share of a scroll delta: [delta] px
  /// toward more extent. Returns what it took.
  double takeDelta(double delta) {
    if (delta == 0) return 0;
    final config = _config();
    if (config == null) return 0;
    if (_machine is! SheetDragging) {
      _virtualY = 0;
      dragStart(_virtualY);
      if (_machine is! SheetDragging) return 0;
    }
    final before = _machine.extent;
    _virtualY -= delta;
    dragUpdate(_virtualY);
    return _machine.extent - before;
  }

  /// The largest resolved extent, or 0 before measurement.
  double get largestExtent {
    final snaps = resolved.peek();
    return snaps.isEmpty ? 0 : snaps.last.extent;
  }

  /// The shown extent now.
  double get currentExtent {
    _syncRest();
    return _machine is SheetSettling ? extent.peek() : _machine.extent;
  }

  // --------------------------------------------------------------- requests

  /// Close, as a user or agent asks. A dismissal on a sheet that is not
  /// dismissible, or one the callback cancels, nudges instead.
  ChangeOutcome requestClose({required SheetChangeReason reason, required ChangeSource source}) {
    if (!open.peek()) return ChangeOutcome.unchanged;
    if (reason.isDismissal && !options.dismissible) {
      _nudge();
      return ChangeOutcome.canceled;
    }
    final outcome = _requestOpen(false, reason: reason, source: source);
    if (!open.peek() && outcome != ChangeOutcome.superseded) return outcome;
    // Still open: canceled, overridden, or asked of a read-only open the app
    // has not followed (yet).
    if (outcome == ChangeOutcome.canceled ||
        outcome == ChangeOutcome.overridden ||
        outcome == ChangeOutcome.committed) {
      _nudge();
    }
    return outcome;
  }

  /// Open, as a user or agent asks.
  ChangeOutcome requestOpen({required SheetChangeReason reason, required ChangeSource source}) =>
      _requestOpen(true, reason: reason, source: source);

  ChangeOutcome _requestOpen(bool next, {required SheetChangeReason reason, required ChangeSource source}) =>
      _openFunnel.request(next, reason: reason, source: source);

  /// Move to [point] (an agent's `snapTo`, a screen reader's expand).
  ChangeOutcome requestSnapPoint(SnapPoint point, {required SheetChangeReason reason, required ChangeSource source}) {
    final outcome = _requestSnap(point, reason: reason, source: source);
    // A write that did not happen (a read-only snap point the app has not
    // followed) settles back like a refusal.
    if (outcome != ChangeOutcome.committed || snapPoint.peek() != point) settleTo(snapPoint.peek());
    return outcome;
  }

  ChangeOutcome _requestSnap(SnapPoint point, {required SheetChangeReason reason, required ChangeSource source}) =>
      _snapFunnel.request(point, reason: reason, source: source);

  /// The next larger snap point, or null at the largest.
  SnapPoint? get expandTarget {
    final snaps = resolved.peek();
    final i = findSnapIndex(snaps, snapPoint.peek());
    return i >= 0 && i + 1 < snaps.length ? snaps[i + 1].point : null;
  }

  /// The next smaller snap point, or null at the smallest.
  SnapPoint? get collapseTarget {
    final snaps = resolved.peek();
    final i = findSnapIndex(snaps, snapPoint.peek());
    return i > 0 ? snaps[i - 1].point : null;
  }

  // -------------------------------------------------------------- following

  /// The Flutter layer's `watch` on [open]: travel in or out. Does nothing
  /// when the motion already heads there (a drag dismissal).
  void followOpen(bool isOpen) {
    final snaps = resolved.peek();
    if (isOpen) {
      if (snaps.isEmpty) {
        _openPending = true;
        return;
      }
      final m = _machine;
      final t = _transition;
      if (t != null && t.targetIndex >= 0) return;
      if (m is SheetSettling && m.targetIndex >= 0) return;
      if (m is SheetIdle && m.restingIndex >= 0 && t == null) return;
      if (m is SheetDragging) return;
      final index = findSnapIndex(snaps, snapPoint.peek());
      _travel(index >= 0 ? index : 0, options.enter);
      return;
    }
    _openPending = false;
    final m = _machine;
    final t = _transition;
    if (t != null && t.targetIndex < 0) return;
    if (m is SheetSettling && m.targetIndex < 0) return;
    if (extent.peek() <= 0.5 && t == null && m is! SheetSettling) {
      _land(0, -1);
      return;
    }
    _travel(-1, options.exit);
  }

  /// The Flutter layer's `watch` on [snapPoint]: travel to it unless the
  /// motion already heads there.
  void followSnapPoint(SnapPoint point) {
    if (!open.peek()) return;
    final snaps = resolved.peek();
    final index = findSnapIndex(snaps, point);
    if (index < 0) return;
    final m = _machine;
    final t = _transition;
    if (t != null && t.targetIndex == index) return;
    if (m is SheetSettling && m.targetIndex == index) return;
    if (m is SheetDragging) return;
    if (m is SheetIdle && m.restingIndex == index && t == null) return;
    _travel(index, options.enter);
  }

  /// Settle back on [point] from the live motion (the velocity spring): the
  /// visual reaction to a request that wrote nothing.
  void settleTo(SnapPoint point) {
    final config = _config();
    if (config == null) return;
    final index = findSnapIndex(resolved.peek(), point);
    if (index < 0) return;
    _interruptTransition();
    if (_machine is SheetDragging) {
      _machine = initialState(_machine.extent, _machine.restingIndex);
    }
    _dispatch(SheetSnapTo(time: now(), id: config.snapPoints[index].id, reason: SheetSnapReason.imperative), config);
  }

  void _nudge() {
    final config = _config();
    if (config == null) return;
    _interruptTransition();
    final m = _machine;
    if (m is SheetIdle) {
      _dispatch(SheetNudge(time: now()), config);
    } else {
      final index = findSnapIndex(resolved.peek(), snapPoint.peek());
      if (index >= 0) {
        _dispatch(
          SheetSnapTo(time: now(), id: config.snapPoints[index].id, reason: SheetSnapReason.imperative),
          config,
        );
      }
    }
  }

  // ----------------------------------------------------------------- motion

  void _travel(int targetIndex, SheetCurve curve) {
    final snaps = resolved.peek();
    final to = targetIndex < 0 ? 0.0 : snaps[targetIndex].extent;
    final from = currentExtent;
    final m = _machine;
    _machine = initialState(from, m.restingIndex);
    // Reduced motion still runs the time-defined travel: the Flutter layer
    // shows it as a fade in place (it drops the travel, keeps the fade).
    if (curve.durationMs <= 0) {
      _transition = null;
      _land(to, targetIndex);
      return;
    }
    _transition = _Transition(from, to, targetIndex, now(), curve);
    _moving.value = true;
  }

  /// Stops a running transition where it is. False when a closing one runs
  /// (a grab does not catch a sheet that leaves).
  bool _interruptTransition() {
    final t = _transition;
    if (t == null) return true;
    if (t.targetIndex < 0) return false;
    _transition = null;
    final at = extent.peek();
    _machine = initialState(at, t.targetIndex);
    _motion.value = at;
    _moving.value = _machine is SheetSettling;
    return true;
  }

  // The motion ends on snap point [index] (-1: closed): the extent is
  // derived from it from now on.
  void _land(double at, int index) {
    _machine = initialState(at, index);
    final snaps = resolved.peek();
    batch(() {
      _rest.value = index >= 0 && index < snaps.length ? snaps[index].point : null;
      _motion.value = null;
      _moving.value = false;
    });
  }

  SheetSettling? _settling;
  SpringSolution? _solver;
  double _settleEnd = 0;

  /// One frame of a settle or transition. From the Flutter layer's ticker.
  void frame() {
    final time = now();
    final t = _transition;
    if (t != null) {
      final p = t.curve.durationMs <= 0 ? 1.0 : (time - t.start) / t.curve.durationMs;
      if (p >= 1) {
        _transition = null;
        _land(t.to, t.targetIndex);
        return;
      }
      _motion.value = t.from + (t.to - t.from) * t.curve.progress(p);
      return;
    }
    final m = _machine;
    if (m is! SheetSettling) {
      _moving.value = false;
      return;
    }
    if (!identical(_settling, m)) {
      _settling = m;
      _solver = solveSpring(m.response, m.dampingRatio, m.from - m.to, m.velocity);
      _settleEnd = settleTime(_solver!);
    }
    final solver = _solver!;
    final elapsed = time - m.startTime;
    if (elapsed >= _settleEnd) {
      _land(m.to, m.targetIndex);
      _machine = next(m, const SheetSettled(), _config()!).state;
      return;
    }
    _motion.value = m.to + solver.position(elapsed);
  }

  /// Runs [event] through the machine and executes its effects.
  void _dispatch(SheetEvent event, SheetConfig config, {ChangeSource source = ChangeSource.programmatic}) {
    final step = next(_machine, event, config);
    _machine = step.state;
    var dismissed = false;
    String? snappedTo;
    for (final effect in step.effects) {
      switch (effect) {
        case MoveEffect(:final extent):
          _transition = null;
          _motion.value = extent;
          _moving.value = false;
        case SettleEffect(:final to):
          if (options.reducedMotion) {
            // Lands at once; the machine still records where.
            final s = _machine as SheetSettling;
            _land(to, s.targetIndex);
          } else {
            _moving.value = true;
          }
        case SnapEffect(:final id, :final reason):
          if (reason == SheetSnapReason.swipe) snappedTo = id;
        case DismissEffect(:final reason):
          if (reason == SheetSnapReason.swipe) dismissed = true;
        case AttemptDismissEffect():
          break;
      }
    }
    // The semantic change at the end of a gesture, through the funnel. The
    // motion already heads there; a request that writes nothing settles back.
    if (dismissed) {
      final outcome = _requestOpen(false, reason: SheetChangeReason.drag, source: source);
      if (open.peek()) {
        final back = outcome == ChangeOutcome.superseded ? null : snapPoint.peek();
        if (back != null) settleTo(back);
      }
    } else if (snappedTo != null) {
      final snaps = resolved.peek();
      final index = snaps.indexWhere((s) => s.id == snappedTo);
      if (index >= 0) {
        final outcome = _requestSnap(snaps[index].point, reason: SheetChangeReason.drag, source: source);
        if (outcome == ChangeOutcome.canceled ||
            outcome == ChangeOutcome.overridden ||
            snapPoint.peek() != snaps[index].point) {
          settleTo(snapPoint.peek());
        }
      }
    }
  }
}
