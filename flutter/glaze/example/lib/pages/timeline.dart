import 'package:flutter/widgets.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';

import '../layout.dart';

/// The Timeline gallery page: an app's History and Changes lists, and every
/// status.
class TimelinePage extends StatefulWidget {
  const TimelinePage({super.key});
  @override
  State<TimelinePage> createState() => _TimelinePageState();
}

class _TimelinePageState extends State<TimelinePage> {
  // A step that advances: press "Advance" to move the run on.
  final _step = signal(GlazeTimelineStatus.current, name: 'gallery.timeline.step');
  final _next = signal(GlazeTimelineStatus.upcoming, name: 'gallery.timeline.next');

  void _advance() {
    _step.value = GlazeTimelineStatus.complete;
    _next.value = GlazeTimelineStatus.current;
  }

  static final _complete = Readable.constant(GlazeTimelineStatus.complete);

  @override
  Widget build(BuildContext context) {
    final history = <GlazeTimelineItem>[
      GlazeTimelineItem(
        label: 'Connected to Tokyo',
        time: 'Today, 2:32 PM',
        description: 'Route via the proxy group, 38 ms.',
        status: _complete,
      ),
      GlazeTimelineItem(
        label: 'Subscription refreshed',
        time: 'Today, 2:20 PM',
        description: '3 nodes added, 1 removed.',
        status: _complete,
      ),
      GlazeTimelineItem(
        label: 'Rejoining the tailnet',
        time: 'Today, 1:58 PM',
        status: Readable.constant(GlazeTimelineStatus.current),
      ),
      GlazeTimelineItem(
        label: 'Proxy failed to start',
        time: 'Yesterday, 5:05 PM',
        description: 'Port 7890 is already in use by another process.',
        status: Readable.constant(GlazeTimelineStatus.failed),
      ),
      GlazeTimelineItem(label: 'First run', time: 'Yesterday, 9:12 AM', status: _complete),
    ];

    final changes = <GlazeTimelineItem>[
      for (final (i, (summary, time)) in [
        ('Mode changed to Rule', 'Just now'),
        ('Added 4 rules to Work', '10 min ago'),
        ('Renamed group Travel to Trips', 'Yesterday'),
      ].indexed)
        GlazeTimelineItem(
          id: i,
          label: summary,
          time: time,
          trailing: (context) => GlazeButton(label: 'Revert', variant: GlazeButtonVariant.ghost, onPressed: () {}),
        ),
    ];

    return GalleryPage(
      intro: 'Events along a rail: done, current, failed and upcoming markers, optional trailing actions.',
      children: [
        Section('Feeds', [
          Case(
            'History',
            GlazeTimeline(items: history, semanticLabel: 'History'),
            description: 'Done, current, failed.',
          ),
          Case(
            'Changes',
            GlazeTimeline(items: changes, semanticLabel: 'Changes'),
            description: 'A trailing Revert on each row.',
          ),
        ]),
        Section('Statuses', [
          Case(
            'Every status',
            GlazeTimeline(
              semanticLabel: 'Statuses',
              items: [
                GlazeTimelineItem(
                  label: 'No status',
                  status: Readable.constant(GlazeTimelineStatus.none),
                  description: 'A plain dot.',
                ),
                GlazeTimelineItem(label: 'Complete', status: _complete, description: 'Accent marker and line.'),
                GlazeTimelineItem(
                  label: 'Current',
                  status: Readable.constant(GlazeTimelineStatus.current),
                  description: 'Ringed marker, semibold.',
                ),
                GlazeTimelineItem(
                  label: 'Upcoming',
                  status: Readable.constant(GlazeTimelineStatus.upcoming),
                  description: 'Hollow.',
                ),
                GlazeTimelineItem(
                  label: 'Failed',
                  status: Readable.constant(GlazeTimelineStatus.failed),
                  description: 'Danger.',
                ),
                const GlazeTimelineItem(label: 'Custom glyph', icon: iconFolder),
              ],
            ),
            half: true,
          ),
          Case(
            'Live status',
            DemoColumn(
              spacing: context.glaze.spacing.space3,
              children: [
                GlazeTimeline(
                  semanticLabel: 'Run',
                  items: [
                    GlazeTimelineItem(label: 'Download', status: _complete, time: '0:04'),
                    GlazeTimelineItem(label: 'Install', status: _step, time: '0:12'),
                    GlazeTimelineItem(label: 'Restart', status: _next),
                  ],
                ),
                GlazeButton(label: 'Advance', variant: GlazeButtonVariant.secondary, onPressed: _advance),
              ],
            ),
            description: 'Advance moves the run on.',
            half: true,
          ),
          Case(
            'Long text wraps',
            GlazeTimeline(
              semanticLabel: 'Long',
              items: [
                GlazeTimelineItem(
                  label: 'A rather long event title that has to wrap onto a second line',
                  status: _complete,
                  time: 'Today, 2:32 PM',
                  description:
                      'And a description that runs long enough to wrap across several lines of the narrow column.',
                ),
                GlazeTimelineItem(label: 'Next', status: Readable.constant(GlazeTimelineStatus.current)),
              ],
            ),
            half: true,
          ),
        ]),
      ],
    );
  }
}
