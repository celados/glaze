/// Enabled items in order (named apart from Flutter's traversal `FocusOrder`): where arrows, Home and End go in a composite
/// widget (a listbox, a menu, a segmented control). Pure index math; the
/// caller moves focus.
final class RovingOrder {
  const RovingOrder({required this.count, required this.isEnabled});

  final int count;
  final bool Function(int index) isEnabled;

  /// The first enabled item from [current] in [step]'s direction, wrapping
  /// with [loop]. At an end without loop, or with nothing enabled, [current].
  int step(int current, int step, {bool loop = true}) {
    var i = current;
    for (var n = 0; n < count; n++) {
      i += step;
      if (i < 0 || i >= count) {
        if (!loop) break;
        i = (i + count) % count;
      }
      if (isEnabled(i)) return i;
    }
    return current;
  }

  /// The first enabled item, or -1.
  int get first {
    for (var i = 0; i < count; i++) {
      if (isEnabled(i)) return i;
    }
    return -1;
  }

  /// The last enabled item, or -1.
  int get last {
    for (var i = count - 1; i >= 0; i--) {
      if (isEnabled(i)) return i;
    }
    return -1;
  }
}
