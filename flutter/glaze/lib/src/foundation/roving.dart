import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../behavior/roving_order.dart';

/// Roving focus over a list of items (WAI-ARIA composite widgets, as UI SDK
/// builds them): arrow keys move focus between [nodes] in order, Home and End
/// go to the ends. Only one item is in the Tab order (the item decides, with
/// `skipTraversal` on the others).
///
/// Sits above the items; key events bubble up to it from the focused item.
/// [nodes] is read at key time, so items may come and go.
class GlazeRovingFocus extends StatelessWidget {
  const GlazeRovingFocus({
    super.key,
    required this.nodes,
    required this.child,
    this.axis,
    this.loop = true,
    this.onMove,
    this.isEnabled,
  });

  /// Focus nodes of the items, in order.
  final List<FocusNode> Function() nodes;
  final Widget child;

  /// Arrows of this axis move; null takes both (UI SDK's nav-style lists).
  final Axis? axis;

  /// Past the last item goes to the first.
  final bool loop;

  /// Whether item [i] can take focus (disabled items are skipped).
  final bool Function(int i)? isEnabled;

  /// After focus moved to item [i] (a segmented control selecting on arrow).
  final ValueChanged<int>? onMove;

  @override
  Widget build(BuildContext context) => Focus(
    canRequestFocus: false,
    skipTraversal: true,
    onKeyEvent: (node, event) {
      if (event is! KeyDownEvent && event is! KeyRepeatEvent) return KeyEventResult.ignored;
      final list = nodes();
      final current = list.indexWhere((n) => n.hasPrimaryFocus);
      if (current < 0) return KeyEventResult.ignored;
      final key = event.logicalKey;
      final rtl = Directionality.maybeOf(context) == TextDirection.rtl;
      int? step;
      final vertical = axis == null || axis == Axis.vertical;
      final horizontal = axis == null || axis == Axis.horizontal;
      if (vertical && key == LogicalKeyboardKey.arrowDown) step = 1;
      if (vertical && key == LogicalKeyboardKey.arrowUp) step = -1;
      if (horizontal && key == LogicalKeyboardKey.arrowRight) step = rtl ? -1 : 1;
      if (horizontal && key == LogicalKeyboardKey.arrowLeft) step = rtl ? 1 : -1;
      final order = RovingOrder(count: list.length, isEnabled: isEnabled ?? (_) => true);
      int? target;
      if (step != null) {
        // At an end without loop: the key is still ours.
        target = order.step(current, step, loop: loop);
      } else if (key == LogicalKeyboardKey.home) {
        target = order.first < 0 ? null : order.first;
      } else if (key == LogicalKeyboardKey.end) {
        target = order.last < 0 ? null : order.last;
      } else {
        return KeyEventResult.ignored;
      }
      if (target != null && target != current) {
        list[target].requestFocus();
        onMove?.call(target);
      }
      return KeyEventResult.handled;
    },
    child: child,
  );
}
