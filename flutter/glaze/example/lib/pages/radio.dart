import 'package:flutter/widgets.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../layout.dart';

/// The Radio gallery page: the states, orientation, and an app's proxy mode.
class RadioPage extends StatefulWidget {
  const RadioPage({super.key});
  @override
  State<RadioPage> createState() => _RadioPageState();
}

class _RadioPageState extends State<RadioPage> {
  final _mode = signal<String?>('rule', name: 'gallery.radio.mode');

  @override
  Widget build(BuildContext context) {
    final locked = Readable.constant(true);
    return GalleryPage(
      intro: 'One choice from a group. Hover, Tab for the ring, arrows move and check.',
      children: [
        Section('Groups', [
          const Case(
            'Checked',
            GlazeRadioGroup<String>(
              defaultValue: 'b',
              semanticLabel: 'Speed',
              items: [
                GlazeRadio(value: 'a', label: 'Standard'),
                GlazeRadio(value: 'b', label: 'Express'),
                GlazeRadio(value: 'c', label: 'Overnight'),
              ],
            ),
            half: true,
          ),
          const Case(
            'Nothing checked',
            GlazeRadioGroup<String>(
              semanticLabel: 'Plan',
              items: [
                GlazeRadio(value: 'a', label: 'Free'),
                GlazeRadio(value: 'b', label: 'Pro'),
              ],
            ),
            description: 'Tab enters on the first radio.',
            half: true,
          ),
          const Case(
            'Horizontal',
            GlazeRadioGroup<String>(
              defaultValue: 'b',
              orientation: Axis.horizontal,
              semanticLabel: 'Cadence',
              items: [
                GlazeRadio(value: 'a', label: 'Daily'),
                GlazeRadio(value: 'b', label: 'Weekly'),
                GlazeRadio(value: 'c', label: 'Monthly'),
              ],
            ),
          ),
        ]),
        Section('Disabled', [
          Case(
            'One disabled radio',
            GlazeRadioGroup<String>(
              defaultValue: 'daily',
              semanticLabel: 'Backups',
              items: [
                const GlazeRadio(value: 'daily', label: 'Daily'),
                GlazeRadio(value: 'hourly', label: 'Hourly', disabled: locked),
                const GlazeRadio(value: 'weekly', label: 'Weekly'),
              ],
            ),
            description: 'Arrows skip it.',
            half: true,
          ),
          Case(
            'Disabled group',
            GlazeRadioGroup<String>(
              defaultValue: 'light',
              disabled: locked,
              semanticLabel: 'Theme',
              items: const [
                GlazeRadio(value: 'light', label: 'Light'),
                GlazeRadio(value: 'dark', label: 'Dark'),
              ],
            ),
            half: true,
          ),
        ]),
        Section('In context', [
          Case(
            'Settings: proxy mode',
            DemoColumn(
              spacing: context.glaze.spacing.space2,
              children: [
                GlazeRadioGroup<String>(
                  value: _mode,
                  onValueChange: (v, _) => _mode.value = v,
                  semanticLabel: 'Proxy mode',
                  items: const [
                    GlazeRadio(value: 'off', label: 'Direct', description: 'Do not use the proxy.'),
                    GlazeRadio(
                      value: 'rule',
                      label: 'Rule',
                      description: 'Match each connection against the rule set.',
                    ),
                    GlazeRadio(
                      value: 'global',
                      label: 'Global',
                      description: 'Send everything through the selected node.',
                    ),
                  ],
                ),
                Reactive(builder: (context) => Note('mode: ${_mode.value}')),
              ],
            ),
          ),
        ]),
      ],
    );
  }
}
