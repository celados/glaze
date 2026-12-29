import 'package:flutter/widgets.dart';
import 'package:glaze/glaze.dart';

import '../layout.dart';

/// The smooth scroll gallery page: nothing here is wired in. `GlazeTheme`
/// installs `GlazeScrollBehavior` at the root, so every scrollable glides on
/// a mouse wheel; trackpad, keys, drag and reduced motion are unchanged.
class SmoothScrollPage extends StatelessWidget {
  const SmoothScrollPage({super.key});

  @override
  Widget build(BuildContext context) {
    final t = context.glaze;
    return GalleryPage(
      intro:
          'Mouse-wheel ticks glide to a target (a lerp of 0.1 per 60 Hz frame, as the web\'s Lenis) and later ticks '
          'retarget and add up. Trackpad, keyboard, drag, scrollbars and animateTo are Flutter\'s own; reduced motion '
          'scrolls at once. A list that cannot scroll further hands the tick to the one around it.',
      children: [
        Section('Lists', [
          Case(
            'Vertical',
            _Box(child: ListView.builder(itemCount: 60, itemBuilder: _row)),
            description: 'Wheel it.',
            bare: true,
          ),
          Case(
            'Horizontal',
            SizedBox(
              height: _kStripHeight,
              child: DecoratedBox(
                decoration: _frame(t),
                child: ListView.builder(
                  scrollDirection: Axis.horizontal,
                  itemCount: 40,
                  itemBuilder: (context, i) => SizedBox(
                    width: _kStripItemWidth,
                    child: Center(child: Text('Tab $i')),
                  ),
                ),
              ),
            ),
            description: 'A wheel scrolls along it.',
            bare: true,
          ),
        ]),
        Section('Nesting and opt-out', [
          Case(
            'Nested',
            _Box(
              child: ListView(
                children: [
                  SizedBox(
                    height: _kInnerListHeight,
                    child: ListView.builder(itemCount: 20, itemBuilder: _row),
                  ),
                  for (var i = 0; i < 20; i++) _row(context, i + 100),
                ],
              ),
            ),
            description: 'The inner list first, then the page.',
            bare: true,
          ),
          Case(
            'Opted out',
            _Box(
              child: ScrollConfiguration(
                behavior: const GlazeScrollBehavior(smoothWheel: false),
                child: ListView.builder(itemCount: 60, itemBuilder: _row),
              ),
            ),
            description: 'GlazeScrollBehavior(smoothWheel: false) steps.',
            bare: true,
          ),
        ]),
      ],
    );
  }

  static Widget _row(BuildContext context, int i) => Builder(
    builder: (context) {
      final s = context.glaze.spacing;
      return Padding(
        padding: EdgeInsets.symmetric(horizontal: s.space3, vertical: s.space2),
        child: Text('Row $i'),
      );
    },
  );

  static BoxDecoration _frame(GlazeThemeData t) => BoxDecoration(
    color: t.colors.card,
    border: Border.all(color: t.colors.border),
    borderRadius: BorderRadius.circular(t.shape.container),
  );
}

/// Scroll viewports need a bounded size to scroll in.
const double _kBoxHeight = 200;
const double _kStripHeight = 64;
const double _kStripItemWidth = 96;
const double _kInnerListHeight = 120;

class _Box extends StatelessWidget {
  const _Box({required this.child});
  final Widget child;
  @override
  Widget build(BuildContext context) => SizedBox(
    height: _kBoxHeight,
    child: DecoratedBox(decoration: SmoothScrollPage._frame(context.glaze), child: child),
  );
}
