import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../layout.dart';

/// Drawer in its sides: an app's device sheet on the right, a bottom sheet with
/// a handle, a left sheet, a non-modal one and the imperative helper. Each
/// opens over the whole window; drag a sheet toward its edge to dismiss it.
class DrawerPage extends StatelessWidget {
  const DrawerPage({super.key});

  @override
  Widget build(BuildContext context) => const GalleryPage(
    intro: 'A panel that slides in from an edge. Modal ones cover the window; drag a sheet toward its edge to dismiss.',
    children: [
      Section('Sides', [
        Case('Right', _DeviceDrawer(), description: 'A device\'s details (a Devices page).', half: true),
        Case('Bottom', _BottomDrawer(), description: 'Handle; drag down to dismiss.', half: true),
        Case('Left', _LeftDrawer(), half: true),
        Case('Non-modal', _NonModalDrawer(), description: 'No scrim; the page stays live.', half: true),
      ]),
      Section('Imperative', [Case('showGlazeDrawer', _HelperDemo())]),
    ],
  );
}

Widget _trigger(GlazeDrawerTrigger t, String label) =>
    GlazeButton(label: label, variant: GlazeButtonVariant.tertiary, focusNode: t.focusNode, onPressed: t.toggle);

class _Row extends StatelessWidget {
  const _Row(this.label, this.value);
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    final t = context.glaze;
    return Padding(
      padding: EdgeInsets.symmetric(vertical: t.spacing.space1),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label, style: t.text.control.copyWith(color: t.colors.mutedForeground)),
          Text(value),
        ],
      ),
    );
  }
}

class _DeviceDrawer extends StatelessWidget {
  const _DeviceDrawer();

  @override
  Widget build(BuildContext context) => GlazeDrawer(
    side: GlazeDrawerSide.right,
    title: 'Studio Display',
    description: 'Connected over USB-C',
    showClose: true,
    trigger: (context, t) => _trigger(t, 'Open device'),
    content: (context) => const SingleChildScrollView(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _Row('Serial', 'C02XK1LMQ6'),
          _Row('Firmware', '17.4.1'),
          _Row('Resolution', '5120 x 2880'),
          _Row('Last seen', 'Just now'),
          SizedBox(height: 16),
          _DeviceActions(),
        ],
      ),
    ),
  );
}

class _DeviceActions extends StatelessWidget {
  const _DeviceActions();

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    spacing: 8,
    children: [
      GlazeButton(
        label: 'Restart device',
        variant: GlazeButtonVariant.primary,
        onPressed: GlazeDrawer.of(context).close,
      ),
      const GlazeDrawerClose(label: 'Forget', variant: GlazeButtonVariant.ghost),
    ],
  );
}

class _BottomDrawer extends StatelessWidget {
  const _BottomDrawer();

  @override
  Widget build(BuildContext context) => GlazeDrawer(
    title: 'Share',
    description: 'Anyone with the link can view.',
    trigger: (context, t) => _trigger(t, 'Open bottom sheet'),
    content: (context) => const Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 8,
      children: [
        _Row('Link', 'wall.app/s/9fd2'),
        _Row('Expires', 'In 7 days'),
        GlazeDrawerClose(label: 'Done'),
      ],
    ),
  );
}

class _LeftDrawer extends StatelessWidget {
  const _LeftDrawer();

  @override
  Widget build(BuildContext context) => GlazeDrawer(
    side: GlazeDrawerSide.left,
    title: 'Filters',
    showClose: true,
    trigger: (context, t) => _trigger(t, 'Open left sheet'),
    content: (context) => const Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [_Row('Status', 'Online'), _Row('Kind', 'Displays')],
    ),
  );
}

class _NonModalDrawer extends StatelessWidget {
  const _NonModalDrawer();

  @override
  Widget build(BuildContext context) => GlazeDrawer(
    side: GlazeDrawerSide.end,
    modal: false,
    closeOnOutsidePress: false,
    title: 'Inspector',
    showClose: true,
    trigger: (context, t) => _trigger(t, 'Toggle inspector'),
    content: (context) => const Text('The page behind stays interactive.'),
  );
}

class _HelperDemo extends StatefulWidget {
  const _HelperDemo();
  @override
  State<_HelperDemo> createState() => _HelperDemoState();
}

class _HelperDemoState extends State<_HelperDemo> {
  final _status = signal('Not shown', name: 'helper.status');

  void _show() {
    _status.value = 'Open';
    unawaited(
      showGlazeDrawer(
        context,
        side: GlazeDrawerSide.right,
        title: 'Activity',
        showClose: true,
        content: (context) => const Text('Opened with showGlazeDrawer.'),
      ).then((_) => _status.value = 'Closed'),
    );
  }

  @override
  Widget build(BuildContext context) {
    return DemoColumn(
      children: [
        GlazeButton(label: 'showGlazeDrawer', variant: GlazeButtonVariant.tertiary, onPressed: _show),
        Reactive(builder: (context) => Note(_status.value)),
      ],
    );
  }
}
