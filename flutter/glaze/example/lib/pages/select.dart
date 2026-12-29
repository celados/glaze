import 'package:flutter/widgets.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../layout.dart';

const _levels = <GlazeSelectEntry<String>>[
  GlazeSelectItem(value: 'trace', label: 'Trace'),
  GlazeSelectItem(value: 'debug', label: 'Debug'),
  GlazeSelectItem(value: 'info', label: 'Info'),
  GlazeSelectItem(value: 'warn', label: 'Warning'),
  GlazeSelectItem(value: 'error', label: 'Error'),
];

/// The Select gallery page: the states, an open list with groups and a
/// disabled item, a long scrolling list, and an app's Settings selects.
class SelectPage extends StatefulWidget {
  const SelectPage({super.key});
  @override
  State<SelectPage> createState() => _SelectPageState();
}

class _SelectPageState extends State<SelectPage> {
  final _value = signal<String?>('info', name: 'gallery.select.value');
  final _none = signal<String?>(null, name: 'gallery.select.none');
  final _open = signal(true, name: 'gallery.select.open');
  final _dns = signal<String?>('cloudflare', name: 'gallery.select.dns');
  final _long = signal<int?>(null, name: 'gallery.select.long');
  final _level = signal<String?>('info', name: 'gallery.select.level');
  final _channel = signal<String?>('stable', name: 'gallery.select.channel');
  final _preset = signal<String?>('system', name: 'gallery.select.preset');

  final _dnsItems = <GlazeSelectEntry<String>>[
    const GlazeSelectGroup(
      label: 'Public',
      items: [
        GlazeSelectItem(value: 'cloudflare', label: 'Cloudflare', icon: iconGlobe),
        GlazeSelectItem(value: 'google', label: 'Google', icon: iconGlobe),
      ],
    ),
    const GlazeSelectSeparator(),
    GlazeSelectGroup(
      label: 'Private',
      items: [
        const GlazeSelectItem(value: 'quad9', label: 'Quad9', icon: iconGlobe),
        GlazeSelectItem(value: 'nextdns', label: 'NextDNS', icon: iconGlobe, disabled: Readable.constant(true)),
      ],
    ),
  ];

  final _longItems = <GlazeSelectEntry<int>>[
    for (var i = 1; i <= 40; i++) GlazeSelectItem(value: i, label: 'Option $i'),
  ];

  @override
  Widget build(BuildContext context) {
    return GalleryPage(
      intro: 'A listbox in a popup. Click, Enter, Space or ArrowDown opens it; type to choose.',
      children: [
        Section('Closed', [
          Case(
            'With a value',
            GlazeSelect<String>(
              items: _levels,
              value: _value,
              onValueChange: (v, _) => _value.value = v,
              semanticLabel: 'Log level',
            ),
            half: true,
          ),
          Case(
            'Placeholder',
            GlazeSelect<String>(
              items: _levels,
              value: _none,
              onValueChange: (v, _) => _none.value = v,
              placeholder: 'Choose a level',
              semanticLabel: 'Level',
            ),
            half: true,
          ),
          Case(
            'Disabled',
            GlazeSelect<String>(
              items: _levels,
              value: _value,
              onValueChange: (v, _) => _value.value = v,
              disabled: Readable.constant(true),
              semanticLabel: 'Disabled',
            ),
            half: true,
          ),
          Case(
            'Fixed width',
            GlazeSelect<String>(
              items: _levels,
              value: _none,
              onValueChange: (v, _) => _none.value = v,
              width: _kWideSelect,
              semanticLabel: 'Wide',
            ),
            half: true,
          ),
          Case(
            'A long list scrolls',
            GlazeSelect<int>(
              items: _longItems,
              value: _long,
              onValueChange: (v, _) => _long.value = v,
              placeholder: 'Pick a number',
              semanticLabel: 'Number',
            ),
            half: true,
          ),
          Case(
            'Chosen values',
            Reactive(builder: (context) => Note('${_value.value}  ·  ${_dns.value}  ·  ${_long.value}')),
            half: true,
          ),
        ]),
        Section('Open', [
          Case(
            'Groups, separator, a disabled item',
            SizedBox(
              height: _kOpenSelectHeight,
              child: GlazeSelect<String>(
                open: _open,
                onOpenChange: (v, _) => _open.value = v,
                items: _dnsItems,
                value: _dns,
                onValueChange: (v, _) => _dns.value = v,
                semanticLabel: 'DNS',
              ),
            ),
            description: 'Kept open: the popup needs room under the trigger.',
          ),
        ]),
        Section('In context', [
          Case(
            'Settings',
            Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              spacing: context.glaze.spacing.space3,
              children: [
                _SettingRow(
                  'Log level',
                  GlazeSelect<String>(
                    items: _levels,
                    value: _level,
                    onValueChange: (v, _) => _level.value = v,
                    width: _kSettingSelect,
                    semanticLabel: 'Log level',
                  ),
                ),
                _SettingRow(
                  'Update channel',
                  GlazeSelect<String>(
                    width: _kSettingSelect,
                    value: _channel,
                    onValueChange: (v, _) => _channel.value = v,
                    semanticLabel: 'Update channel',
                    items: const [
                      GlazeSelectItem(value: 'stable', label: 'Stable'),
                      GlazeSelectItem(value: 'beta', label: 'Beta'),
                      GlazeSelectItem(value: 'nightly', label: 'Nightly'),
                    ],
                  ),
                ),
                _SettingRow(
                  'DNS',
                  GlazeSelect<String>(
                    width: _kSettingSelect,
                    value: _preset,
                    onValueChange: (v, _) => _preset.value = v,
                    semanticLabel: 'DNS preset',
                    items: const [
                      GlazeSelectItem(value: 'system', label: 'System'),
                      GlazeSelectItem(value: 'cloudflare', label: 'Cloudflare'),
                      GlazeSelectItem(value: 'google', label: 'Google'),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ]),
      ],
    );
  }
}

/// Fixed select widths the demos need: a wide one, the settings rows' and the
/// room the open popup is given.
const double _kWideSelect = 280;
const double _kSettingSelect = 160;
const double _kOpenSelectHeight = 220;

class _SettingRow extends StatelessWidget {
  const _SettingRow(this.label, this.control);
  final String label;
  final Widget control;
  @override
  Widget build(BuildContext context) => Row(
    mainAxisAlignment: MainAxisAlignment.spaceBetween,
    children: [
      Text(label, style: context.glaze.text.control),
      control,
    ],
  );
}
