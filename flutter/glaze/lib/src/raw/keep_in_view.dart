import 'package:flutter/widgets.dart';

/// Scrolls every scrollable around [context] only as far as needed to show
/// it, and not at all when it is already in view: UI SDK `keepInView`, the
/// web's `scrollIntoView({ block: 'nearest', inline: 'nearest' })`. A target
/// larger than the viewport shows its start.
///
/// Plain `Scrollable.ensureVisible` aligns the target to the start of every
/// enclosing scrollable, the page included, so focusing an item that was
/// fully visible would still jump the page.
void keepInView(BuildContext context) {
  Scrollable.ensureVisible(
    context,
    duration: Duration.zero,
    alignmentPolicy: ScrollPositionAlignmentPolicy.keepVisibleAtEnd,
  );
  Scrollable.ensureVisible(
    context,
    duration: Duration.zero,
    alignmentPolicy: ScrollPositionAlignmentPolicy.keepVisibleAtStart,
  );
}
