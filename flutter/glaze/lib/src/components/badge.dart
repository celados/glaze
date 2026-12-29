import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../theme/theme.dart';

/// The looks of `badge()` (`src/stylex/badge.ts`).
enum GlazeBadgeVariant {
  /// A 15% tint of the accent behind the label (FF's neutral fill when gray).
  solid,

  /// A neutral 1px outline with a colored dot before the label.
  dot,
}

/// The Fluid Functionalism Badge (`src/components/badge.tsx`,
/// `src/styles/badge.stylex.ts`): a short label for status, category or
/// metadata, 24px tall (20px compact), on the caption role.
///
/// The accent is [status] (danger, success, warning, info), or any [accent]
/// color, or neither for FF's neutral badge. Text never takes the accent: it
/// stays on the foreground so contrast holds on every color. The solid tint is
/// the accent mixed 15% into the page background, so one accent serves light
/// and dark.
///
/// A badge whose text changes passes [GlazeBadge.live]: only the label leaf
/// rebuilds.
class GlazeBadge extends StatelessWidget {
  /// A badge with a fixed [label].
  const GlazeBadge({
    super.key,
    required String this.label,
    this.variant = GlazeBadgeVariant.solid,
    this.status,
    this.accent,
    this.highContrast = false,
    this.semanticLabel,
  }) : liveLabel = null;

  /// A badge whose label is a [Readable] (a count, a state).
  const GlazeBadge.live({
    super.key,
    required Readable<String> label,
    this.variant = GlazeBadgeVariant.solid,
    this.status,
    this.accent,
    this.highContrast = false,
    this.semanticLabel,
  }) : liveLabel = label,
       // ignore: prefer_initializing_formals
       label = null;

  /// The label text (null for [GlazeBadge.live]).
  final String? label;

  /// The changing label of [GlazeBadge.live].
  final Readable<String>? liveLabel;

  /// [GlazeBadgeVariant.solid] or [GlazeBadgeVariant.dot].
  final GlazeBadgeVariant variant;

  /// The status accent (the web's `color: 'danger' | ...`); null is neutral.
  final GlazeStatus? status;

  /// An arbitrary accent (an imported brand's primary); wins over [status].
  final Color? accent;

  /// Radix's high contrast: the tint and the dot come from step 12.
  final bool highContrast;

  /// Overrides the announced text (default the label).
  final String? semanticLabel;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final c = t.colors;
    final size = t.size;
    final dot = variant == GlazeBadgeVariant.dot;

    Color? tone;
    if (accent != null) {
      tone = accent;
    } else if (status != null) {
      final s = t.status(status!);
      tone = highContrast ? s.high : s.primary;
    }
    final tinted = tone != null;

    final Color fill = dot
        ? const Color(0x00000000)
        : tinted
        ? Color.lerp(c.background, tone, 0.15)!
        : c.accent;

    final style = t.text.caption.copyWith(color: c.foreground);
    final text = liveLabel == null
        ? Text(label!, style: style, maxLines: 1, softWrap: false)
        : Reactive(builder: (context) => Text(liveLabel!.value, style: style, maxLines: 1, softWrap: false));

    final body = Row(
      mainAxisSize: MainAxisSize.min,
      spacing: size.badgeGap,
      children: [
        if (dot)
          ExcludeSemantics(
            child: Container(
              width: size.badgeDot,
              height: size.badgeDot,
              decoration: BoxDecoration(shape: BoxShape.circle, color: tinted ? tone : c.mutedForeground),
            ),
          ),
        text,
      ],
    );

    final badge = DecoratedBox(
      decoration: BoxDecoration(
        color: fill,
        borderRadius: BorderRadius.circular(t.shape.item),
        border: dot ? Border.all(color: c.border) : null,
      ),
      child: SizedBox(
        height: size.badgeHeight,
        child: Padding(
          // The outline sits inside the border box: padding is the same as
          // the web's border-box width.
          padding: EdgeInsets.symmetric(horizontal: size.badgePx - (dot ? 1 : 0)),
          child: Center(widthFactor: 1, child: body),
        ),
      ),
    );

    if (semanticLabel == null) return Semantics(container: true, child: badge);
    return Semantics(container: true, label: semanticLabel, excludeSemantics: true, child: badge);
  }
}
