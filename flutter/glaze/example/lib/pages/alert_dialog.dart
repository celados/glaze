import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../layout.dart';

/// Alert dialog in its states: neutral and destructive confirms, the busy
/// confirm, and the imperative helper. The dialog is modal over the whole
/// window, so every demo starts closed (an open one would trap the sidebar);
/// press a trigger to see it, Escape to close it.
class AlertDialogPage extends StatelessWidget {
  const AlertDialogPage({super.key});

  @override
  Widget build(BuildContext context) => const GalleryPage(
    intro: 'A question that needs an answer before an action continues. Modal, so each demo opens from its trigger.',
    children: [
      Section('Confirms', [
        Case('Neutral', _Demo(label: 'Open neutral'), half: true),
        Case('Destructive', _Demo(label: 'Open destructive', destructive: true), half: true),
      ]),
      Section('Behavior', [
        Case(
          'Busy',
          _BusyDemo(),
          description: 'Confirm shows the spinner for 1.5s, then the dialog closes.',
          half: true,
        ),
        Case(
          'Imperative helper',
          _HelperDemo(),
          description: 'Opens the dialog from code; the answer shows below.',
          half: true,
        ),
      ]),
    ],
  );
}

class _Demo extends StatefulWidget {
  const _Demo({required this.label, this.destructive = false});
  final String label;
  final bool destructive;

  @override
  State<_Demo> createState() => _DemoState();
}

class _DemoState extends State<_Demo> {
  late final _open = signal(false, name: 'demo.open');

  @override
  Widget build(BuildContext context) => GlazeAlertDialog(
    open: _open,
    onOpenChange: (v, _) => _open.value = v,
    destructive: widget.destructive,
    title: 'Revert this change?',
    description: 'The config goes back to the previous version. Unsaved edits are lost.',
    confirmLabel: widget.destructive ? 'Revert' : 'Continue',
    trigger: (context, t) => GlazeButton(
      label: widget.label,
      variant: GlazeButtonVariant.tertiary,
      focusNode: t.focusNode,
      onPressed: t.toggle,
    ),
  );
}

class _BusyDemo extends StatefulWidget {
  const _BusyDemo();
  @override
  State<_BusyDemo> createState() => _BusyDemoState();
}

class _BusyDemoState extends State<_BusyDemo> {
  final _open = signal(false, name: 'busy.open');
  final _busy = signal(false, name: 'busy.busy');
  Timer? _timer;

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  void _revert() {
    _busy.value = true;
    _timer?.cancel();
    _timer = Timer(const Duration(milliseconds: 1500), () {
      _busy.value = false;
      _open.value = false;
    });
  }

  @override
  Widget build(BuildContext context) => GlazeAlertDialog(
    open: _open,
    onOpenChange: (v, _) => _open.value = v,
    busy: _busy,
    destructive: true,
    title: 'Revert this change?',
    description: 'Reverting rewrites the live config.',
    confirmLabel: 'Revert',
    onConfirm: _revert,
    trigger: (context, t) => GlazeButton(
      label: 'Revert with progress',
      variant: GlazeButtonVariant.tertiary,
      focusNode: t.focusNode,
      onPressed: t.toggle,
    ),
  );
}

class _HelperDemo extends StatefulWidget {
  const _HelperDemo();
  @override
  State<_HelperDemo> createState() => _HelperDemoState();
}

class _HelperDemoState extends State<_HelperDemo> {
  final _answer = signal('No answer yet', name: 'helper.answer');

  void _ask() {
    unawaited(
      showGlazeAlertDialog(
        context,
        title: 'Discard draft?',
        description: 'This cannot be undone.',
        confirmLabel: 'Discard',
        destructive: true,
      ).then((ok) => _answer.value = ok ? 'Confirmed' : 'Cancelled'),
    );
  }

  @override
  Widget build(BuildContext context) {
    return DemoColumn(
      children: [
        GlazeButton(label: 'showGlazeAlertDialog', variant: GlazeButtonVariant.tertiary, onPressed: _ask),
        Reactive(builder: (context) => Note(_answer.value)),
      ],
    );
  }
}
