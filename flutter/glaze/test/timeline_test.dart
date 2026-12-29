import 'dart:ui' show Tristate;

import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';

import 'golden.dart';

const _size = Size(300, 420);

List<GlazeTimelineItem> _all() => [
  const GlazeTimelineItem(label: 'No status', description: 'A plain dot.'),
  GlazeTimelineItem(
    label: 'Complete',
    time: 'Today, 2:32 PM',
    description: 'Accent marker and line.',
    status: Readable.constant(GlazeTimelineStatus.complete),
  ),
  GlazeTimelineItem(label: 'Current', time: 'Today, 1:58 PM', status: Readable.constant(GlazeTimelineStatus.current)),
  GlazeTimelineItem(label: 'Upcoming', status: Readable.constant(GlazeTimelineStatus.upcoming)),
  GlazeTimelineItem(
    label: 'Failed',
    description: 'Port in use.',
    status: Readable.constant(GlazeTimelineStatus.failed),
  ),
  const GlazeTimelineItem(label: 'Custom glyph', icon: iconFolder),
];

void main() {
  for (final mode in modes) {
    testWidgets('every status (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        SizedBox(width: 260, child: GlazeTimeline(items: _all())),
        mode: mode,
        size: _size,
      );
      await expectGolden(tester, 'timeline/statuses-${mode.name}');
    });

    testWidgets('a trailing action and long text (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        SizedBox(
          width: 280,
          child: GlazeTimeline(
            items: [
              GlazeTimelineItem(
                label: 'Mode changed to Rule',
                time: 'Just now',
                trailing: (context) =>
                    GlazeButton(label: 'Revert', variant: GlazeButtonVariant.ghost, onPressed: () {}),
              ),
              GlazeTimelineItem(
                label: 'A rather long event title that has to wrap onto a second line',
                time: 'Today',
                description: 'A description that runs long enough to wrap across several lines of the column.',
                status: Readable.constant(GlazeTimelineStatus.complete),
              ),
              GlazeTimelineItem(label: 'Last', status: Readable.constant(GlazeTimelineStatus.current)),
            ],
          ),
        ),
        mode: mode,
        size: _size,
      );
      await expectGolden(tester, 'timeline/trailing-${mode.name}');
    });
  }

  testWidgets('semantics: list, items in order, the current one selected', (tester) async {
    final handle = tester.ensureSemantics();
    await pumpGlaze(
      tester,
      SizedBox(
        width: 260,
        child: GlazeTimeline(semanticLabel: 'History', items: _all()),
      ),
      size: _size,
    );
    expect(find.bySemanticsLabel('History'), findsOneWidget);
    final labels = ['No status', 'Complete', 'Current', 'Upcoming', 'Failed', 'Custom glyph'];
    double? lastY;
    for (final l in labels) {
      final y = tester.getTopLeft(find.bySemanticsLabel(l)).dy;
      if (lastY != null) expect(y, greaterThan(lastY), reason: l);
      lastY = y;
    }
    final current = tester.getSemantics(find.bySemanticsLabel('Current'));
    expect(current.value, 'Today, 1:58 PM, Current');
    expect(current.flagsCollection.isSelected, isNot(Tristate.none));
    expect(tester.getSemantics(find.bySemanticsLabel('Complete')).value, 'Today, 2:32 PM, Complete');
    expect(tester.getSemantics(find.bySemanticsLabel('Complete')).hint, 'Accent marker and line.');
    expect(tester.getSemantics(find.bySemanticsLabel('Failed')).value, 'Failed');
    handle.dispose();
  });

  testWidgets('long text wraps inside the column', (tester) async {
    await pumpGlaze(
      tester,
      const SizedBox(
        width: 200,
        child: GlazeTimeline(
          items: [
            GlazeTimelineItem(
              label: 'A rather long event title that has to wrap onto a second line',
              description: 'A description that runs long enough to wrap across several lines.',
            ),
          ],
        ),
      ),
      size: const Size(320, 240),
    );
    final title = tester.getRect(find.textContaining('A rather long'));
    final column = tester.getRect(find.byType(GlazeTimeline));
    expect(title.height, greaterThan(2 * 20 * 1.2));
    expect(title.right, lessThanOrEqualTo(column.right + 0.5));
    expect(tester.takeException(), isNull);
  });

  testWidgets('a trailing action keeps the title line and takes presses', (tester) async {
    var pressed = 0;
    await pumpGlaze(
      tester,
      SizedBox(
        width: 320,
        child: GlazeTimeline(
          items: [
            GlazeTimelineItem(
              label: 'Mode changed to Rule',
              time: 'Just now',
              trailing: (context) =>
                  GlazeButton(label: 'Revert', variant: GlazeButtonVariant.ghost, onPressed: () => pressed++),
            ),
          ],
        ),
      ),
      size: const Size(340, 120),
    );
    final title = tester.getRect(find.text('Mode changed to Rule'));
    final time = tester.getRect(find.text('Just now'));
    final button = tester.getRect(find.byType(GlazeButton));
    // The harness draws at 2x: the time sits 2px under the 20px title line.
    final k = 2.0;
    expect((time.top - title.center.dy) / k, lessThan(14));
    expect(button.center.dy, closeTo(title.center.dy, k));
    await tester.tapAt(button.center);
    await tester.pump();
    expect(pressed, 1);
  });

  testWidgets('a live status change rebuilds no event', (tester) async {
    final status = signal(GlazeTimelineStatus.upcoming);
    var builds = 0;
    GlazeTimelineItem item(String l, Readable<GlazeTimelineStatus> s) => GlazeTimelineItem(
      label: l,
      status: s,
      trailing: (context) {
        builds++;
        return const SizedBox(width: 10, height: 10);
      },
    );
    await pumpGlaze(
      tester,
      SizedBox(
        width: 260,
        child: GlazeTimeline(
          items: [
            item('A', Readable.constant(GlazeTimelineStatus.complete)),
            item('B', status),
            item('C', Readable.constant(GlazeTimelineStatus.upcoming)),
          ],
        ),
      ),
      size: _size,
    );
    final before = builds;
    expect(before, 3);
    status.value = GlazeTimelineStatus.current;
    await tester.pump();
    status.value = GlazeTimelineStatus.complete;
    await tester.pump();
    expect(builds, before);
    expect(tester.takeException(), isNull);
  });

  testWidgets('a live status change relabels the event', (tester) async {
    final handle = tester.ensureSemantics();
    final status = signal(GlazeTimelineStatus.upcoming);
    await pumpGlaze(
      tester,
      GlazeTimeline(
        items: [GlazeTimelineItem(label: 'Step', status: status)],
      ),
    );
    expect(tester.getSemantics(find.bySemanticsLabel('Step')).value, 'Upcoming');
    status.value = GlazeTimelineStatus.current;
    await tester.pump();
    expect(tester.getSemantics(find.bySemanticsLabel('Step')).value, 'Current');
    handle.dispose();
  });
}
