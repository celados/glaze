// Renders every gallery page to screens/<page>.png (run with
// --update-goldens; the folder is not committed; SCREEN_HEIGHT=2400 renders
// the whole of a long page). The images the gallery
// shows, without driving a window.
import 'dart:io';

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze_gallery/main.dart';
import 'package:rill_test/rill_test.dart';

const pages = [
  'Button',
  'Desktop kit',
  'Segmented control',
  'Badge',
  'Status glyph',
  'Card',
  'Menu',
  'Toast',
  'Nav menu',
  'Avatar',
  'Sidebar parts',
  'Spinner',
  'Icons',
  'Listbox',
  'Table',
  'Waterfall',
  'Charts',
  'Popover',
  'Timeline',
  'Alert dialog',
  'Drawer',
  'Sheet (snap points)',
  'Tabs',
  'Switch',
  'Radio',
  'Select',
  'Field',
  'Conversation',
  'Agent',
  'Agent prose',
  'Thinking steps',
  'Textarea',
  'Input message',
  'Token input',
  'OTP input',
  'File input',
  'Number ticker',
  'Smooth scroll',
];

void main() {
  // Every page, mounted as runApp mounts the app (rill_test's mountApp, with
  // rill's frame guards): a frame-time write throws, a rill
  // diagnostic printed on the way (an untracked read) fails the walk.
  testWidgets('gallery pages', (tester) async {
    tester.view
      ..devicePixelRatio = 2
      ..physicalSize = Size(1440, double.tryParse(Platform.environment['SCREEN_HEIGHT'] ?? '') ?? 900) * 2;
    addTearDown(tester.view.reset);
    final said = <String>[];
    final print = debugPrint;
    debugPrint = (message, {wrapWidth}) {
      if (message != null && message.contains('RILL_')) said.add(message);
      print(message, wrapWidth: wrapWidth);
    };
    addTearDown(() => debugPrint = print);
    await tester.mountApp(const MediaQuery(data: MediaQueryData(disableAnimations: true), child: Gallery()));
    await tester.pump(const Duration(milliseconds: 500));
    for (final page in pages) {
      // The nav row lays a hidden copy of its label over the shown one (for its
      // width); the tap lands on the row either way.
      await tester.tap(find.text(page).first, warnIfMissed: false);
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 500));
      final slug = page.toLowerCase().replaceAll(' ', '-');
      // Screens are written only on request (--update-goldens), never compared.
      if (autoUpdateGoldenFiles && Platform.isMacOS) {
        await expectLater(find.byType(Gallery), matchesGoldenFile('../screens/$slug.png'));
      }
    }
    // The dialogs are modal, so the page shows them closed; one open, then
    // Escape to close it, shows the layer.
    await tester.tap(find.text('Alert dialog').first, warnIfMissed: false);
    await tester.pump(const Duration(milliseconds: 500));
    await tester.tap(find.text('Open destructive').first);
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    expect(find.text('Revert this change?'), findsOneWidget);
    if (autoUpdateGoldenFiles && Platform.isMacOS) {
      await expectLater(find.byType(Gallery), matchesGoldenFile('../screens/alert-dialog-open.png'));
    }
    await tester.sendKeyEvent(LogicalKeyboardKey.escape);
    await tester.pump(const Duration(milliseconds: 500));
    expect(said, isEmpty);
    expect(tester.takeException(), isNull);
  });
}
