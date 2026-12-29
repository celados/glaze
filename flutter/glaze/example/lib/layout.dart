// The gallery's layout kit: every page is built from the same few blocks, all
// spaced, bordered and rounded with Glaze's own tokens, so a page reads the
// same in the light column and the dark one.
//
//   GalleryPage   intro line + vertical rhythm of Sections / Cases
//   Section       heading, optional description, a CaseGrid of Cases
//   Case          caption (+ description) over a demo surface
//   CaseGrid      cases flow one per row, `half` cases pair up when there is room
//   Cluster       a wrapping row of small components (buttons, badges, ...)
//   DemoColumn    a vertical stack of demo parts
//   Note          a muted caption, for live status next to a demo
import 'package:flutter/widgets.dart';
import 'package:glaze/glaze.dart';

/// The widest a page's content grows (a wide window leaves the rest empty).
const double kPageMaxWidth = 720;

/// The narrowest a `half` case may get; below twice this plus the gap the
/// grid falls back to one case per row.
const double kHalfCaseMinWidth = 240;

/// The text style of secondary copy: captions, descriptions, status lines.
TextStyle mutedCaption(BuildContext context) =>
    context.glaze.text.caption.copyWith(color: context.glaze.colors.mutedForeground);

/// A page: an optional one-line [intro], then [children] (Sections, Cases,
/// CaseGrids) one under the other at the section rhythm.
class GalleryPage extends StatelessWidget {
  const GalleryPage({super.key, this.intro, required this.children});
  final String? intro;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    spacing: context.glaze.spacing.space6,
    children: [
      if (intro != null) Text(intro!, style: mutedCaption(context)),
      ...children,
    ],
  );
}

/// A titled group of cases.
class Section extends StatelessWidget {
  const Section(this.title, this.children, {super.key, this.description});
  final String title;
  final String? description;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    final t = context.glaze;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: t.spacing.space3,
      children: [
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: t.spacing.space1,
          children: [
            Text(title, style: t.text.subtitle.weight(GlazeWeight.semibold)),
            if (description != null) Text(description!, style: mutedCaption(context)),
          ],
        ),
        CaseGrid(children: children),
      ],
    );
  }
}

/// Lays [children] out one per row; a [Case] with `half: true` pairs with the
/// next half case when the width allows two of at least [kHalfCaseMinWidth].
/// A pair is one row, tops aligned.
class CaseGrid extends StatelessWidget {
  const CaseGrid({super.key, required this.children});
  final List<Widget> children;

  static bool _isHalf(Widget w) => w is Case && w.half;

  @override
  Widget build(BuildContext context) {
    final gap = context.glaze.spacing.space4;
    return LayoutBuilder(
      builder: (context, box) {
        final twoUp = box.maxWidth >= kHalfCaseMinWidth * 2 + gap;
        final rows = <Widget>[];
        for (var i = 0; i < children.length; i++) {
          final child = children[i];
          if (!twoUp || !_isHalf(child)) {
            rows.add(child);
            continue;
          }
          final next = i + 1 < children.length && _isHalf(children[i + 1]) ? children[++i] : null;
          rows.add(
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: gap,
              children: [
                Expanded(child: child),
                Expanded(child: next ?? const SizedBox.shrink()),
              ],
            ),
          );
        }
        return Column(crossAxisAlignment: CrossAxisAlignment.stretch, spacing: gap, children: rows);
      },
    );
  }
}

/// One state or variant: a [label] caption, an optional [description], and the
/// demo on a [DemoSurface]. [bare] drops the surface for demos that draw their
/// own box (a card, a scroller); [flush] keeps it but removes the padding, for
/// demos that fill it edge to edge (a table). [half] lets it share a row.
class Case extends StatelessWidget {
  const Case(
    this.label,
    this.child, {
    super.key,
    this.description,
    this.half = false,
    this.bare = false,
    this.flush = false,
  });
  final String label;
  final String? description;
  final Widget child;
  final bool half;
  final bool bare;
  final bool flush;

  @override
  Widget build(BuildContext context) {
    final t = context.glaze;
    final Widget body = bare
        ? Align(alignment: Alignment.topLeft, child: child)
        : DemoSurface(padding: flush ? EdgeInsets.zero : null, clip: flush, child: child);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: t.spacing.space2,
      children: [
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: t.spacing.space1,
          children: [
            Text(label, style: t.text.caption),
            if (description != null) Text(description!, style: mutedCaption(context)),
          ],
        ),
        body,
      ],
    );
  }
}

/// The canvas a demo sits on: the card color, a token border and radius, token
/// padding. It reads against the page in both themes.
class DemoSurface extends StatelessWidget {
  const DemoSurface({super.key, required this.child, this.padding, this.clip = false});
  final Widget child;

  /// Replaces the token padding (`space4`); `EdgeInsets.zero` for demos that
  /// fill the surface edge to edge.
  final EdgeInsetsGeometry? padding;

  /// Clips the demo to the rounded corners.
  final bool clip;

  @override
  Widget build(BuildContext context) {
    final t = context.glaze;
    final radius = BorderRadius.circular(t.shape.container);
    return DecoratedBox(
      decoration: BoxDecoration(
        color: t.colors.card,
        border: Border.all(color: t.colors.border),
        borderRadius: radius,
      ),
      child: ClipRRect(
        borderRadius: clip ? radius : BorderRadius.zero,
        child: Padding(
          padding: padding ?? EdgeInsets.all(t.spacing.space4),
          child: Align(alignment: Alignment.topLeft, child: child),
        ),
      ),
    );
  }
}

/// A wrapping row of small components at the token gap.
class Cluster extends StatelessWidget {
  const Cluster({super.key, required this.children, this.spacing, this.align = WrapCrossAlignment.center});
  final List<Widget> children;
  final double? spacing;
  final WrapCrossAlignment align;

  @override
  Widget build(BuildContext context) {
    final gap = spacing ?? context.glaze.spacing.space2;
    return Wrap(spacing: gap, runSpacing: gap, crossAxisAlignment: align, children: children);
  }
}

/// A vertical stack of demo parts at the token gap (default `space3`).
class DemoColumn extends StatelessWidget {
  const DemoColumn({super.key, required this.children, this.spacing, this.stretch = false});
  final List<Widget> children;
  final double? spacing;
  final bool stretch;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: stretch ? CrossAxisAlignment.stretch : CrossAxisAlignment.start,
    spacing: spacing ?? context.glaze.spacing.space3,
    children: children,
  );
}

/// A muted caption line, for a live status beside a demo.
class Note extends StatelessWidget {
  const Note(this.text, {super.key});
  final String text;
  @override
  Widget build(BuildContext context) => Text(text, style: mutedCaption(context));
}

/// The gallery's code face (bundled in `fonts/`, as Waytap bundles it).
const kGalleryMono = <String>['GeistMono'];
