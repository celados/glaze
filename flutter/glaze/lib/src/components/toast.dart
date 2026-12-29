// ignore_for_file: prefer_initializing_formals -- the render object takes named args and stores private fields
import 'dart:async';
import 'dart:math' as math;

import 'package:clock/clock.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../behavior/agent.dart';
import '../behavior/change.dart';
import '../behavior/toast.dart';
import '../foundation/readable.dart';
import '../foundation/interaction.dart';
import '../raw/agent.dart';
import '../foundation/surface.dart';
import '../icons/icon.dart';
import '../motion/motion.dart';
import '../theme/text.dart';
import '../theme/theme.dart';
import '../tokens/tokens.g.dart';
import 'button.dart';
import 'spinner.dart';

// The Fluid toast stack on UI SDK's Toast (docs/components/toast.md) with
// Glaze's look (src/components/toast.tsx, src/stylex/toast.ts,
// src/styles/toast.stylex.ts). One queue (the [GlazeToaster]) feeds one
// region ([GlazeToastRegion]); the region owns the stack's layout, the pauses
// and the keyboard, each toast owns its timer.

/// The kind of a toast (UI SDK `ToastType`, `toast.success` ... `toast.loading`).
///
/// It picks the status glyph (`StatusGlyph`, a filled shape with the mark cut
/// out in the page color) and its color; [ToastType.loading] shows the spinner
/// and keeps the toast open until it is updated or dismissed. Errors are
/// announced assertively (`alert`), the others politely (`status`).
typedef GlazeToastType = ToastType;

/// A toast's action button (UI SDK `ToastActionData`): "Undo". See [ToastAction].
typedef GlazeToastAction = ToastAction;

/// A toast's cancel button (UI SDK `cancel`). See [ToastCancel].
typedef GlazeToastCancel = ToastCancel;

/// One toast's content. See [ToastData].
typedef GlazeToastData = ToastData;

/// A toast in the queue. See [ToastItem].
typedef GlazeToastItem = ToastItem;

/// The toast queue (UI SDK `createToaster()`): add, update and dismiss toasts
/// from anywhere, no widget needed; a [ToasterController] with the
/// widget-side lookup ([of]).
///
/// Create one outside `build` (app state, or a `State.initState`), give it to
/// a [GlazeToastRegion], and call [show] from callbacks. The list of toasts is
/// a rill signal, so it must not be written during `build`, layout or paint:
/// a notice raised while building is deferred (`scheduleMicrotask`) by the
/// caller. In an app, a notice is a rill `Events` and the shell's `EventListener`
/// calls [show].
///
/// Every close (a timeout, a swipe, Escape, a button, [dismiss]) asks the
/// toast's `onDismiss` first, with the reason ([ToastDismissReason]); it may
/// cancel and the toast stays.
class GlazeToaster {
  /// [duration] is how long a toast stays unless it sets its own (UI SDK: 5 s).
  GlazeToaster({Duration duration = const Duration(seconds: 5)}) : controller = ToasterController(duration: duration);

  /// `duration: Infinity`: a toast that stays until it is dismissed.
  static const forever = ToasterController.forever;

  /// The behavior: the queue, its funnel and the agent actions.
  final ToasterController controller;

  /// The default time a toast stays.
  Duration get duration => controller.duration;

  /// The queue, newest first. A region shows the first `maxVisible`; the rest
  /// wait and their timers start when they show.
  Readable<List<ToastItem>> get toasts => controller.toasts;

  /// The toaster of the nearest [GlazeToastRegion]; null when there is none.
  static GlazeToaster? maybeOf(BuildContext context) => context.getInheritedWidgetOfExactType<_ToasterScope>()?.toaster;

  /// The toaster of the nearest [GlazeToastRegion].
  static GlazeToaster of(BuildContext context) =>
      maybeOf(context) ?? (throw FlutterError('GlazeToaster.of: no GlazeToastRegion above this context.'));

  /// Adds a toast and returns its id (UI SDK `toast(title, options)`). With an
  /// [id] that is already in the queue, that toast is updated in place instead.
  /// [onDismiss] is asked before the toast closes (`next` is false), with why;
  /// `details.cancel()` keeps it.
  String show(
    String title, {
    String? description,
    ToastType type = ToastType.normal,
    ToastAction? action,
    ToastCancel? cancel,
    Duration? duration,
    bool dismissible = true,
    String? id,
    GlazeChangeCallback<bool, ToastDismissReason>? onDismiss,
  }) => controller.show(
    title,
    description: description,
    type: type,
    action: action,
    cancel: cancel,
    duration: duration,
    dismissible: dismissible,
    id: id,
    onDismiss: onDismiss,
  );

  /// [show] with [ToastType.success].
  String success(String title, {String? description, ToastAction? action, Duration? duration, String? id}) =>
      show(title, description: description, type: ToastType.success, action: action, duration: duration, id: id);

  /// [show] with [ToastType.info].
  String info(String title, {String? description, ToastAction? action, Duration? duration, String? id}) =>
      show(title, description: description, type: ToastType.info, action: action, duration: duration, id: id);

  /// [show] with [ToastType.warning].
  String warning(String title, {String? description, ToastAction? action, Duration? duration, String? id}) =>
      show(title, description: description, type: ToastType.warning, action: action, duration: duration, id: id);

  /// [show] with [ToastType.error].
  String error(String title, {String? description, ToastAction? action, Duration? duration, String? id}) =>
      show(title, description: description, type: ToastType.error, action: action, duration: duration, id: id);

  /// [show] with [ToastType.loading]: stays until updated or dismissed.
  String loading(String title, {String? description, String? id}) =>
      show(title, description: description, type: ToastType.loading, id: id);

  /// Changes a toast in place (UI SDK `toast.update`); only the arguments
  /// given change. Returns whether the toast was still in the queue. A
  /// changed type or duration restarts its timer.
  bool update(
    String id, {
    String? title,
    String? description,
    ToastType? type,
    ToastAction? action,
    ToastCancel? cancel,
    Duration? duration,
  }) => controller.update(
    id,
    title: title,
    description: description,
    type: type,
    action: action,
    cancel: cancel,
    duration: duration,
  );

  /// Closes the toast with [id], or every toast without one (UI SDK
  /// `toast.dismiss`), through each toast's `onDismiss` (reason
  /// [ToastDismissReason.imperative]). Returns whether anything closed.
  bool dismiss([String? id]) => controller.dismiss(id);

  /// A loading toast that becomes a success or an error when [future]
  /// settles (UI SDK `toast.promise`). A toast dismissed while loading stays
  /// closed. Returns [future].
  Future<T> promise<T>(
    Future<T> future, {
    required String loading,
    required String Function(T result) success,
    required String Function(Object error) error,
  }) => controller.promise(future, loading: loading, success: success, error: error);
}

class _ToasterScope extends InheritedWidget {
  const _ToasterScope({required this.toaster, required super.child});
  final GlazeToaster toaster;
  @override
  bool updateShouldNotify(_ToasterScope old) => old.toaster != toaster;
}

/// Where toasts show (UI SDK `ToastRegion`, Glaze's `ToastRegion`): place it
/// once near the app's root, around the app, or once per toaster.
///
/// Each toast is a raised card (surface level 3, shadow 3) with its status
/// glyph (a spinner while loading), title, description, action, cancel and an
/// optional close button. The newest sits in front and the ones behind peek
/// out by 10px, each 5% smaller; while the pointer or focus is in the stack, or
/// [expanded] is true, it fans out and each toast moves past the ones in front.
/// The newest enters from its edge on the `slow` spring and a closing toast
/// fades out in `slow.exit`; with reduced motion nothing travels.
///
/// Behavior from UI SDK: timers pause while the pointer or focus is in the
/// stack and while the app is hidden or inactive (the remaining time is kept);
/// at most [maxVisible] toasts show, the rest wait; F6 ([shortcut]) focuses the
/// newest toast and again returns focus; Escape closes the focused toast; each
/// toast is a live region (a polite live region, `alert` for errors).
///
/// Swiping: a toast drags toward the stack's edge and, unless the stack is
/// centered, toward its aligned side (UI SDK `swipeDirections`); it follows
/// the finger freely that way and resists the other (the sheet's rubber
/// band), moving as a render-driven offset with no rebuild per frame. A
/// release past 40px, or a quick flick, asks `onDismiss` with reason
/// [ToastDismissReason.swipe] and the toast flies out; canceled or short, it
/// springs back. The toast's timer holds while it is dragged. A toast that is
/// not [GlazeToastData.dismissible] does not swipe.
///
/// Screen readers get a Dismiss action on each dismissible toast
/// ([closeLabel], else "Dismiss"). With an agent session on, the region's
/// toaster registers `dismiss(id)` and `dismissAll` ([ToasterController.agentActions]).
///
/// Not ported: `pendingAnnouncement`, `priority`, `confirm()` / `OverlayHost`.
class GlazeToastRegion extends StatefulWidget {
  const GlazeToastRegion({
    super.key,
    required this.toaster,
    this.child,
    this.side = GlazeToastSide.bottom,
    this.align = GlazeToastAlign.end,
    this.maxVisible = 3,
    this.expanded,
    this.closeLabel,
    this.semanticLabel = 'Notifications',
    this.shortcut = const SingleActivator(LogicalKeyboardKey.f6),
    this.level = 3,
  });

  /// The queue this region shows.
  final GlazeToaster toaster;

  /// The app; the region draws over it. Omitted, the region fills the space
  /// it is given.
  final Widget? child;

  /// The edge the stack sits on (web `side`, default bottom).
  final GlazeToastSide side;

  /// Where along the edge (web `align`, default end); start and end follow the
  /// text direction.
  final GlazeToastAlign align;

  /// How many toasts show at once (UI SDK `maxVisible`, 3).
  final int maxVisible;

  /// Keeps the stack fanned out (UI SDK `expanded`). Pass a stable readable.
  final Readable<bool>? expanded;

  /// Adds a close button (an x) to every dismissible toast, named by this text
  /// in the app's language ("Dismiss"); web `closeLabel`.
  final String? closeLabel;

  /// The region's accessible name while it has toasts (UI SDK `aria-label`).
  final String semanticLabel;

  /// Focuses the newest toast and back (UI SDK `shortcut`, F6); null turns it
  /// off.
  final SingleActivator? shortcut;

  /// The toasts' surface level on the ladder (web `level`, 3).
  final int level;

  @override
  State<GlazeToastRegion> createState() => _GlazeToastRegionState();
}

/// The edge the toast stack sits on.
enum GlazeToastSide { top, bottom }

/// Where along the edge the stack sits.
enum GlazeToastAlign { start, center, end }

const _gap = 10.0;
const _edge = 24.0;
const _regionWidth = 356.0;

/// One shown toast: its slot among the visible ones and whether it is on the
/// way out (a fade), created by the region, driven by its view.
class _Entry {
  _Entry(this.item, int slot) : slot = signal(slot, name: 'toast.${item.id}.slot');
  final GlazeToastItem item;
  final Signal<int> slot;
  final Signal<bool> leaving = signal(false, name: 'toast.leaving');
  FocusNode? node;
}

class _GlazeToastRegionState extends State<GlazeToastRegion>
    with TickerProviderStateMixin, WidgetsBindingObserver, ReactiveState<GlazeToastRegion> {
  final Signal<bool> _hover = signal(false, name: 'toastRegion.hover');
  final Signal<bool> _focusWithin = signal(false, name: 'toastRegion.focus');
  final Signal<bool> _hidden = signal(_appHidden(), name: 'toastRegion.hidden');
  final Signal<List<_Entry>> _entries = signal(const [], name: 'toastRegion.entries');
  late final GlazeMotion<double> _spread = motionDouble(0, name: 'toastRegion.spread');
  // What the region follows of its widget, through a swap: the `expanded`
  // readable, and the toaster with the window of toasts shown.
  late final WidgetInput<Readable<bool>> _expandedIn = input(
    widget.expanded ?? glazeNo,
    name: 'toastRegion.expandedIn',
  );
  late final WidgetInput<({GlazeToaster toaster, int max})> _windowIn = input((
    toaster: widget.toaster,
    max: widget.maxVisible,
  ), name: 'toastRegion.window');
  late final Computed<bool> _open = computed(
    () => _hover.value || _focusWithin.value || _expandedIn.now,
    name: 'toastRegion.open',
  );
  late final Computed<bool> _paused = computed(
    () => _hover.value || _focusWithin.value || _hidden.value,
    name: 'toastRegion.paused',
  );
  bool _reduced = false;
  FocusNode? _before;
  final _agent = RawAgentSlot();

  void _bindAgent() => _agent.bind(
    () => AgentTarget.of(
      widget.toaster.controller,
      kind: 'toaster',
      label: widget.semanticLabel,
      actions: ToasterController.agentActions,
    ),
  );

  @override
  void initState() {
    super.initState();
    _bindAgent();
    WidgetsBinding.instance.addObserver(this);
    HardwareKeyboard.instance.addHandler(_onKey);
    // The first apply comes after the frame (toasts queued before the region
    // mounted show then); later ones follow a toaster call (show / update /
    // dismiss), which must not come from build, layout or paint (documented
    // on GlazeToaster).
    watch(
      () {
        final w = _windowIn.readable.value;
        return w.toaster.toasts.value.take(math.max(0, w.max)).toList();
      },
      (visible, _, _) {
        _reconcile(visible);
      },
      name: 'toastRegion.visible',
    );
    watch(() => _open.value, (open, _, _) {
      _spread.animateTo(open ? 1 : 0, const GlazeTransition.spring(GlazeMotionTokens.slow), reduced: _reduced);
    });
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _reduced = glazeReducedMotion(context);
  }

  @override
  void didUpdateWidget(GlazeToastRegion old) {
    super.didUpdateWidget(old);
    if (old.toaster != widget.toaster) _bindAgent();
    _expandedIn.sync(widget.expanded ?? glazeNo);
    _windowIn.sync((toaster: widget.toaster, max: widget.maxVisible));
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    _hidden.value = state != AppLifecycleState.resumed;
  }

  @override
  void dispose() {
    _agent.dispose();
    WidgetsBinding.instance.removeObserver(this);
    HardwareKeyboard.instance.removeHandler(_onKey);
    _spread.dispose();
    super.dispose();
  }

  static bool _appHidden() {
    final life = WidgetsBinding.instance.lifecycleState;
    return life != null && life != AppLifecycleState.resumed;
  }

  /// Marks the toasts that left the visible window as leaving (they fade, then
  /// their view removes them) and slots the rest by position.
  void _reconcile(List<GlazeToastItem> visible) {
    final prev = _entries.peek();
    final byItem = {for (final e in prev) e.item: e};
    final next = <_Entry>[];
    var slot = 0;
    // Write only what changes: an unchanged reconcile is no write at all.
    void put<T>(Signal<T> s, T v) {
      if (s.peek() != v) s.value = v;
    }

    for (final item in visible) {
      final e = byItem.remove(item) ?? _Entry(item, slot);
      put(e.leaving, false);
      put(e.slot, slot++);
      next.add(e);
    }
    for (final e in byItem.values) {
      put(e.leaving, true);
      next.add(e);
    }
    if (next.isEmpty) {
      put(_hover, false);
      put(_focusWithin, false);
    }
    final same =
        next.length == prev.length &&
        [for (var i = 0; i < next.length; i++) identical(next[i], prev[i])].every((x) => x);
    if (!same) _entries.value = next;
  }

  void _remove(_Entry entry) {
    if (entry.leaving.peek() == false) return;
    _entries.value = [
      for (final e in _entries.peek())
        if (e != entry) e,
    ];
    if (_entries.peek().isEmpty) {
      _hover.value = false;
      _focusWithin.value = false;
    }
  }

  bool _onKey(KeyEvent event) {
    final shortcut = widget.shortcut;
    if (shortcut == null || event is! KeyDownEvent || !shortcut.accepts(event, HardwareKeyboard.instance)) {
      return false;
    }
    final shown = _entries.peek().where((e) => !e.leaving.peek()).toList();
    if (shown.isEmpty) return false;
    if (_focusWithin.peek()) {
      final back = _before;
      _before = null;
      if (back != null && back.context != null) {
        back.requestFocus();
      } else {
        FocusManager.instance.primaryFocus?.unfocus();
      }
    } else {
      _before = FocusManager.instance.primaryFocus;
      shown.first.node?.requestFocus();
    }
    return true;
  }

  @override
  Widget build(BuildContext context) {
    final top = widget.side == GlazeToastSide.top;
    final stack = Reactive(
      builder: (context) {
        final entries = _entries.value;
        if (entries.isEmpty) return const SizedBox.shrink();
        final t = GlazeTheme.of(context);
        final rtl = Directionality.of(context) == TextDirection.rtl;
        final directions = ToastSwipe.directions(
          top: top,
          // Start and end follow the writing direction.
          toLeft: widget.align == GlazeToastAlign.start ? !rtl : widget.align == GlazeToastAlign.end && rtl,
          toRight: widget.align == GlazeToastAlign.start ? rtl : widget.align == GlazeToastAlign.end && !rtl,
        );
        final views = [
          for (final e in entries)
            _ToastView(
              key: ObjectKey(e),
              entry: e,
              toaster: widget.toaster,
              paused: _paused,
              closeLabel: widget.closeLabel,
              directions: directions,
              onRemove: _remove,
            ),
        ];
        final surface = t.surface(widget.level);
        final shadows = t.shadow(widget.level);
        return Semantics(
          container: true,
          explicitChildNodes: true,
          label: widget.semanticLabel,
          child: Focus(
            canRequestFocus: false,
            skipTraversal: true,
            onFocusChange: (focused) => _focusWithin.value = focused,
            child: MouseRegion(
              opaque: false,
              onEnter: (_) => _hover.value = true,
              onExit: (_) => _hover.value = false,
              child: GlazeElevation(
                level: widget.level,
                child: Reactive(
                  builder: (context) => _ToastStack(
                    expanded: _spread.value.value,
                    top: top,
                    color: surface,
                    shadows: shadows,
                    radius: t.shape.container,
                    ringColor: t.colors.foreground,
                    children: views,
                  ),
                ),
              ),
            ),
          ),
        );
      },
    );

    final dir = Directionality.of(context);
    final start = widget.align == GlazeToastAlign.start;
    final center = widget.align == GlazeToastAlign.center;
    final left = (dir == TextDirection.ltr) == start;
    final region = Positioned(
      left: 0,
      right: 0,
      top: top ? _edge : null,
      bottom: top ? null : _edge,
      child: LayoutBuilder(
        builder: (context, box) => Padding(
          padding: const EdgeInsets.symmetric(horizontal: _edge),
          child: Align(
            heightFactor: 1,
            alignment: center
                ? Alignment.center
                : left
                ? Alignment.centerLeft
                : Alignment.centerRight,
            child: SizedBox(width: math.min(_regionWidth, box.maxWidth - 32), child: stack),
          ),
        ),
      ),
    );

    return _ToasterScope(
      toaster: widget.toaster,
      child: Stack(
        fit: StackFit.expand,
        clipBehavior: Clip.none,
        children: [
          if (widget.child != null) Positioned.fill(child: widget.child!),
          region,
        ],
      ),
    );
  }
}

/// One toast's view: its content, its timer, and its motion (the newest enters
/// from its edge, a closing one fades, a moved one springs to its new slot).
class _ToastView extends StatefulWidget {
  const _ToastView({
    super.key,
    required this.entry,
    required this.toaster,
    required this.paused,
    required this.closeLabel,
    required this.directions,
    required this.onRemove,
  });

  final _Entry entry;
  final GlazeToaster toaster;
  final Readable<bool> paused;
  final String? closeLabel;
  final Set<SwipeDirection> directions;
  final void Function(_Entry entry) onRemove;

  @override
  State<_ToastView> createState() => _ToastViewState();
}

class _ToastViewState extends State<_ToastView> with TickerProviderStateMixin, ReactiveState<_ToastView> {
  static const _spring = GlazeTransition.spring(GlazeMotionTokens.slow);

  late final FocusNode _node = FocusNode(debugLabel: 'GlazeToast');
  final Signal<bool> _focused = signal(false, name: 'toast.focused');
  final Signal<bool> _pending = signal(false, name: 'toast.pending');
  late final Computed<bool> _focusVisible = computed(
    () => _focused.value && GlazeModality.keyboard.value,
    name: 'toast.focusVisible',
  );
  late final GlazeMotion<double> _slot = motionDouble(widget.entry.slot.peek().toDouble(), name: 'toast.slot');
  late final GlazeMotion<double> _shift;
  late final GlazeMotion<double> _opacity;
  // The swipe's offset: written by the drag, sprung back or thrown out by
  // the release; the stack reads it at paint (no rebuild per frame).
  late final GlazeMotion<Offset> _swipe = GlazeMotion<Offset>(
    this,
    Offset.zero,
    lerp: (a, b, t) => Offset.lerp(a, b, t)!,
    name: 'toast.swipe',
  );
  final Signal<bool> _dragging = signal(false, name: 'toast.dragging');
  late final Computed<bool> _dismissible = computed(() => _item.data.value.dismissible, name: 'toast.dismissible');
  double _dragX = 0, _dragY = 0;
  SwipeDirection? _thrown;
  PointerDeviceKind? _kind;
  double _vx = 0, _vy = 0;
  final _stops = <void Function()>[];
  late GlazeThemeData _compact;
  GlazeMode? _themeKey;
  bool _reduced = false;

  Timer? _timer;
  Duration? _total;
  Duration? _remaining;
  DateTime? _startedAt;

  GlazeToastItem get _item => widget.entry.item;

  @override
  void initState() {
    super.initState();
    widget.entry.node = _node;
    final front = widget.entry.slot.peek() == 0;
    final reduced = context.getInheritedWidgetOfExactType<MediaQuery>()?.data.disableAnimations ?? false;
    _reduced = reduced;
    _shift = motionDouble(front && !reduced ? 1 : 0, name: 'toast.shift');
    _opacity = motionDouble(front ? 1 : 0, name: 'toast.opacity');
    _shift.animateTo(0, _spring);
    _opacity.animateTo(1, GlazeTransition.fade);
    _stops.add(
      watch(() => widget.entry.slot.value, (slot, _, _) {
        _slot.animateTo(slot.toDouble(), _spring, reduced: _reduced);
      }),
    );
    _stops.add(
      watch(() => widget.entry.leaving.value, (leaving, _, _) {
        if (leaving) {
          final out = _thrown;
          if (out != null) {
            // A swipe that dismissed: it keeps going the way it was thrown
            // while it fades.
            final size = context.size ?? Size.zero;
            final (ux, uy) = out.unit;
            final travel = ToastSwipe.exitTravel(out.horizontal ? _vx : _vy);
            final base = _swipe.value.peek();
            _swipe.animateTo(
              base + Offset(ux * math.max(travel, size.width * 0.5), uy * math.max(travel, size.height)),
              const GlazeTransition.exit(GlazeMotionTokens.slow),
              reduced: _reduced,
            );
          }
          _opacity.animateTo(
            0,
            const GlazeTransition.exit(GlazeMotionTokens.slow),
            onEnd: () => widget.onRemove(widget.entry),
          );
        } else {
          _opacity.animateTo(1, GlazeTransition.fade);
        }
      }),
    );
    _stops.add(
      watch(
        () {
          final data = _item.data.value;
          Duration? total = data.duration ?? widget.toaster.duration;
          if (data.type == GlazeToastType.loading || total >= GlazeToaster.forever) total = null;
          return (total: total, hold: widget.paused.value || widget.entry.leaving.value || _dragging.value);
        },
        (v, _, _) {
          _syncTimer(v.total, v.hold);
        },
      ),
    );
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _reduced = glazeReducedMotion(context);
    final theme = GlazeTheme.of(context);
    if (_themeKey != theme.mode) {
      _themeKey = theme.mode;
      _compact = theme.copyWith(size: GlazeSizeName.compact);
    }
  }

  @override
  void dispose() {
    for (final stop in _stops) {
      stop();
    }
    _timer?.cancel();
    _slot.dispose();
    _swipe.dispose();
    _shift.dispose();
    _opacity.dispose();
    _node.dispose();
    super.dispose();
  }

  /// The one-shot auto-dismiss timer: restarts when the total changes, keeps
  /// the remaining time across a pause.
  void _syncTimer(Duration? total, bool hold) {
    if (total != _total) {
      _total = total;
      _remaining = total;
    } else if (_timer != null) {
      _remaining = _remaining! - clock.now().difference(_startedAt!);
    }
    _timer?.cancel();
    _timer = null;
    final remaining = _remaining;
    if (remaining == null || hold) return;
    _startedAt = clock.now();
    _timer = Timer(remaining < Duration.zero ? Duration.zero : remaining, () {
      _timer = null;
      final outcome = _close(ToastDismissReason.timeout);
      // A canceled timeout starts the countdown again (UI SDK).
      if (outcome != ChangeOutcome.committed && mounted) {
        _remaining = _total;
        _syncTimer(_total, widget.paused.peek() || widget.entry.leaving.peek() || _dragging.peek());
      }
    });
  }

  ChangeOutcome _close(ToastDismissReason reason, {ChangeSource source = ChangeSource.mouse}) =>
      widget.toaster.controller.requestDismiss(
        _item.id,
        reason: reason,
        source: reason == ToastDismissReason.timeout ? ChangeSource.programmatic : source,
      );

  void _runAction(GlazeToastAction action) {
    if (_pending.peek()) return;
    final result = action.onAction?.call();
    if (result is Future<void>) {
      _pending.value = true;
      unawaited(
        result.then<void>(
          (_) {
            _pending.value = false;
            _close(ToastDismissReason.action);
          },
          onError: (Object _) {
            _pending.value = false;
          },
        ),
      );
    } else {
      _close(ToastDismissReason.action);
    }
  }

  KeyEventResult _onKey(FocusNode node, KeyEvent event) {
    if (event is KeyDownEvent && event.logicalKey == LogicalKeyboardKey.escape && _item.data.peek().dismissible) {
      _close(ToastDismissReason.escapeKey, source: ChangeSource.keyboard);
      return KeyEventResult.handled;
    }
    return KeyEventResult.ignored;
  }

  // ----------------------------------------------------------- swipe

  static ChangeSource _sourceOf(PointerDeviceKind? kind) => switch (kind) {
    PointerDeviceKind.mouse || PointerDeviceKind.trackpad => ChangeSource.mouse,
    PointerDeviceKind.stylus || PointerDeviceKind.invertedStylus => ChangeSource.stylus,
    _ => ChangeSource.touch,
  };

  Set<SwipeDirection> get _dirs => widget.directions;

  void _swipeStart(DragStartDetails d) {
    _kind = d.kind;
    _dragX = _dragY = 0;
    _thrown = null;
    _dragging.value = true;
    // A drag that catches a toast on its way back picks it up where it is.
    final at = _swipe.value.peek();
    _dragX = at.dx;
    _dragY = at.dy;
  }

  void _swipeUpdate(DragUpdateDetails d, {required bool horizontal}) {
    if (horizontal) {
      _dragX += d.primaryDelta!;
    } else {
      _dragY += d.primaryDelta!;
    }
    _swipe.jumpTo(
      horizontal
          ? Offset(
              ToastSwipe.offset(
                _dragX,
                negativeFree: _dirs.contains(SwipeDirection.left),
                positiveFree: _dirs.contains(SwipeDirection.right),
              ),
              0,
            )
          : Offset(
              0,
              ToastSwipe.offset(
                _dragY,
                negativeFree: _dirs.contains(SwipeDirection.up),
                positiveFree: _dirs.contains(SwipeDirection.down),
              ),
            ),
    );
  }

  void _swipeEnd(DragEndDetails d, {required bool horizontal}) {
    // Flutter's velocity is px/s; the arithmetic is px/ms.
    _vx = horizontal ? d.velocity.pixelsPerSecond.dx / 1000 : 0;
    _vy = horizontal ? 0 : d.velocity.pixelsPerSecond.dy / 1000;
    final at = _swipe.value.peek();
    final direction = ToastSwipe.outcome(x: at.dx, y: at.dy, velocityX: _vx, velocityY: _vy, directions: _dirs);
    _thrown = direction;
    var dismissed = false;
    if (direction != null) {
      dismissed = _close(ToastDismissReason.swipe, source: _sourceOf(_kind)) == ChangeOutcome.committed;
    }
    if (!dismissed) {
      _thrown = null;
      _swipe.animateTo(Offset.zero, _spring, reduced: _reduced);
    }
    _dragging.value = false;
  }

  void _swipeCancel() {
    _swipe.animateTo(Offset.zero, _spring, reduced: _reduced);
    _dragging.value = false;
  }

  Map<Type, GestureRecognizerFactory> get _gestures => {
    if (_dirs.contains(SwipeDirection.up) || _dirs.contains(SwipeDirection.down))
      VerticalDragGestureRecognizer: GestureRecognizerFactoryWithHandlers<VerticalDragGestureRecognizer>(
        () => VerticalDragGestureRecognizer(debugOwner: this),
        (r) => r
          ..onStart = _swipeStart
          ..onUpdate = ((d) => _swipeUpdate(d, horizontal: false))
          ..onEnd = ((d) => _swipeEnd(d, horizontal: false))
          ..onCancel = _swipeCancel,
      ),
    if (_dirs.contains(SwipeDirection.left) || _dirs.contains(SwipeDirection.right))
      HorizontalDragGestureRecognizer: GestureRecognizerFactoryWithHandlers<HorizontalDragGestureRecognizer>(
        () => HorizontalDragGestureRecognizer(debugOwner: this),
        (r) => r
          ..onStart = _swipeStart
          ..onUpdate = ((d) => _swipeUpdate(d, horizontal: true))
          ..onEnd = ((d) => _swipeEnd(d, horizontal: true))
          ..onCancel = _swipeCancel,
      ),
  };

  @override
  Widget build(BuildContext context) {
    final body = Focus(
      focusNode: _node,
      onFocusChange: (f) => _focused.value = f,
      onKeyEvent: _onKey,
      child: _ToastBody(view: this),
    );
    // The swipe recognizers and the screen reader's Dismiss, for a toast the
    // user may dismiss; rebuilt only when that changes.
    final interactive = Reactive(
      builder: (context) {
        final dismissible = _dismissible.value;
        return Semantics(
          container: true,
          customSemanticsActions: {
            if (dismissible)
              CustomSemanticsAction(label: widget.closeLabel ?? 'Dismiss'): () =>
                  _close(ToastDismissReason.closePress, source: ChangeSource.accessibility),
          },
          child: RawGestureDetector(
            gestures: dismissible ? _gestures : const {},
            behavior: HitTestBehavior.opaque,
            excludeFromSemantics: true,
            child: body,
          ),
        );
      },
    );
    return Reactive(
      builder: (context) => _StackSlot(
        slot: _slot.value.value,
        shift: _shift.value.value,
        opacity: _opacity.value.value,
        ring: _focusVisible.value,
        swipe: _swipe.value,
        child: interactive,
      ),
    );
  }
}

/// A toast's content (web `toast()`, `glyph()`, `text()`, `actions()`,
/// `close()`): padding 12 / 16, a 12px gap, items from the top; the glyph is
/// 18px, the title semibold, the description muted, the buttons compact.
class _ToastBody extends StatelessWidget {
  const _ToastBody({required this.view});
  final _ToastViewState view;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final item = view._item;
    return Reactive(
      builder: (context) {
        final d = item.data.value;
        final title = t.text.control.weight(GlazeWeight.semibold);
        final desc = t.text.control.copyWith(color: t.colors.mutedForeground);
        final assertive = d.type == GlazeToastType.error;

        Widget glyph() => switch (d.type) {
          GlazeToastType.normal => const SizedBox.shrink(),
          GlazeToastType.loading => Padding(
            padding: const EdgeInsets.symmetric(vertical: 1),
            child: GlazeSpinner(size: 18, label: null, color: t.colors.foreground),
          ),
          _ => Padding(
            padding: const EdgeInsets.symmetric(vertical: 1),
            child: SizedBox.square(
              dimension: 18,
              child: CustomPaint(
                painter: _GlyphPainter(d.type, switch (d.type) {
                  GlazeToastType.success => t.success.primary,
                  GlazeToastType.info => t.info.primary,
                  GlazeToastType.warning => t.warning.primary,
                  _ => t.danger.primary,
                }, t.colors.background),
              ),
            ),
          ),
        };

        final hasGlyph = d.type != GlazeToastType.normal;
        final action = d.action, cancel = d.cancel;
        final children = <Widget>[
          if (hasGlyph) Align(alignment: Alignment.topCenter, child: glyph()),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              spacing: 2,
              children: [
                Text(d.title, style: title),
                if (d.description != null) Text(d.description!, style: desc),
              ],
            ),
          ),
          if (action != null || cancel != null)
            Align(
              alignment: Alignment.center,
              child: GlazeTheme(
                data: view._compact,
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  spacing: 4,
                  children: [
                    if (action != null)
                      Reactive(
                        builder: (context) => GlazeButton(
                          label: action.label,
                          variant: GlazeButtonVariant.secondary,
                          loading: view._pending,
                          onPressed: () => view._runAction(action),
                        ),
                      ),
                    if (cancel != null)
                      GlazeButton(
                        label: cancel.label,
                        variant: GlazeButtonVariant.ghost,
                        onPressed: () {
                          cancel.onCancel?.call();
                          view._close(ToastDismissReason.closePress);
                        },
                      ),
                  ],
                ),
              ),
            ),
          if (view.widget.closeLabel != null && d.dismissible)
            Align(
              alignment: Alignment.topCenter,
              child: _CloseButton(
                label: view.widget.closeLabel!,
                onPressed: () => view._close(ToastDismissReason.closePress),
              ),
            ),
        ];

        return Semantics(
          container: true,
          liveRegion: !assertive,
          role: assertive ? SemanticsRole.alert : null,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            child: IntrinsicHeight(
              child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, spacing: 12, children: children),
            ),
          ),
        );
      },
    );
  }
}

/// The 20x20 close button (web `close()`): muted x, `hover` wash, a 2px
/// foreground outline on keyboard focus.
class _CloseButton extends StatelessWidget {
  const _CloseButton({required this.label, required this.onPressed});
  final String label;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    return GlazePressable(
      onPressed: onPressed,
      semanticLabel: label,
      excludeChildSemantics: true,
      builder: (context, s) => Reactive(
        builder: (context) => SizedBox.square(
          dimension: 20,
          child: Stack(
            clipBehavior: Clip.none,
            alignment: Alignment.center,
            children: [
              Positioned.fill(
                child: DecoratedBox(
                  decoration: BoxDecoration(
                    color: s.hovered.value ? t.colors.hover : const Color(0x00000000),
                    borderRadius: BorderRadius.circular(t.shape.small),
                  ),
                ),
              ),
              if (s.focusVisible.value)
                Positioned(
                  left: -2,
                  top: -2,
                  right: -2,
                  bottom: -2,
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      border: Border.all(color: t.colors.foreground, width: 2),
                      borderRadius: BorderRadius.circular(t.shape.small + 2),
                    ),
                  ),
                ),
              GlazeIcon(iconX, size: 14, color: t.colors.mutedForeground, strokeWidth: 2),
            ],
          ),
        ),
      ),
    );
  }
}

/// `StatusGlyph` (src/components/status-glyph.tsx): a filled circle (a
/// triangle for warning) with the mark cut out in the page color.
class _GlyphPainter extends CustomPainter {
  _GlyphPainter(this.type, this.color, this.cut);
  final GlazeToastType type;
  final Color color;
  final Color cut;

  @override
  void paint(Canvas canvas, Size size) {
    canvas.save();
    canvas.scale(size.width / 24, size.height / 24);
    final fill = Paint()..color = color;
    if (type == GlazeToastType.warning) {
      final p = Path()
        ..moveTo(21.73, 18)
        ..relativeLineTo(-8, -14)
        ..arcToPoint(const Offset(10.25, 4), radius: const Radius.circular(2), clockwise: false)
        ..relativeLineTo(-8, 14)
        ..arcToPoint(const Offset(4, 21), radius: const Radius.circular(2), clockwise: false)
        ..relativeLineTo(16, 0)
        ..arcToPoint(const Offset(21.73, 18), radius: const Radius.circular(2), clockwise: false)
        ..close();
      canvas.drawPath(p, fill);
      canvas.drawPath(
        p,
        Paint()
          ..color = color
          ..style = PaintingStyle.stroke
          ..strokeWidth = 1.5
          ..strokeJoin = StrokeJoin.round,
      );
    } else {
      canvas.drawCircle(const Offset(12, 12), 10.5, fill);
    }
    final mark = Paint()
      ..color = cut
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.25
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;
    Path dot(double x, double y) => Path()
      ..moveTo(x, y)
      ..lineTo(x + 0.01, y);
    switch (type) {
      case GlazeToastType.success:
        canvas.drawPath(
          Path()
            ..moveTo(8.5, 12.25)
            ..lineTo(11, 14.75)
            ..lineTo(15.5, 9.75),
          mark,
        );
      case GlazeToastType.warning:
        canvas.drawPath(
          Path()
            ..moveTo(12, 9.5)
            ..relativeLineTo(0, 3.5),
          mark,
        );
        canvas.drawPath(dot(12, 17), mark);
      case GlazeToastType.error:
        canvas.drawPath(
          Path()
            ..moveTo(12, 7.5)
            ..relativeLineTo(0, 5),
          mark,
        );
        canvas.drawPath(dot(12, 16.5), mark);
      case GlazeToastType.info:
        canvas.drawPath(
          Path()
            ..moveTo(12, 16.5)
            ..relativeLineTo(0, -5),
          mark,
        );
        canvas.drawPath(dot(12, 7.5), mark);
      case GlazeToastType.normal || GlazeToastType.loading:
        break;
    }
    canvas.restore();
  }

  @override
  bool shouldRepaint(_GlyphPainter old) => old.type != type || old.color != color || old.cut != cut;
}

// -- The stack's layout -------------------------------------------------------

class _SlotData extends ContainerBoxParentData<RenderBox> {
  double slot = 0;
  double shift = 0;
  double opacity = 1;
  bool ring = false;

  /// The swipe's offset, read at paint and hit test; its changes repaint
  /// the stack (not rebuild, not relayout).
  Readable<Offset>? swipe;
  void Function()? _stopSwipe;

  Offset get swipeOffset => swipe?.peek() ?? Offset.zero;

  void bindSwipe(Readable<Offset>? next, RenderObject? parent) {
    if (identical(next, swipe) && _stopSwipe != null) return;
    _stopSwipe?.call();
    _stopSwipe = null;
    swipe = next;
    if (next != null && parent != null) {
      _stopSwipe = effect(() => next.value, (_, _, _) => parent.markNeedsPaint());
    }
  }

  @override
  void detach() {
    _stopSwipe?.call();
    _stopSwipe = null;
    super.detach();
  }

  // Set by layout.
  double height = 0;
  Matrix4 matrix = Matrix4.identity();
  Matrix4 scaleMatrix = Matrix4.identity();
}

/// Where a toast sits in the stack (the web's `--toast-index`), animated: its
/// [slot] (0 is the front), [shift] (the enter travel, a fraction of its
/// height toward its edge), [opacity] and keyboard [ring].
class _StackSlot extends ParentDataWidget<_SlotData> {
  const _StackSlot({
    required this.slot,
    required this.shift,
    required this.opacity,
    required this.ring,
    required this.swipe,
    required super.child,
  });
  final double slot;
  final double shift;
  final double opacity;
  final bool ring;
  final Readable<Offset> swipe;

  @override
  void applyParentData(RenderObject renderObject) {
    final pd = renderObject.parentData! as _SlotData;
    pd.bindSwipe(swipe, renderObject.parent);
    if (pd.slot != slot || pd.shift != shift || pd.opacity != opacity || pd.ring != ring) {
      pd
        ..slot = slot
        ..shift = shift
        ..opacity = opacity
        ..ring = ring;
      renderObject.parent?.markNeedsLayout();
    }
  }

  @override
  Type get debugTypicalAncestorWidgetClass => _ToastStack;
}

/// The stack of toasts: `src/styles/toast.stylex.ts`' `toast` and `region`
/// from UI SDK's numbers, computed here.
///
/// Collapsed, each toast behind the front is as tall as the front, moves
/// `slot * 10` toward the middle and shrinks 5% a slot; expanded ([expanded]
/// 1) each is its own height and sits past the ones in front plus the gap. The
/// region is the front's height collapsed, the sum of all expanded. The
/// toasts' surfaces are painted here (they clip their content to their
/// current height and corners).
class _ToastStack extends MultiChildRenderObjectWidget {
  const _ToastStack({
    required this.expanded,
    required this.top,
    required this.color,
    required this.shadows,
    required this.radius,
    required this.ringColor,
    required super.children,
  });

  final double expanded;
  final bool top;
  final Color color;
  final List<GlazeBoxShadow> shadows;
  final double radius;
  final Color ringColor;

  @override
  RenderObject createRenderObject(BuildContext context) => _RenderToastStack(
    expanded: expanded,
    top: top,
    color: color,
    shadows: shadows,
    radius: radius,
    ringColor: ringColor,
  );

  @override
  void updateRenderObject(BuildContext context, _RenderToastStack render) {
    render
      ..expanded = expanded
      ..top = top
      ..color = color
      ..shadows = shadows
      ..radius = radius
      ..ringColor = ringColor;
  }
}

class _RenderToastStack extends RenderBox with ContainerRenderObjectMixin<RenderBox, _SlotData> {
  _RenderToastStack({
    required double expanded,
    required bool top,
    required Color color,
    required List<GlazeBoxShadow> shadows,
    required double radius,
    required Color ringColor,
  }) : _expanded = expanded,
       _top = top,
       _color = color,
       _shadows = shadows,
       _radius = radius,
       _ringColor = ringColor;

  double _expanded;
  set expanded(double v) {
    if (v == _expanded) return;
    _expanded = v;
    markNeedsLayout();
  }

  bool _top;
  set top(bool v) {
    if (v == _top) return;
    _top = v;
    markNeedsLayout();
  }

  Color _color;
  set color(Color v) {
    if (v == _color) return;
    _color = v;
    markNeedsPaint();
  }

  List<GlazeBoxShadow> _shadows;
  set shadows(List<GlazeBoxShadow> v) {
    _shadows = v;
    markNeedsPaint();
  }

  double _radius;
  set radius(double v) {
    if (v == _radius) return;
    _radius = v;
    markNeedsPaint();
  }

  Color _ringColor;
  set ringColor(Color v) {
    if (v == _ringColor) return;
    _ringColor = v;
    markNeedsPaint();
  }

  @override
  bool get alwaysNeedsCompositing => true;

  @override
  void setupParentData(RenderBox child) {
    if (child.parentData is! _SlotData) child.parentData = _SlotData();
  }

  List<RenderBox> get _kids {
    final out = <RenderBox>[];
    for (var c = firstChild; c != null; c = childAfter(c)) {
      out.add(c);
    }
    return out;
  }

  @override
  Size computeDryLayout(BoxConstraints constraints) => Size(constraints.maxWidth, 0);

  @override
  void performLayout() {
    final w = constraints.maxWidth;
    final kids = _kids;
    if (kids.isEmpty) {
      size = constraints.constrain(Size(w, 0));
      return;
    }
    final loose = BoxConstraints(minWidth: w, maxWidth: w);
    var frontH = 0.0, frontSlot = double.infinity;
    for (final k in kids) {
      k.layout(loose, parentUsesSize: true);
      final pd = k.parentData! as _SlotData;
      if (pd.slot < frontSlot) {
        frontSlot = pd.slot;
        frontH = k.size.height;
      }
    }
    final order = [...kids]
      ..sort((a, b) => (a.parentData! as _SlotData).slot.compareTo((b.parentData! as _SlotData).slot));
    final offsets = <RenderBox, double>{};
    var sum = 0.0;
    for (final k in order) {
      offsets[k] = sum;
      sum += k.size.height;
    }
    final t = _expanded;
    final expandedH = sum + (kids.length - 1) * _gap;
    final total = math.max(0.0, frontH + (expandedH - frontH) * t);
    size = constraints.constrain(Size(w, total));
    for (final k in kids) {
      final pd = k.parentData! as _SlotData;
      final own = k.size.height;
      final s = pd.slot;
      final collapsedH = own + (frontH - own) * s.clamp(0.0, 1.0);
      final h = math.max(0.0, collapsedH + (own - collapsedH) * t);
      final collapsedY = s * _gap;
      final expandedY = offsets[k]! + s * _gap;
      final y = collapsedY + (expandedY - collapsedY) * t;
      final scale = (1 - s * 0.05) + (1 - (1 - s * 0.05)) * t;
      final travel = pd.shift * h;
      final dy = _top ? y - travel : size.height - h - y + travel;
      pd
        ..offset = Offset(0, dy)
        ..height = h;
      final cx = w / 2, cy = dy + h / 2;
      pd.scaleMatrix = Matrix4.identity()
        ..translateByDouble(cx, cy, 0, 1)
        ..scaleByDouble(scale, scale, 1, 1)
        ..translateByDouble(-cx, -cy, 0, 1);
      pd.matrix = pd.scaleMatrix.clone()..translateByDouble(0, dy, 0, 1);
    }
  }

  @override
  void paint(PaintingContext context, Offset offset) {
    // The front (first child) is painted last: on top.
    for (var c = lastChild; c != null; c = childBefore(c)) {
      final pd = c.parentData! as _SlotData;
      if (pd.opacity <= 0.001) continue;
      final child = c;
      void one(PaintingContext ctx, Offset o) {
        final swipe = pd.swipeOffset;
        final paintMatrix = swipe == Offset.zero
            ? pd.scaleMatrix
            : (Matrix4.translationValues(swipe.dx, swipe.dy, 0)..multiply(pd.scaleMatrix));
        ctx.pushTransform(needsCompositing, o, paintMatrix, (ctx2, o2) {
          final local = Offset(0, pd.offset.dy) & Size(size.width, pd.height);
          final rrect = RRect.fromRectAndRadius(local.shift(o2), Radius.circular(_radius));
          final canvas = ctx2.canvas;
          paintBoxShadows(canvas, rrect, _shadows);
          canvas.drawRRect(rrect, Paint()..color = _color);
          if (pd.ring) {
            canvas.drawDRRect(rrect.inflate(4), rrect.inflate(2), Paint()..color = _ringColor);
          }
          ctx2.pushClipRRect(
            needsCompositing,
            o2,
            local,
            RRect.fromRectAndRadius(local, Radius.circular(_radius)),
            (ctx3, o3) => ctx3.paintChild(child, o3 + pd.offset),
          );
        });
      }

      if (pd.opacity >= 0.999) {
        one(context, offset);
      } else {
        context.pushOpacity(offset, (pd.opacity.clamp(0, 1) * 255).round(), one);
      }
    }
  }

  @override
  bool hitTestChildren(BoxHitTestResult result, {required Offset position}) {
    for (var c = firstChild; c != null; c = childAfter(c)) {
      final pd = c.parentData! as _SlotData;
      if (pd.opacity < 0.01) continue;
      final child = c;
      final hit = result.addWithPaintTransform(
        transform: _withSwipe(pd),
        position: position,
        hitTest: (result, p) {
          if (p.dx < 0 || p.dx > size.width || p.dy < 0 || p.dy > pd.height) return false;
          return child.hitTest(result, position: p);
        },
      );
      if (hit) return true;
    }
    return false;
  }

  @override
  void applyPaintTransform(RenderBox child, Matrix4 transform) {
    transform.multiply(_withSwipe(child.parentData! as _SlotData));
  }

  static Matrix4 _withSwipe(_SlotData pd) {
    final swipe = pd.swipeOffset;
    return swipe == Offset.zero ? pd.matrix : (Matrix4.translationValues(swipe.dx, swipe.dy, 0)..multiply(pd.matrix));
  }
}
