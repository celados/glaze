// Ported from vercel-labs/ui (UI SDK) packages/core/test/typeahead.test.ts,
// commit b4dbe88209ecf4dc555225f630268095f510ad49, Apache-2.0; see NOTICE.
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/behavior.dart';

String _type(List<String> labels, String keys, [int current = -1]) {
  final search = Typeahead();
  var index = current;
  for (final key in keys.split('')) {
    final found = search.search(key, labels, index);
    if (found != -1) index = found;
  }
  search.dispose();
  return labels[index];
}

void main() {
  group('typeahead', () {
    test('matches ignoring case and accents', () {
      expect(normalize('Éditer'), 'editer');
      expect(_type(['Fichier', 'Éditer'], 'e'), 'Éditer');
    });

    test('matches non-Latin scripts', () {
      expect(_type(['Файл', 'Журнал'], 'ж'), 'Журнал');
    });

    test('a repeated letter cycles through matches', () {
      expect(_type(['Lamp', 'Lock', 'Note'], 'll'), 'Lock');
    });

    test('a label that starts with the doubled letter still wins', () {
      expect(_type(['Lamp', 'llama', 'Lock'], 'll'), 'llama');
    });

    test('a single letter starts after the current item', () {
      expect(_type(['Date', 'Delete'], 'd', 0), 'Delete');
    });

    test('a longer prefix can stay on the current item', () {
      expect(_type(['Share', 'Show sidebar'], 'sha', 0), 'Share');
    });

    test('with nothing highlighted, a longer query starts from the first item, not the last', () {
      final search = Typeahead();
      const labels = ['Bar', 'Car', 'Bat'];
      expect(search.search('b', labels, -1), 0);
      expect(search.search('a', labels, -1), 0);
      search.dispose();
    });

    test('a third press of the same letter keeps stepping', () {
      expect(_type(['Lamp', 'Lock', 'Loop', 'Note'], 'lll'), 'Loop');
    });

    test('space only continues a search', () {
      final search = Typeahead();
      expect(search.search(' ', ['Open file'], -1), -1);
      search.dispose();
    });
  });

  testWidgets('the query clears after the timeout (Glaze)', (tester) async {
    final search = Typeahead();
    expect(search.search('b', ['Bar', 'Car'], -1), 0);
    expect(search.active, isTrue);
    await tester.pump(const Duration(milliseconds: 501));
    expect(search.active, isFalse);
    expect(search.search('c', ['Bar', 'Car'], 0), 1);
    search.dispose();
  });
}
