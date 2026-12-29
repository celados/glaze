import 'package:rill/rill.dart';

import 'change.dart';

/// The open state of a layer (a popover, a dialog, a menu): the caller's
/// controlled `open` readable (read, never written) or its own signal
/// (uncontrolled, starting at `initial`), and the one funnel a user or agent
/// change to it passes through. Controllers own one and give it their reason enum.
///
/// The signal source derives the caller's readable (or null) from the controller's
/// inputs; [onChange] is read when asked ([request]), so a controller hands
/// it the configuration it has now.
final class OpenState<R extends ChangeReason> {
  OpenState({required this._signal, required this._onChange, bool initial = false, String name = 'open'})
    : _own = signal(initial, name: name) {
    open = computed(() => (_signal.value ?? _own).value, name: name);
  }

  final Readable<Readable<bool>?> _signal;
  final GlazeChangeCallback<bool, R>? Function() _onChange;
  final Signal<bool> _own;
  late final ChangeFunnel<bool, R> _funnel = ChangeFunnel(_own);

  /// Whether the layer is open (reactive).
  late final Computed<bool> open;

  /// The state in use now (not reactive): the caller's readable, else the
  /// state's own. A layer's presence follows it.
  Readable<bool> get current => _signal.peek() ?? _own;

  /// Asks to open or close through the funnel.
  ChangeOutcome request(bool next, {required R reason, required ChangeSource source}) {
    _funnel
      ..controlled = _signal.peek()
      ..onChange = _onChange();
    return _funnel.request(next, reason: reason, source: source);
  }
}
