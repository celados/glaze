import 'package:flutter/widgets.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../layout.dart';

/// A bottom sheet with two snap points (40% and 90% of the window) and a long
/// list: drag the list up to expand the sheet, keep dragging to scroll, scroll
/// back to the top and keep dragging to collapse or close, in one gesture.
/// Trackpad two-finger drags hand off the same way; a mouse drag moves the
/// sheet (Flutter's scroll views take no mouse drags).
class SheetPage extends StatefulWidget {
  const SheetPage({super.key});

  @override
  State<SheetPage> createState() => _SheetPageState();
}

class _SheetPageState extends State<SheetPage> {
  final _snap = signal<SnapPoint>(const SnapPoint.fraction(0.4), name: 'gallery.sheet.snap');
  final _log = signal<List<String>>(const [], name: 'gallery.sheet.log');
  final _refuse = signal(false, name: 'gallery.sheet.refuse');

  void _record(String line) => _log.value = [line, ..._log.peek().take(5)];

  @override
  Widget build(BuildContext context) {
    final t = context.glaze;
    return GalleryPage(
      intro:
          'A bottom sheet with two snap points (40% and 90% of the window) and a long list: drag the list up to '
          'expand the sheet, keep dragging to scroll, scroll back to the top and keep dragging to collapse or close, '
          'in one gesture. A mouse drag moves the sheet; trackpad drags hand off the same way.',
      children: [
        Section('Snap points', [
          Case(
            'Sheet',
            GlazeDrawer(
              side: GlazeDrawerSide.bottom,
              title: 'Activity',
              description: 'Two snap points; the list hands its drags to the sheet.',
              snapPoints: const [SnapPoint.fraction(0.4), SnapPoint.fraction(0.9)],
              snapPoint: _snap,
              onOpenChange: (next, d) {
                _record('open → $next (${d.reason.name}, ${d.source.name})');
                if (_refuse.peek() && !next) {
                  d.cancel();
                  _record('  canceled');
                }
              },
              onSnapPointChange: (next, d) {
                _record('snap → $next (${d.reason.name}, ${d.source.name})');
                if (!d.canceled) _snap.value = next;
              },
              trigger: (context, tr) => GlazeButton(
                label: 'Open sheet',
                variant: GlazeButtonVariant.tertiary,
                focusNode: tr.focusNode,
                onPressed: tr.toggle,
              ),
              content: (context) => ListView.builder(
                controller: GlazeDrawer.of(context).scrollController,
                itemCount: 80,
                itemExtent: 44,
                itemBuilder: (context, i) => Align(
                  alignment: AlignmentDirectional.centerStart,
                  child: Text('Event ${i + 1}', style: t.text.control),
                ),
              ),
            ),
          ),
          Case(
            'Refuse closing',
            DemoColumn(
              children: [
                GlazeButton(
                  label: 'Toggle: refuse closing',
                  variant: GlazeButtonVariant.tertiary,
                  onPressed: () => _refuse.value = !_refuse.peek(),
                ),
                Reactive(builder: (context) => Note('refuse closing: ${_refuse.value}')),
              ],
            ),
            description: 'When on, a close the user makes is canceled in onOpenChange.',
            half: true,
          ),
          Case(
            'Event log',
            Reactive(builder: (context) => Note(_log.value.isEmpty ? 'No events yet.' : _log.value.join('\n'))),
            half: true,
          ),
        ]),
      ],
    );
  }
}
