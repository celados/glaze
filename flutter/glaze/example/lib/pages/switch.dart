import 'package:flutter/widgets.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../layout.dart';

/// The Switch gallery page: every state, then an app's Settings rows.
class SwitchPage extends StatefulWidget {
  const SwitchPage({super.key});
  @override
  State<SwitchPage> createState() => _SwitchPageState();
}

class _SwitchPageState extends State<SwitchPage> {
  final _launch = signal(true, name: 'gallery.switch.launch');
  final _proxy = signal(false, name: 'gallery.switch.proxy');
  final _tray = signal(true, name: 'gallery.switch.tray');
  final _updates = signal(false, name: 'gallery.switch.updates');
  final _shared = signal(false, name: 'gallery.switch.shared');

  @override
  Widget build(BuildContext context) {
    final t = context.glaze;
    final locked = Readable.constant(true);
    Widget row(String label, String description, Signal<bool> checked, {Readable<bool>? disabled}) => Padding(
      padding: EdgeInsets.symmetric(vertical: t.spacing.space1),
      child: GlazeSwitch(
        label: label,
        description: description,
        checked: checked,
        onCheckedChange: (v, _) => checked.value = v,
        disabled: disabled,
        controlAtEnd: true,
      ),
    );
    return GalleryPage(
      intro: 'A two-state toggle, bare or with a label. Hover, press, Tab for the ring; Space toggles.',
      children: [
        Section('Bare', [
          Case(
            'Off, on, disabled off, disabled on',
            Cluster(
              spacing: t.spacing.space5,
              children: [
                const GlazeSwitch(semanticLabel: 'Off'),
                const GlazeSwitch(defaultChecked: true, semanticLabel: 'On'),
                GlazeSwitch(disabled: locked, semanticLabel: 'Disabled off'),
                GlazeSwitch(disabled: locked, defaultChecked: true, semanticLabel: 'Disabled on'),
              ],
            ),
          ),
          Case(
            'Shared source',
            Cluster(
              spacing: t.spacing.space5,
              children: [
                GlazeSwitch(checked: _shared, onCheckedChange: (v, _) => _shared.value = v, label: 'Mirror'),
                GlazeSwitch(
                  checked: _shared,
                  onCheckedChange: (v, _) => _shared.value = v,
                  semanticLabel: 'Mirror, again',
                ),
                Reactive(builder: (context) => Note(_shared.value ? 'on' : 'off')),
              ],
            ),
            description: 'Both switches are one state.',
          ),
        ]),
        Section('Labeled', [
          Case(
            'Label',
            Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const GlazeSwitch(label: 'Airplane mode'),
                const GlazeSwitch(label: 'Wi-Fi', defaultChecked: true),
                GlazeSwitch(label: 'Disabled', disabled: locked),
                GlazeSwitch(label: 'Disabled on', disabled: locked, defaultChecked: true),
              ],
            ),
            description: 'The whole row toggles.',
            half: true,
          ),
          const Case(
            'Label and description',
            GlazeSwitch(
              label: 'Weekly digest',
              description: 'A summary of your week, every Monday.',
              defaultChecked: true,
            ),
            half: true,
          ),
          Case(
            'Settings',
            DecoratedBox(
              decoration: BoxDecoration(
                color: t.colors.card,
                border: Border.all(color: t.colors.border),
                borderRadius: BorderRadius.circular(t.shape.container),
              ),
              child: Padding(
                padding: EdgeInsets.symmetric(horizontal: t.spacing.space4, vertical: t.spacing.space2),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    row('Launch at login', 'Open Acme when you sign in to your Mac.', _launch),
                    row('System proxy', 'Route this Mac’s traffic through the active node.', _proxy),
                    row('Show in menu bar', 'Keep the status icon in the menu bar.', _tray),
                    row('Automatic updates', 'Managed by your administrator.', _updates, disabled: locked),
                  ],
                ),
              ),
            ),
            description: 'Label, description, the switch at the end.',
            bare: true,
          ),
        ]),
      ],
    );
  }
}
