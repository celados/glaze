// Frame timing for the gallery on macOS. Run in profile mode (debug builds are
// several times slower and say little):
//   flutter drive --profile -d macos --driver=test_driver/perf_driver.dart \
//     --target=integration_test/perf_test.dart
// Timeline summaries land in build/*.timeline_summary.json.
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze_gallery/main.dart' as app;
import 'package:integration_test/integration_test.dart';

void main() {
  final binding = IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  Future<void> tap(WidgetTester tester, Finder f) async {
    await tester.tap(f.first);
    await tester.pump(const Duration(milliseconds: 16));
    await tester.pump(const Duration(milliseconds: 250));
  }

  Future<void> taps(WidgetTester tester, List<String> labels, {int rounds = 3}) async {
    for (var i = 0; i < rounds; i++) {
      for (final t in labels) {
        await tap(tester, find.text(t));
      }
    }
  }

  testWidgets('gallery perf', (tester) async {
    app.main();
    await tester.pumpAndSettle();

    Future<void> scenario(String name, Future<void> Function() body) =>
        binding.traceAction(body, reportKey: name);

    await scenario('nav_listbox', () async {
      await tap(tester, find.text('Listbox'));
      await tester.pumpAndSettle();
    });
    await scenario('listbox_select', () async {
      await taps(tester, ['Work', 'Travel', 'Fastest', 'Home', 'Apple', 'Banana', 'Date', 'Elderberry']);
    });
    await scenario('nav_tabs', () async {
      await tap(tester, find.text('Tabs'));
      await tester.pumpAndSettle();
    });
    await scenario('tabs_switch', () async {
      await taps(tester, ['Sync', 'Shortcuts', 'About', 'General', 'Week', 'Year', 'Day']);
    });
    await scenario('nav_back_listbox', () async {
      await tap(tester, find.text('Listbox'));
      await tester.pumpAndSettle();
    });
  });
}
