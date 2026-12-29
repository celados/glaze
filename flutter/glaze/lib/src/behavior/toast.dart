import 'dart:async';
import 'dart:math' as math;

import 'package:rill/rill.dart';

import 'agent.dart';
import 'change.dart';
import 'projection.dart';
import 'rubber_band.dart';

/// The kind of a toast (UI SDK `ToastType`, `toast.success` ... `toast.loading`).
enum ToastType {
  /// No glyph.
  normal,
  success,
  info,
  warning,

  /// Announced assertively.
  error,

  /// Stays until updated or dismissed.
  loading,
}

/// Why a toast closed (UI SDK `ToastDismissReason`), asked of
/// [ToastData.onDismiss] before it goes.
enum ToastDismissReason implements ChangeReason {
  /// Its duration ran out.
  timeout('timeout', false),

  /// Its close or cancel button was pressed, or a screen reader's Dismiss.
  closePress('close-press', false),

  /// It was swiped away.
  swipe('swipe', true),

  /// Escape while it had focus.
  escapeKey('escape-key', true),

  /// Its action was pressed (and its future, if any, completed).
  action('action', false),

  /// A controller call from code or an agent (`dismiss`).
  imperative('imperative', false);

  const ToastDismissReason(this.vocabulary, this.isDismissal);
  @override
  final String vocabulary;
  @override
  final bool isDismissal;
}

/// A toast's action button (UI SDK `ToastActionData`): "Undo".
///
/// [onAction] may return a future: the toast then stays open and the button
/// shows its busy state until it settles, then the toast closes (UI SDK "Async
/// Action"). If the future throws, the toast stays open for a retry.
final class ToastAction {
  const ToastAction({required this.label, this.onAction});

  /// The button's text, in the app's language.
  final String label;

  /// Runs when the button is pressed.
  final FutureOr<void> Function()? onAction;
}

/// A toast's cancel button (UI SDK `cancel`): dismisses it after [onCancel].
final class ToastCancel {
  const ToastCancel({required this.label, this.onCancel});
  final String label;
  final void Function()? onCancel;
}

/// One toast's content: plain config, replaced whole by [ToasterController.update].
final class ToastData {
  const ToastData({
    required this.title,
    this.description,
    this.type = ToastType.normal,
    this.action,
    this.cancel,
    this.duration,
    this.dismissible = true,
  });

  /// The name of the toast.
  final String title;

  /// Muted second line.
  final String? description;
  final ToastType type;
  final ToastAction? action;
  final ToastCancel? cancel;

  /// How long it stays; null is the toaster's default (5 s),
  /// [ToasterController.forever] never expires. A [ToastType.loading] toast
  /// never expires on its own.
  final Duration? duration;

  /// False: swiping, Escape and the Close part do nothing; only its own
  /// action, cancel, a timeout or a dismiss call close it (UI SDK `dismissible`).
  final bool dismissible;

  ToastData copyWith({
    String? title,
    String? description,
    ToastType? type,
    ToastAction? action,
    ToastCancel? cancel,
    Duration? duration,
    bool? dismissible,
  }) => ToastData(
    title: title ?? this.title,
    description: description ?? this.description,
    type: type ?? this.type,
    action: action ?? this.action,
    cancel: cancel ?? this.cancel,
    duration: duration ?? this.duration,
    dismissible: dismissible ?? this.dismissible,
  );
}

/// A toast in the queue: its [id], what it shows now ([data], a readable that
/// changes on [ToasterController.update]) and its dismiss callback.
final class ToastItem {
  ToastItem._(this.id, ToastData data, this.onDismiss)
    : _data = signal(data, name: 'toast.$id.data'),
      _alive = signal(true, name: 'toast.$id.alive') {
    _funnel = ChangeFunnel(_alive, onChange: onDismiss);
  }

  final String id;
  final Signal<ToastData> _data;
  final Signal<bool> _alive;
  late final ChangeFunnel<bool, ToastDismissReason> _funnel;

  /// Asked before it closes, with `false` as the next value and why; it may
  /// cancel (the toast stays; a canceled timeout starts counting again, a
  /// swipe snaps back). UI SDK `onDismiss`.
  final GlazeChangeCallback<bool, ToastDismissReason>? onDismiss;

  /// The current content.
  Readable<ToastData> get data => _data;
}

/// The toast queue (UI SDK `createToaster()`): add, update and dismiss toasts
/// from anywhere, no widget needed. Every close a user, timer or agent asks
/// for goes through the toast's [ToastItem.onDismiss] (the change funnel)
/// before the toast leaves the queue.
///
/// The list is a rill signal, so it must not be written during `build`,
/// layout or paint.
final class ToasterController {
  /// [duration] is how long a toast stays unless it sets its own (UI SDK: 5 s).
  ToasterController({this.duration = const Duration(seconds: 5)});

  /// `duration: Infinity`: a toast that stays until it is dismissed.
  static const forever = Duration(days: 365000);

  /// What an agent may do with a toaster (behavior-layer.md §9).
  static final agentActions = <AgentAction<ToasterController>>[
    AgentAction(
      id: 'dismiss',
      label: 'Dismiss',
      arguments: const [AgentArgument('id', description: 'The id of the toast to dismiss.')],
      enabled: (c) => c.toasts.peek().isNotEmpty,
      invoke: (c, call) {
        final id = call.arg<String>('id');
        if (c._find(id) == null) throw AgentCallError('no toast "$id"');
        return c.requestDismiss(id, reason: ToastDismissReason.imperative, source: call.source);
      },
    ),
    AgentAction(
      id: 'dismissAll',
      label: 'Dismiss all',
      enabled: (c) => c.toasts.peek().isNotEmpty,
      invoke: (c, call) => c.dismissAll(source: call.source),
    ),
  ];

  /// The default time a toast stays.
  final Duration duration;

  final Signal<List<ToastItem>> _items = signal(const [], name: 'toaster.items');
  int _next = 0;

  /// The queue, newest first.
  Readable<List<ToastItem>> get toasts => _items;

  /// Adds a toast and returns its id (UI SDK `toast(title, options)`). With an
  /// [id] that is already in the queue, that toast is updated in place instead.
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
  }) {
    final data = ToastData(
      title: title,
      description: description,
      type: type,
      action: action,
      cancel: cancel,
      duration: duration,
      dismissible: dismissible,
    );
    final key = id ?? 'toast-${_next++}';
    final existing = _find(key);
    if (existing != null) {
      existing._data.value = data;
      return key;
    }
    _items.value = [ToastItem._(key, data, onDismiss), ..._items.peek()];
    return key;
  }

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
  }) {
    final item = _find(id);
    if (item == null) return false;
    item._data.value = item._data.peek().copyWith(
      title: title,
      description: description,
      type: type,
      action: action,
      cancel: cancel,
      duration: duration,
    );
    return true;
  }

  /// Closes the toast with [id], or every toast without one (UI SDK
  /// `toast.dismiss`), through each toast's `onDismiss` (reason
  /// [ToastDismissReason.imperative]). Returns whether anything closed.
  bool dismiss([String? id]) {
    if (id != null) {
      return requestDismiss(id, reason: ToastDismissReason.imperative, source: ChangeSource.programmatic) ==
          ChangeOutcome.committed;
    }
    return dismissAll() > 0;
  }

  /// Asks every toast to close; returns how many did.
  int dismissAll({ChangeSource source = ChangeSource.programmatic}) {
    var closed = 0;
    for (final item in _items.peek()) {
      final o = requestDismiss(item.id, reason: ToastDismissReason.imperative, source: source);
      if (o == ChangeOutcome.committed) closed++;
    }
    return closed;
  }

  /// Asks to close a toast: its `onDismiss` may cancel, and then it stays.
  /// A swipe or Escape on a toast that is not [ToastData.dismissible] is
  /// refused. [ChangeOutcome.unchanged] when there is no such toast.
  ChangeOutcome requestDismiss(
    String id, {
    required ToastDismissReason reason,
    ChangeSource source = ChangeSource.programmatic,
  }) {
    final item = _find(id);
    if (item == null) return ChangeOutcome.unchanged;
    if (!item._data.peek().dismissible &&
        (reason == ToastDismissReason.swipe || reason == ToastDismissReason.escapeKey)) {
      return ChangeOutcome.canceled;
    }
    final outcome = item._funnel.request(false, reason: reason, source: source);
    if (!item._alive.peek()) {
      _items.value = [
        for (final i in _items.peek())
          if (i != item) i,
      ];
      return ChangeOutcome.committed;
    }
    return outcome == ChangeOutcome.committed ? ChangeOutcome.overridden : outcome;
  }

  /// A loading toast that becomes a success or an error when [future]
  /// settles (UI SDK `toast.promise`). A toast dismissed while loading stays
  /// closed. Returns [future].
  Future<T> promise<T>(
    Future<T> future, {
    required String loading,
    required String Function(T result) success,
    required String Function(Object error) error,
  }) {
    final id = show(loading, type: ToastType.loading);
    unawaited(
      future.then<void>(
        (value) {
          update(id, title: success(value), type: ToastType.success);
        },
        onError: (Object e) {
          update(id, title: error(e), type: ToastType.error);
        },
      ),
    );
    return future;
  }

  ToastItem? _find(String id) {
    for (final item in _items.peek()) {
      if (item.id == id) return item;
    }
    return null;
  }
}

/// A direction a toast can be swiped toward (UI SDK `SwipeDirection`).
enum SwipeDirection {
  up,
  down,
  left,
  right;

  /// Whether it is along the x axis.
  bool get horizontal => this == left || this == right;

  /// The unit vector: x then y.
  (double, double) get unit => switch (this) {
    up => (0, -1),
    down => (0, 1),
    left => (-1, 0),
    right => (1, 0),
  };
}

/// The toast swipe's arithmetic (UI SDK `swipe.ts`), pure: which directions
/// dismiss, how far the toast shows moved while the finger drags (free toward
/// a direction that dismisses, resisting by the sheet's rubber band the other
/// way) and where a release goes.
abstract final class ToastSwipe {
  /// The distance past which a release dismisses, px.
  static const threshold = 40.0;

  /// The speed past which a short release still dismisses, px/ms.
  static const flick = 0.3;

  /// Movement under this is a press, not a swipe, px.
  static const slop = 8.0;

  /// The rubber band's dimension, px: the most resistance ever shows.
  static const resistance = 32.0;

  /// The directions that dismiss: toward the stack's edge ([top] or bottom)
  /// and, when the stack is aligned to a side, toward that side
  /// ([toLeft] / [toRight]; neither when centered).
  static Set<SwipeDirection> directions({required bool top, bool toLeft = false, bool toRight = false}) => {
    top ? SwipeDirection.up : SwipeDirection.down,
    if (toLeft) SwipeDirection.left,
    if (toRight) SwipeDirection.right,
  };

  /// Where the toast shows along an axis for a finger [travel] px from where
  /// it went down: free toward an allowed direction, resisted the other way.
  static double offset(double travel, {required bool negativeFree, required bool positiveFree}) {
    if (travel < 0) return negativeFree ? travel : -rubberBand(-travel, resistance);
    return positiveFree ? travel : rubberBand(travel, resistance);
  }

  /// How far [x], [y] moved is along [direction].
  static double along(SwipeDirection direction, double x, double y) => switch (direction) {
    SwipeDirection.up => -y,
    SwipeDirection.down => y,
    SwipeDirection.left => -x,
    SwipeDirection.right => x,
  };

  /// Which direction a released swipe dismisses toward, or null when it snaps
  /// back. Far enough, or fast enough toward a direction, dismisses.
  /// Velocities are px/ms.
  static SwipeDirection? outcome({
    required double x,
    required double y,
    required double velocityX,
    required double velocityY,
    required Set<SwipeDirection> directions,
  }) {
    for (final d in SwipeDirection.values) {
      if (!directions.contains(d)) continue;
      final distance = along(d, x, y);
      final speed = along(d, velocityX, velocityY);
      if (distance >= threshold || (distance > slop && speed >= flick)) return d;
    }
    return null;
  }

  /// How far a toast released at [speed] px/ms travels on its own: the
  /// sheet's throw projection (UIScrollView's `.normal` rate), at least [min].
  static double exitTravel(double speed, {double min = 48}) => math.max(min, projectDistance(speed.abs(), 0.998));
}
