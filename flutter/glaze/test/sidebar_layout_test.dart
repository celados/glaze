import 'package:flutter/rendering.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:glaze/patterns.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import 'golden.dart';

const _routes = [
  GlazeNavItem(value: 'now', label: '现在', icon: iconGauge),
  GlazeNavItem(value: 'nodes', label: '节点', icon: iconEarth),
  GlazeNavItem(value: 'devices', label: '设备', icon: iconMonitor),
  GlazeNavItem(value: 'history', label: '历史', icon: iconClock),
  GlazeNavItem(value: 'changes', label: '变更', icon: iconGitBranch),
];

void main() {
  for (final mode in modes) {
    testWidgets('shell (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        GlazeSidebarLayout(
          header: const Padding(padding: EdgeInsets.fromLTRB(12, 8, 12, 12), child: Text('Acme')),
          body: GlazeNavMenu<String>(items: _routes, value: signal('now'), semanticLabel: 'Primary'),
          footer: const Padding(
            padding: EdgeInsets.all(12),
            child: Row(
              spacing: 8,
              children: [
                GlazeStatusGlyph(status: GlazeStatusGlyphStatus.success),
                Text('Home'),
              ],
            ),
          ),
          content: const Center(child: Text('现在')),
        ),
        mode: mode,
        size: const Size(640, 360),
      );
      await expectGolden(tester, 'sidebar_layout/shell-${mode.name}');
    });
  }

  testWidgets('rows below an opening section glide from where they were', (tester) async {
    final open = signal(false);
    await pumpGlaze(
      tester,
      SizedBox(
        width: 200,
        child: GlazeLayoutGlide(
          child: Reactive(
            builder: (context) => Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const GlazeGlideItem(child: SizedBox(height: 20, child: Text('A'))),
                if (open.value) const SizedBox(height: 40),
                const GlazeGlideItem(child: SizedBox(height: 20, child: Text('B'))),
              ],
            ),
          ),
        ),
      ),
      size: const Size(240, 200),
    );
    final before = tester.getTopLeft(find.text('B')).dy;
    open.value = true;
    await tester.pump(); // layout moves B down 40; the glide starts after it
    await tester.pump(const Duration(milliseconds: 16));
    // Painted between the old and the new place.
    final layer = tester.renderObject<RenderBox>(find.text('B'));
    final painted = layer.localToGlobal(Offset.zero).dy;
    expect(painted, closeTo(before + 40, 0.01), reason: 'layout position moved');
    final transform = tester.layers.whereType<TransformLayer>().toList();
    expect(transform, isNotEmpty, reason: 'gliding: a translation is painted');
    await tester.pump(const Duration(seconds: 1));
    expect(
      tester.layers.whereType<TransformLayer>().where((l) => l.transform!.getTranslation().y.abs() > 0.5),
      isEmpty,
    );
  });
}
