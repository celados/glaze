import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart' show WidgetInput;

// The library's fallbacks for an input left null: one shared constant each,
// so a default keeps its identity across rebuilds. Callers pass their own
// fixed inputs as `Readable.constant(v)`.
final Readable<bool> glazeNo = Readable.constant(false, name: 'glaze.false');
final Readable<bool> glazeYes = Readable.constant(true, name: 'glaze.true');

extension GlazeReadableOr on Readable<bool>? {
  /// The readable, or a constant `false`.
  Readable<bool> get orNo => this ?? glazeNo;
}

/// A [WidgetInput] holding a [Readable] a widget was given, read through
/// both levels. Watchers and computeds that read [now] track the swap as well
/// as the value: a rebuild passing another instance re-runs them.
///
/// Create it with `input(widget.x, name: '…')` in a `ReactiveState` and call
/// `sync(widget.x)` in `didUpdateWidget` after `super`.
extension GlazeReadableInput<T> on WidgetInput<Readable<T>> {
  /// The current instance's value, tracked.
  T get now => readable.value.value;

  /// The current instance's value, untracked (initial values of motions).
  T get peekNow => readable.peek().peek();
}
