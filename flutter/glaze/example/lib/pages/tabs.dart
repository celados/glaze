import 'package:flutter/widgets.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../layout.dart';

const _sections = [
  GlazeTab(value: 'general', label: 'General', icon: iconSettings),
  GlazeTab(value: 'sync', label: 'Sync', icon: iconRefreshCw),
  GlazeTab(value: 'shortcuts', label: 'Shortcuts', icon: iconCommand),
  GlazeTab(value: 'about', label: 'About', icon: iconInfo),
];

Widget _text(BuildContext context, String v) =>
    Padding(padding: const EdgeInsets.only(top: 12), child: Text('Panel: $v'));

/// The Tabs gallery page: an app's settings bar, both variants, activation,
/// orientation and disabled tabs (hover, arrows, Home / End, Tab for the ring).
class TabsPage extends StatefulWidget {
  const TabsPage({super.key});
  @override
  State<TabsPage> createState() => _TabsPageState();
}

class _TabsPageState extends State<TabsPage> {
  final _settings = signal<String?>('general', name: 'gallery.tabs.settings');
  final _auto = signal<String?>('day', name: 'gallery.tabs.auto');

  @override
  Widget build(BuildContext context) {
    final plain = [
      const GlazeTab(value: 'day', label: 'Day'),
      const GlazeTab(value: 'week', label: 'Week'),
      GlazeTab(value: 'month', label: 'Month', disabled: Readable.constant(true)),
      const GlazeTab(value: 'year', label: 'Year'),
    ];
    return GalleryPage(
      intro: 'Tabs in a subtle or underline look, horizontal or vertical, with a panel under each.',
      children: [
        Section('Horizontal', [
          Case(
            'A settings bar',
            GlazeTabs<String>(
              items: _sections,
              value: _settings,
              onValueChange: (v, _) => _settings.value = v,
              variant: GlazeTabsVariant.underline,
              semanticLabel: 'Settings',
              panel: _text,
            ),
            description: 'Underline, with icons.',
          ),
          Case(
            'Subtle with icons',
            GlazeTabs<String>(items: _sections, defaultValue: 'sync', semanticLabel: 'Sections', panel: _text),
            description: 'Manual activation: arrows move, Enter or Space selects.',
          ),
          Case(
            'Subtle, automatic activation',
            GlazeTabs<String>(
              items: plain,
              value: _auto,
              onValueChange: (v, _) => _auto.value = v,
              activation: GlazeTabsActivation.automatic,
              semanticLabel: 'Range',
              panel: _text,
            ),
            description: 'One tab is disabled.',
          ),
          Case(
            'Underline',
            GlazeTabs<String>(
              items: plain,
              defaultValue: 'week',
              variant: GlazeTabsVariant.underline,
              semanticLabel: 'Range underline',
              panel: _text,
            ),
            description: 'One tab is disabled.',
          ),
          Case('Nothing selected', GlazeTabs<String>(items: plain, semanticLabel: 'None', panel: _text)),
          Case(
            'Compact',
            GlazeTabs<String>(
              items: plain,
              defaultValue: 'day',
              size: GlazeSizeName.compact,
              variant: GlazeTabsVariant.underline,
              semanticLabel: 'Compact',
              panel: _text,
            ),
            description: 'Pinned size.',
          ),
        ]),
        Section('Vertical', [
          Case(
            'Subtle',
            GlazeTabs<String>(
              items: _sections,
              defaultValue: 'general',
              orientation: Axis.vertical,
              semanticLabel: 'Vertical',
              panel: _text,
            ),
          ),
          Case(
            'Underline',
            GlazeTabs<String>(
              items: _sections,
              defaultValue: 'sync',
              orientation: Axis.vertical,
              variant: GlazeTabsVariant.underline,
              semanticLabel: 'Vertical underline',
              panel: _text,
            ),
          ),
          Case('Selected values', Reactive(builder: (context) => Note('${_settings.value}  ·  ${_auto.value}'))),
        ]),
      ],
    );
  }
}
