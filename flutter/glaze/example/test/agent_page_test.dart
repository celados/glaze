// The agent page drives a whole turn: send, steps, tool call, the stream, the
// end. Every frame of the stream runs (a frame-time write throws under rill's
// guards), and at no point does raw Markdown syntax show.
import 'dart:io';

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze_gallery/main.dart';
import 'package:rill_test/rill_test.dart';

void main() {
  testWidgets('agent page: a turn streams to the end without raw syntax', (tester) async {
    tester.view
      ..devicePixelRatio = 2
      ..physicalSize = const Size(1440, 1400) * 2;
    addTearDown(tester.view.reset);
    await tester.mountApp(const MediaQuery(data: MediaQueryData(disableAnimations: true), child: Gallery()));
    await tester.pump(const Duration(milliseconds: 500));
    await tester.tap(find.text('Agent').first, warnIfMissed: false);
    await tester.pump(const Duration(milliseconds: 500));

    // Light column's composer.
    await tester.tap(find.byType(EditableText).first);
    await tester.enterText(find.byType(EditableText).first, '为什么断？');
    await tester.sendKeyEvent(LogicalKeyboardKey.enter);
    await tester.pump();

    // Inside the conversation only: the page's snapshots quote syntax in
    // their descriptions.
    Finder raw(String s) => find.descendant(
      of: find.byWidgetPredicate((w) => w.runtimeType.toString().startsWith('GlazeMessageScroller')),
      matching: find.textContaining(s, findRichText: true),
    );
    var sawTool = false;
    for (var i = 0; i < 400; i++) {
      await tester.pump(const Duration(milliseconds: 40));
      sawTool |= find.text('Read file').evaluate().isNotEmpty;
      expect(raw('**结论'), findsNothing);
      expect(raw('```yaml'), findsNothing);
      // Screens only on request (--update-goldens), like screens_test.
      if (autoUpdateGoldenFiles && Platform.isMacOS && (i == 110 || i == 399)) {
        await expectLater(find.byType(Gallery), matchesGoldenFile('../screens/agent-stream-$i.png'));
      }
    }
    expect(sawTool, isTrue);
    expect(raw('keepalive 间隔比公司网关'), findsOneWidget);
    expect(raw('WireGuard 文档'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
