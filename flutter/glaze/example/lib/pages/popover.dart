import 'dart:async';

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../layout.dart';

/// Popover in its states: closed, open with title/description/content, with
/// the close button, a brick-details panel, each side, and flipping
/// near an edge.
class PopoverPage extends StatelessWidget {
  const PopoverPage({super.key});

  @override
  Widget build(BuildContext context) => const GalleryPage(
    intro: 'A non-modal panel anchored to its trigger. Each demo reserves room, because the panel is an overlay.',
    children: [
      Section('Basics', [
        Case('Closed', _Demo(label: 'Closed'), half: true),
        Case('Open', _Demo(label: 'Open', open: true, minHeight: _kOpenRoom), half: true),
        Case(
          'With close',
          _Demo(label: 'With close', open: true, showClose: true, minHeight: _kOpenRoom),
          description: 'Title, description, content and a close button.',
          half: true,
        ),
        Case('Brick details', _BrickDetails()),
      ]),
      Section('Sides', [
        Case('Top', _Demo(label: 'top', side: GlazeSide.top, minHeight: _kOpenRoom), half: true),
        Case('Right', _Demo(label: 'right', side: GlazeSide.right, minHeight: _kOpenRoom), half: true),
        Case('Bottom', _Demo(label: 'bottom', side: GlazeSide.bottom, minHeight: _kOpenRoom), half: true),
        Case('Left', _Demo(label: 'left', side: GlazeSide.left, minHeight: _kOpenRoom), half: true),
        Case(
          'Flips near the edge',
          SizedBox(
            height: _kFlipRoom,
            child: Align(
              alignment: Alignment.bottomCenter,
              child: _Demo(label: 'Near the bottom'),
            ),
          ),
          description: 'Bottom requested, no room below.',
        ),
      ]),
    ],
  );
}

/// Room a demo's panel opens into, and the box the flip demo sits at the
/// bottom of.
const double _kOpenRoom = 190;
const double _kFlipRoom = 150;
const double _kDemoWidth = 220;
const double _kBrickRoom = 300;
const double _kBrickPanelWidth = 280;

class _Demo extends StatefulWidget {
  const _Demo({
    required this.label,
    this.open = false,
    this.side = GlazeSide.bottom,
    this.showClose = false,
    this.minHeight,
  });
  final String label;
  final bool open;
  final GlazeSide side;
  final bool showClose;
  final double? minHeight;

  @override
  State<_Demo> createState() => _DemoState();
}

class _DemoState extends State<_Demo> {
  late final _open = signal(widget.open, name: 'demo.open');

  @override
  Widget build(BuildContext context) => SizedBox(
    width: widget.minHeight == null ? null : _kDemoWidth,
    height: widget.minHeight,
    child: Align(
      alignment: Alignment.topCenter,
      child: GlazePopover(
        open: _open,
        onOpenChange: (v, _) => _open.value = v,
        side: widget.side,
        showClose: widget.showClose,
        title: 'Node details',
        description: 'Reachable over the tailnet.',
        trigger: (context, t) => GlazeButton(
          label: widget.label,
          variant: GlazeButtonVariant.tertiary,
          focusNode: t.focusNode,
          active: t.open,
          onPressed: t.toggle,
        ),
        content: (context) => Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          spacing: context.glaze.spacing.space2,
          children: [
            const Text('Host  mac-studio'),
            const GlazePopoverClose(label: 'Done'),
          ],
        ),
      ),
    ),
  );
}

class _BrickDetails extends StatefulWidget {
  const _BrickDetails();
  @override
  State<_BrickDetails> createState() => _BrickDetailsState();
}

class _BrickDetailsState extends State<_BrickDetails> {
  final _copied = signal(false, name: 'brick.copied');
  late final _open = signal(true, name: 'brick.open');
  Timer? _timer;

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  void _copy() {
    unawaited(Clipboard.setData(const ClipboardData(text: 'mac-studio.tail1234.ts.net')));
    _copied.value = true;
    _timer?.cancel();
    _timer = Timer(const Duration(milliseconds: 1500), () => _copied.value = false);
  }

  @override
  Widget build(BuildContext context) {
    final t = context.glaze;
    Widget row(String k, String v) => Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(k, style: t.text.control.copyWith(color: t.colors.mutedForeground)),
        Text(v, style: t.text.control),
      ],
    );
    return SizedBox(
      height: _kBrickRoom,
      child: Align(
        alignment: Alignment.topCenter,
        child: GlazePopover(
          open: _open,
          onOpenChange: (v, _) => _open.value = v,
          width: _kBrickPanelWidth,
          title: 'mac-studio',
          semanticLabel: 'Brick details',
          trigger: (context, trigger) => GlazeButton(
            label: 'mac-studio',
            variant: GlazeButtonVariant.secondary,
            focusNode: trigger.focusNode,
            active: trigger.open,
            onPressed: trigger.toggle,
          ),
          content: (context) => Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: t.spacing.space2,
            children: [
              SizedBox(height: t.spacing.space1),
              row('Status', 'Online'),
              row('Address', '100.64.0.7'),
              row('OS', 'macOS 15'),
              row('Last seen', 'now'),
              SizedBox(height: t.spacing.space1),
              Reactive(
                builder: (context) => GlazeButton(
                  label: _copied.value ? 'Copied' : 'Copy MagicDNS name',
                  leadingIcon: _copied.value ? iconCheck : iconCopy,
                  variant: GlazeButtonVariant.secondary,
                  expand: true,
                  onPressed: _copy,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
