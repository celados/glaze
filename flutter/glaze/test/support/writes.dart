import 'package:glaze/behavior.dart';
import 'package:rill/rill.dart';

/// The controlled shape an old two-way `x: signal` becomes: a change
/// callback that runs [then] first (it may cancel), and, unless it canceled,
/// writes [source]. `value: s, onValueChange: writes(s)` is
/// `value: s, onValueChange: (v, _) => s.value = v` with a hook for the
/// test's own log.
GlazeChangeCallback<T, R> writes<T, R extends ChangeReason>(Signal<T> source, [GlazeChangeCallback<T, R>? then]) =>
    (next, details) {
      then?.call(next, details);
      if (!details.canceled) source.value = next;
    };

/// [writes] for a source that may be absent: no source means the component is
/// uncontrolled and the callback is just [then].
GlazeChangeCallback<T, R>? writeThrough<T, R extends ChangeReason>(
  Signal<T>? source, [
  GlazeChangeCallback<T, R>? then,
]) => source == null ? then : writes<T, R>(source, then);
