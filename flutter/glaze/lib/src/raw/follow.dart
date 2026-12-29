import 'package:flutter/widgets.dart';
import 'package:rill_flutter/rill_flutter.dart';

/// The glue every raw widget has between its controller and the tree: a few
/// `watch`es on the controller's committed state, each calling a Flutter-side
/// reaction (move focus, start a ticker, show a portal, announce).
///
/// [bindFollows] stops the watches of the controller bound before and binds
/// the new one; a reaction runs only while its controller is the bound one
/// and the State is mounted, so a first apply still pending (after the frame)
/// for a replaced controller never acts on the new one. The first apply has
/// `previous == null`, as with [ReactiveState.watch].
mixin RawFollow<W extends StatefulWidget> on ReactiveState<W> {
  final _stops = <void Function()>[];
  Object? _bound;

  /// The controller the follows are bound to.
  Object? get followed => _bound;

  /// Binds [controller]: stops what was followed before, then runs [follow],
  /// where the State calls [followOn] for each reaction.
  void bindFollows(Object controller, void Function() follow) {
    stopFollows();
    _bound = controller;
    follow();
  }

  /// Follows [compute] on the bound controller with [apply].
  void followOn<T>(T Function() compute, void Function(T value, T? previous) apply, {String? name}) {
    final controller = _bound;
    _stops.add(
      watch(compute, (value, previous, _) {
        if (!mounted || !identical(controller, _bound)) return;
        apply(value, previous);
      }, name: name),
    );
  }

  /// Stops every follow (dispose, or before binding another controller).
  void stopFollows() {
    for (final stop in _stops) {
      stop();
    }
    _stops.clear();
    _bound = null;
  }
}
