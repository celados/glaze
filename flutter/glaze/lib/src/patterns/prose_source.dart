/// Markdown text as [GlazeAgentProse] hands it to the parser: two rewrites of
/// the source the `markdown` package (strict CommonMark) needs for agent text.
///
/// - **CJK emphasis.** CommonMark's flanking rules reject `**注意：**这里`
///   and `是**「引用」**`: a delimiter between punctuation and a letter, where
///   either is CJK (`**结论：**keepalive` too), can neither open nor close, so the asterisks show raw. Chinese
///   model output hits this constantly. Where a run that should close (open)
///   sits between punctuation and a CJK letter, [cjkGap] goes on the letter's
///   side: a space to the parser, removed again when the text is drawn.
/// - **Streaming.** While text is still arriving, the end of it is often an
///   unfinished construct: `**粗`, `` `cod ``, an open fence, `[label](ht`.
///   Unfinished emphasis, code spans and fences are closed, an unfinished
///   link shows its label, an unfinished image is hidden, so the text styles
///   as it grows instead of flashing its syntax.
library;

/// U+2008 PUNCTUATION SPACE: whitespace to CommonMark, never drawn by
/// [GlazeAgentProse].
const cjkGap = ' ';

/// [text] rewritten for the parser; [streaming] adds completion of its end.
String proseSource(String text, {bool streaming = false}) {
  var s = text.contains(cjkGap) ? text.replaceAll(cjkGap, ' ') : text;
  if (streaming) s = _complete(s);
  return _cjkFlank(s);
}

final _cjkLetter = RegExp(r'[⺀-鿿가-힯豈-﫿]');
// ASCII punctuation, general and CJK punctuation, full-width forms.
final _punct = RegExp(r'''[!-/:-@\[-`{-~¡-¿‐-‧‰-⁞　-〿！-／：-＠［-｀｛-･]''');

final _cjkPunct = RegExp(r'[\u3000-\u303F\uFF01-\uFF0F\uFF1A-\uFF20\uFF3B-\uFF40\uFF5B-\uFF65\u2018-\u201F\u2026]');

bool _isCjk(String c) => _cjkLetter.hasMatch(c);
bool _isCjkPunct(String c) => _cjkPunct.hasMatch(c);
bool _isWordChar(String c) => !_isSpace(c) && !_isPunct(c);
bool _isPunct(String c) => _punct.hasMatch(c);
bool _isSpace(String c) => c.trim().isEmpty;

final _fence = RegExp(r'^ {0,3}(`{3,}|~{3,})');

/// A delimiter run of `*` or `~` outside code: [start] inclusive, [end]
/// exclusive.
typedef _Run = ({int start, int end, String mark});

/// Lines of [s] with whether each is inside (or is) a fence.
Iterable<({int offset, String line, bool code})> _lines(String s) sync* {
  String? open;
  var offset = 0;
  for (final line in s.split('\n')) {
    final m = _fence.firstMatch(line);
    if (open == null && m != null) {
      open = m.group(1)!;
      yield (offset: offset, line: line, code: true);
    } else if (open != null) {
      final closes = m != null && m.group(1)![0] == open[0] && m.group(1)!.length >= open.length;
      if (closes) open = null;
      yield (offset: offset, line: line, code: true);
    } else {
      yield (offset: offset, line: line, code: false);
    }
    offset += line.length + 1;
  }
}

/// Delimiter runs of one paragraph-ish chunk [s] (no fences), code spans
/// skipped. A `*` followed by a space at the start of a line is a bullet.
List<_Run> _runs(String s) {
  final runs = <_Run>[];
  var i = 0;
  while (i < s.length) {
    final c = s[i];
    if (c == '\\') {
      i += 2;
      continue;
    }
    if (c == '`') {
      var j = i;
      while (j < s.length && s[j] == '`') {
        j++;
      }
      final tick = s.substring(i, j);
      final close = s.indexOf(tick, j);
      if (close < 0) break; // an unfinished code span runs to the end
      i = close + tick.length;
      continue;
    }
    if (c == '*' || c == '~') {
      var j = i;
      while (j < s.length && s[j] == c) {
        j++;
      }
      final lineStart = s.substring(i == 0 ? 0 : s.lastIndexOf('\n', i - 1) + 1, i).trim().isEmpty;
      final bullet = c == '*' && j - i == 1 && lineStart && (j == s.length || s[j] == ' ');
      if (!bullet && (c == '*' || j - i == 2)) runs.add((start: i, end: j, mark: s.substring(i, j)));
      i = j;
      continue;
    }
    i++;
  }
  return runs;
}

/// The blank-line separated chunks of [s] outside fences, as offsets.
Iterable<(int, int)> _chunks(String s) sync* {
  int? start;
  var end = 0;
  for (final l in _lines(s)) {
    if (l.code || l.line.trim().isEmpty) {
      if (start != null) yield (start, end);
      start = null;
      continue;
    }
    start ??= l.offset;
    end = l.offset + l.line.length;
  }
  if (start != null) yield (start, end);
}

String _cjkFlank(String s) {
  if (!_cjkLetter.hasMatch(s) && !_cjkPunct.hasMatch(s)) return s;
  final inserts = <int>[];
  for (final (from, to) in _chunks(s)) {
    final chunk = s.substring(from, to);
    final open = <String, bool>{};
    for (final r in _runs(chunk)) {
      final opening = !(open[r.mark] ?? false);
      open[r.mark] = opening;
      final before = r.start == 0 ? ' ' : chunk[r.start - 1];
      final after = r.end == chunk.length ? ' ' : chunk[r.end];
      // Between punctuation and a word character, where either side is CJK.
      if (opening && _isPunct(after) && _isWordChar(before) && (_isCjk(before) || _isCjkPunct(after))) {
        inserts.add(from + r.start);
      }
      if (!opening && _isPunct(before) && _isWordChar(after) && (_isCjk(after) || _isCjkPunct(before))) {
        inserts.add(from + r.end);
      }
    }
  }
  if (inserts.isEmpty) return s;
  final b = StringBuffer();
  var at = 0;
  for (final i in inserts) {
    b
      ..write(s.substring(at, i))
      ..write(cjkGap);
    at = i;
  }
  return (b..write(s.substring(at))).toString();
}

final _openImage = RegExp(r'!\[[^\]\n]*(\]\([^)\n]*)?$');
final _openLink = RegExp(r'\[([^\]\n]*)(\]\([^)\n]*)?$');

String _complete(String s) {
  // An open fence: close it, nothing inside needs completing.
  String? fence;
  for (final l in _lines(s)) {
    final m = _fence.firstMatch(l.line);
    if (m == null) continue;
    final f = m.group(1)!;
    if (fence == null) {
      fence = f;
    } else if (f[0] == fence[0] && f.length >= fence.length && l.line.trim() == f) {
      fence = null;
    }
  }
  if (fence != null) return s.endsWith('\n') ? '$s$fence' : '$s\n$fence';

  final from = s.lastIndexOf('\n\n') + 1;
  var tail = s.substring(from);

  // Unfinished image: hidden. Unfinished link: its label as text.
  if (_openImage.hasMatch(tail)) {
    tail = tail.replaceFirst(_openImage, '');
  } else {
    final m = _openLink.firstMatch(tail);
    if (m != null) tail = tail.replaceRange(m.start, m.end, m.group(1)!);
  }

  // Unfinished code span: close it; what follows its opening is code.
  final code = _openTick(tail);
  if (code != null) {
    final (at, tick) = code;
    final rest = tail.substring(at + tick.length);
    return '${s.substring(0, from)}${rest.trim().isEmpty ? tail.substring(0, at).trimRight() : '${tail.trimRight()}$tick'}';
  }

  // Unfinished emphasis: close what opened, innermost first; a marker with
  // nothing after it yet is dropped.
  final stack = <_Run>[];
  for (final r in _runs(tail)) {
    final i = stack.lastIndexWhere((o) => o.mark == r.mark);
    final before = r.start == 0 ? ' ' : tail[r.start - 1];
    final after = r.end == tail.length ? ' ' : tail[r.end];
    if (i >= 0 && !_isSpace(before)) {
      stack.removeRange(i, stack.length);
    } else if (!_isSpace(after) || r.end >= tail.trimRight().length) {
      stack.add(r);
    }
  }
  var end = tail.trimRight();
  while (stack.isNotEmpty && stack.last.end >= end.length) {
    end = end.substring(0, stack.removeLast().start).trimRight();
  }
  for (final r in stack.reversed) {
    end += r.mark;
  }
  return '${s.substring(0, from)}$end';
}

/// Where a code span left open in [s] starts, and its backticks; or null.
(int, String)? _openTick(String s) {
  var i = 0;
  while (i < s.length) {
    if (s[i] == '\\') {
      i += 2;
      continue;
    }
    if (s[i] != '`') {
      i++;
      continue;
    }
    var j = i;
    while (j < s.length && s[j] == '`') {
      j++;
    }
    final tick = s.substring(i, j);
    final close = s.indexOf(tick, j);
    if (close < 0) return (i, tick);
    i = close + tick.length;
  }
  return null;
}
