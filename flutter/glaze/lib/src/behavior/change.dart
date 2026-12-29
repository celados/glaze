// The change contract: why and how a change happened, the details every
// change callback receives, and the one funnel a user or agent change to
// semantic state passes through.
//
// After vercel-labs/ui (UI SDK) packages/core/src/foundation/kernel/details.ts
// (ReasonVocabulary, ChangeSource, ChangeDetails) and kernel/change.ts (the
// per-key `changing` value and `asked` count that let a change asked from
// inside a callback stand over the outer one), commit
// b4dbe88209ecf4dc555225f630268095f510ad49, Apache-2.0; see NOTICE.
// Changed: reasons are per-controller Dart enums; `override` is a Glaze
// extension (UI SDK clamps by an inner request); the outcome is an enum
// instead of a boolean; state is a rill Signal, one funnel per state key.
import 'package:rill/rill.dart';

/// Why a change happened. Each controller declares a closed enum
/// implementing it (`ListboxChangeReason`), and its callbacks take
/// `ChangeDetails<T, ThatEnum>`, so a component's callback switches
/// exhaustively while logging and the agent eval plane handle any reason.
/// Names follow UI SDK's `ReasonVocabulary`.
abstract interface class ChangeReason {
  /// The reason's name in UI SDK's vocabulary (`item-press`).
  String get vocabulary;

  /// Whether the user dismissed a layer rather than chose something in it
  /// (Escape, an outside press, focus leaving, back, a swipe).
  bool get isDismissal;
}

/// How the user caused a change (UI SDK `ChangeSource`). For analytics and
/// focus choices, never for behavior. [accessibility] is a screen reader's
/// tap or custom action (UI SDK `virtual`); [system] is the platform's back
/// gesture or key.
enum ChangeSource { mouse, touch, stylus, keyboard, accessibility, agent, system, programmatic }

/// What a change callback receives with the next value.
final class ChangeDetails<T, R extends ChangeReason> {
  ChangeDetails._(this.reason, this.source);

  final R reason;
  final ChangeSource source;
  bool _canceled = false;
  bool _overridden = false;
  T? _override;

  /// Stops the change: nothing is written. Wins over [override].
  void cancel() => _canceled = true;

  /// Writes [value] instead of the requested one (a clamp). The last call
  /// wins.
  void override(T value) {
    _overridden = true;
    _override = value;
  }

  bool get canceled => _canceled;
}

/// A change callback (`onValueChange`, `onOpenChange`): the only way a
/// component asks for a change. Runs before the write, synchronously. It
/// may [ChangeDetails.cancel], [ChangeDetails.override] or ask the
/// controller for another change (which then decides). A controlled app
/// writes its own source here (`(v, _) => s.value = v`, or a store action);
/// the component never writes a `value` it was given.
typedef GlazeChangeCallback<T, R extends ChangeReason> = void Function(T next, ChangeDetails<T, R> details);

/// What a commit callback receives (UI SDK `CommitDetails`): why and how a
/// change that already happened came about. No cancel: it reports a state
/// that was written (an OTP input's code became full).
final class CommitDetails<R extends ChangeReason> {
  const CommitDetails(this.reason, this.source);

  final R reason;
  final ChangeSource source;
}

/// A commit callback (`onValueCommit`). Runs after the write, synchronously.
typedef GlazeCommitCallback<T, R extends ChangeReason> = void Function(T value, CommitDetails<R> details);

/// What a [ChangeFunnel.request] did.
enum ChangeOutcome {
  /// The value was already the one asked for (or the one an enclosing
  /// request is changing to): no callback, nothing written.
  unchanged,

  /// The requested value was written. For a controlled key nothing is
  /// written: it means the change was asked and not canceled (the app's own
  /// source decides what the component then shows).
  committed,

  /// The callback's override was written instead (asked and overridden, for
  /// a controlled key).
  overridden,

  /// The callback cancelled: nothing written.
  canceled,

  /// A request for the same key made inside the callback decided; this one
  /// wrote nothing.
  superseded,
}

/// The funnel for one state key: the only way a user or agent change
/// reaches the state. Reading and writing are separated statically, as UI SDK
/// does (`value` + `onValueChange`):
///
/// - **Controlled** ([controlled] is a [Readable], given by the app as
///   `value:`): the funnel only reads it and NEVER writes it, whatever the
///   readable is underneath (a signal, a computed, a store's accessor). A
///   change is asked of the app through [onChange]; the app writes its own
///   source and the component follows. [ChangeDetails.cancel] and
///   [ChangeDetails.override] are accepted; there is nothing to write.
/// - **Uncontrolled** ([controlled] is null): the funnel owns an internal
///   [Signal] and writes it itself after the callback, unless canceled
///   (`defaultValue:` is only its initial value).
///
/// The choice is made by the controller from whether `value` was given,
/// never by looking at the readable's runtime type. A write from outside
/// (the app setting its own source) never passes here and never calls the
/// callback.
///
/// The semantics are UI SDK `kernel/change.ts`, per key:
/// 1. [request] for the value this key is already changing to (an inner
///    echo) → [ChangeOutcome.unchanged], not counted. Otherwise counted as
///    asked; for the current value → [ChangeOutcome.unchanged], no callback.
/// 2. The callback runs with this key changing to `next`.
/// 3. Then: cancelled → nothing, [ChangeOutcome.canceled]; a request for this
///    key made inside the callback → nothing, [ChangeOutcome.superseded];
///    overridden → the override is written, [ChangeOutcome.overridden]
///    ([ChangeOutcome.committed] when it equals `next`); else `next` is
///    written, [ChangeOutcome.committed].
/// 4. The in-flight state is restored in a `finally`.
///
/// When controlled, "written" is "asked and not canceled": the outcome is the
/// one the write would have had, and the component keeps showing the
/// readable until the app updates its source.
///
/// [request] writes only the value; a controller that keeps behavior state
/// with it (an anchor, a highlight) runs the request and those writes in one
/// rill `batch`. Call it only from event handlers, never in build,
/// initState, didUpdateWidget or dispose.
final class ChangeFunnel<T, R extends ChangeReason> {
  /// An uncontrolled funnel over [own], the signal this key owns. A
  /// controller that also accepts a `value` sets [controlled] before each
  /// request.
  ChangeFunnel(Signal<T> own, {this.onChange, bool Function(T a, T b)? equals}) : _own = own, _equals = equals ?? _same;

  /// A funnel with no state of its own: the app's [value] is read, never
  /// written.
  ChangeFunnel.controlled(Readable<T> value, {this.onChange, bool Function(T a, T b)? equals})
    : _own = null,
      _controlled = value,
      _wasControlled = true,
      _equals = equals ?? _same;

  static bool _same(Object? a, Object? b) => a == b;

  final Signal<T>? _own;
  Readable<T>? _controlled;
  bool? _wasControlled;
  GlazeChangeCallback<T, R>? onChange;
  final bool Function(T a, T b) _equals;

  /// The app's `value`, or null when the key is uncontrolled. Set by the
  /// controller before each request, from whether the input was given.
  /// Switching between the two after the first request is a mistake (UI SDK
  /// warns): debug builds assert.
  Readable<T>? get controlled => _controlled;
  set controlled(Readable<T>? value) {
    final now = value != null;
    assert(
      _wasControlled == null || _wasControlled == now,
      'A component switched between controlled (value given) and uncontrolled '
      '(defaultValue) after mount. Decide once for the lifetime of the component.',
    );
    _wasControlled = now;
    _controlled = value;
  }

  /// The state the key reads now: the app's value when controlled, else the
  /// funnel's own signal.
  Readable<T> get current => _controlled ?? _own!;

  /// Whether a change reaches the state: the key is uncontrolled. When
  /// false, changes are only asked for; a controller moves the behavior state
  /// that goes with the value (an anchor, a highlight) only when it is true.
  bool get writes => _controlled == null;

  /// A programmatic write of [value]: no callback, and nothing when
  /// controlled.
  void write(T value) {
    if (_controlled == null) _own!.value = value;
  }

  int _asked = 0;
  bool _isChanging = false;
  T? _changing;

  ChangeOutcome request(T next, {required R reason, required ChangeSource source}) {
    if (_isChanging && _equals(_changing as T, next)) return ChangeOutcome.unchanged;
    final ask = ++_asked;
    if (_equals(current.peek(), next)) return ChangeOutcome.unchanged;
    final details = ChangeDetails<T, R>._(reason, source);
    final outer = _isChanging;
    final outerValue = _changing;
    _isChanging = true;
    _changing = next;
    try {
      onChange?.call(next, details);
    } finally {
      _isChanging = outer;
      _changing = outerValue;
    }
    if (details._canceled) return ChangeOutcome.canceled;
    if (_asked != ask) return ChangeOutcome.superseded;
    if (details._overridden) {
      final value = details._override as T;
      write(value);
      return _equals(value, next) ? ChangeOutcome.committed : ChangeOutcome.overridden;
    }
    write(next);
    return ChangeOutcome.committed;
  }
}
