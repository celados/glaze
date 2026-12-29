// Ported from vercel-labs/ui (UI SDK) packages/core/src/foundation/text/
// typeahead.ts (createTypeahead, normalize), commit
// b4dbe88209ecf4dc555225f630268095f510ad49, Apache-2.0; see NOTICE.
// Changed: a class instead of a callable with properties; the DOM label
// helpers (textOf, labelOf, isTypeaheadKey) are not ported, labels come from
// data; folding is lower case plus the Latin diacritics table below instead
// of UI SDK's Intl.Collator, which Dart's core libraries do not have, so
// locale rules (Swedish ä, Turkish ı) are not applied.
import 'dart:async';

const _fold = {
  'à': 'a', 'á': 'a', 'â': 'a', 'ã': 'a', 'ä': 'a', 'å': 'a', 'ā': 'a', 'ă': 'a', 'ą': 'a', //
  'ç': 'c', 'ć': 'c', 'č': 'c', 'ď': 'd', 'đ': 'd', //
  'è': 'e', 'é': 'e', 'ê': 'e', 'ë': 'e', 'ē': 'e', 'ė': 'e', 'ę': 'e', 'ě': 'e', //
  'ì': 'i', 'í': 'i', 'î': 'i', 'ï': 'i', 'ī': 'i', 'į': 'i', //
  'ł': 'l', 'ñ': 'n', 'ń': 'n', 'ň': 'n', //
  'ò': 'o', 'ó': 'o', 'ô': 'o', 'õ': 'o', 'ö': 'o', 'ø': 'o', 'ō': 'o', 'ő': 'o', //
  'ř': 'r', 'ś': 's', 'š': 's', 'ş': 's', 'ť': 't', 'ţ': 't', //
  'ù': 'u', 'ú': 'u', 'û': 'u', 'ü': 'u', 'ū': 'u', 'ů': 'u', 'ű': 'u', 'ų': 'u', //
  'ý': 'y', 'ÿ': 'y', 'ź': 'z', 'ż': 'z', 'ž': 'z',
};

/// The comparable form of a label: lower case, Latin accents folded, outer
/// space trimmed. "Éditer" matches "e". Keeps one character for one.
String normalize(String text) {
  final lower = text.toLowerCase();
  final out = StringBuffer();
  for (final rune in lower.runes) {
    final ch = String.fromCharCode(rune);
    out.write(_fold[ch] ?? ch);
  }
  return out.toString().trim();
}

/// Typeahead as the WAI-ARIA Authoring Practices describe it for menus,
/// listboxes and trees: typed characters build a query that clears after
/// [timeout], and the next item whose label starts with it is the match.
/// Pressing the same character again steps through the items that start
/// with it, unless a label starts with the repeated characters ("Llama" for
/// "ll").
final class Typeahead {
  Typeahead({this.timeout = const Duration(milliseconds: 500)});

  final Duration timeout;
  String _query = '';
  String _lastKey = '';
  bool _stepping = false;
  Timer? _timer;

  /// Whether a query is in progress, so Space continues it rather than
  /// activating.
  bool get active => _query.isNotEmpty;

  void reset() {
    _query = '';
    _lastKey = '';
    _stepping = false;
    _timer?.cancel();
    _timer = null;
  }

  /// Stops the timer; the typeahead can still be used.
  void dispose() => reset();

  int _scan(List<String> labels, String prefix, int start) {
    final count = labels.length;
    for (var step = 0; step < count; step++) {
      final index = ((start + step) % count + count) % count;
      if (normalize(labels[index]).startsWith(prefix)) return index;
    }
    return -1;
  }

  static int _searchStart(int current, String query) => query.length == 1 ? current + 1 : (current < 0 ? 0 : current);

  /// The index to move to for [key] typed with [current] highlighted (-1
  /// for none), or -1 when nothing matches. Labels of items that cannot be
  /// reached should not be offered (pass an empty label).
  int search(String key, List<String> labels, int current) {
    // Space only continues a query. Before one, it is the key that activates.
    if (key.runes.length != 1 || (key == ' ' && _query.isEmpty)) return -1;
    _timer?.cancel();
    _timer = Timer(timeout, reset);
    final n = normalize(key);
    final char = n.isEmpty ? key : n;
    _stepping = char == _lastKey && (_stepping || _query.length == 1);
    _lastKey = char;
    _query += char;

    if (_stepping) {
      final whole = _scan(labels, _query, current < 0 ? 0 : current);
      return whole != -1 ? whole : _scan(labels, char, _searchStart(current, char));
    }
    return _scan(labels, _query, _searchStart(current, _query));
  }
}
