import 'package:flutter/widgets.dart';

import '../theme/theme.dart';

/// Fluid Functionalism's shortcut keycaps (src/styles/kbd.stylex.ts): one cap
/// per key (`⌘J` is two caps), 2px apart, tinted with `colors.hover`, set in
/// the footnote size in `colors.mutedForeground`; `shape.kbd` corners, a
/// `size.commandCapSize` square at least.
///
/// [inverted] is the cap on a dark surface (a tooltip): 15% of the page
/// color as the tint, the page color as the ink.
///
/// [keys] are split per character unless given as a list (`['⌘', 'Enter']`).
/// Announced as [semanticLabel] (default the keys joined), or hidden with
/// `semanticLabel: ''`.
class GlazeKbd extends StatelessWidget {
  GlazeKbd(String keys, {super.key, this.semanticLabel, this.inverted = false}) : keys = keys.characters.toList();

  /// One cap per entry.
  const GlazeKbd.keys(this.keys, {super.key, this.semanticLabel, this.inverted = false});

  final List<String> keys;
  final String? semanticLabel;

  /// The cap on an inverted (ink) surface.
  final bool inverted;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final caps = Row(
      mainAxisSize: MainAxisSize.min,
      spacing: 2,
      children: [
        for (final k in keys)
          Container(
            height: t.size.commandCapSize,
            constraints: BoxConstraints(minWidth: t.size.commandCapSize),
            padding: const EdgeInsets.symmetric(horizontal: 4),
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: inverted ? t.colors.background.withValues(alpha: 0.15) : t.colors.hover,
              borderRadius: BorderRadius.circular(t.shape.kbd),
            ),
            child: Text(
              k,
              style: t.text.footnote.copyWith(color: inverted ? t.colors.background : t.colors.mutedForeground),
            ),
          ),
      ],
    );
    final label = semanticLabel ?? keys.join();
    return label.isEmpty
        ? ExcludeSemantics(child: caps)
        : Semantics(
            label: label,
            child: ExcludeSemantics(child: caps),
          );
  }
}
