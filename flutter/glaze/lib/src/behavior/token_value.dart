// Ported from vercel-labs/ui (UI SDK) packages/core/src/components/
// token-input/token-input-model.ts (value, offsets, range rule, word and line
// boundaries, removedTokens, equality) and packages/core/src/foundation/text/
// text-editor.ts (`Token`), commit b4dbe88209ecf4dc555225f630268095f510ad49
// (0.1.0-beta.13), Apache-2.0; see NOTICE.
// Changed: classes instead of object literals and a union: a value is a
// `TokenValue` holding `String` and `Token` segments; a range is a record
// `({int start, int end})`; `Token.status` is an enum; `Token.data` keeps
// what the chip renders from (Glaze puts the trigger character and the glyph
// there) and, as upstream, is compared by identity. A U+FFFC inside a string
// segment is dropped on normalizing: it is the offset projection's mark for a
// token, so a string holding one would break the offsets. `toLabel` writes
// each token as it shows (`Token.plain`: trigger and label) because Glaze
// keeps the trigger out of `label`. `lineBoundary` at offset 0 stays at 0
// (upstream's `lastIndexOf` with -1 reads index 0). The codec is in
// `token_codec.dart`, the editing rules in `token_editing.dart`.

/// A range of offsets, start inclusive and end exclusive. A token counts as
/// one offset (UI SDK `TextRange`).
typedef OffsetRange = ({int start, int end});

/// A caret as a range.
OffsetRange caretAt(int offset) => (start: offset, end: offset);

/// What a token reads as in offsets and in what a trigger menu matches: one
/// U+FFFC (the object replacement character) per token. It is only the
/// projection (`TokenValue.offsetText`), never the data.
const tokenChar = '￼';

/// Whether a token is loading or needs the user (UI SDK `Token.status`).
enum TokenStatus { pending, unresolved }

/// An atomic token: a mention, a file, a command (UI SDK `Token`).
final class Token {
  const Token({this.id, required this.type, required this.value, required this.label, this.status, this.data});

  /// Stable identity, generated when the token enters a [TokenValue] without
  /// one.
  final String? id;

  /// Kind: `mention`, `file`, `node`.
  final String type;

  /// The id it stands for.
  final String value;

  /// The text it shows, reads as and falls back to.
  final String label;

  /// Loading, or needs the user.
  final TokenStatus? status;

  /// What the chip renders from, never serialized. Glaze keeps the trigger
  /// character (`trigger`) and the glyph (`glyph`) here.
  final Map<String, Object?>? data;

  /// The trigger character the token was made by, or an empty string.
  String get trigger => (data?['trigger'] as String?) ?? '';

  /// The glyph (an icon or a leading widget) the chip draws, or null.
  Object? get glyph => data?['glyph'];

  /// What the token shows and reads as in plain text: trigger and label.
  String get plain => '$trigger$label';

  Token copyWith({
    String? id,
    String? type,
    String? value,
    String? label,
    TokenStatus? status,
    Map<String, Object?>? data,
  }) => Token(
    id: id ?? this.id,
    type: type ?? this.type,
    value: value ?? this.value,
    label: label ?? this.label,
    status: status ?? this.status,
    data: data ?? this.data,
  );

  /// Whether [other] is the same token: id, type, value, label, status, and
  /// the same `data` object (upstream `sameValue`).
  bool sameAs(Token other) =>
      id == other.id &&
      type == other.type &&
      value == other.value &&
      label == other.label &&
      status == other.status &&
      identical(data, other.data);

  @override
  String toString() => 'Token($plain, $type:$value, $id)';
}

int _lastId = 0;
String _nextId() => 't${++_lastId}';

final _generated = RegExp(r'^t\d{1,15}$');

// A supplied id shaped like a generated one moves the count past it, so no
// generated id repeats it.
void _reserveId(String id) {
  if (_generated.hasMatch(id)) {
    final n = int.parse(id.substring(1));
    if (n > _lastId) _lastId = n;
  }
}

final _space = RegExp(r'\s');

/// A token input's value: text and tokens in order (UI SDK `TokenInputValue`).
/// Adjacent strings are merged and empty ones dropped; a token without an id
/// gets one. Immutable; every edit returns a new value. Equal when the text
/// and the tokens are the same ([Token.sameAs]).
final class TokenValue {
  const TokenValue._(this.segments);

  /// The value of [segments] (`String` and [Token]), normalized: adjacent
  /// strings merge, empty ones drop (and U+FFFC leaves them), a token without
  /// an id gets one, and a token repeating an earlier id gets a new one.
  /// Tokens that have an id keep their identity.
  factory TokenValue.of(Iterable<Object> segments) {
    final list = segments.toList();
    for (final s in list) {
      if (s is Token && s.id != null) _reserveId(s.id!);
    }
    final ids = <String>{};
    final out = <Object>[];
    for (final s in list) {
      switch (s) {
        case Token():
          final token = s.id != null && !ids.contains(s.id) ? s : s.copyWith(id: _nextId());
          ids.add(token.id!);
          out.add(token);
        case String():
          final text = s.replaceAll(tokenChar, '');
          if (text.isEmpty) continue;
          if (out.isNotEmpty && out.last is String) {
            out[out.length - 1] = (out.last as String) + text;
          } else {
            out.add(text);
          }
        default:
          throw ArgumentError('A TokenValue holds String and Token, not ${s.runtimeType}');
      }
    }
    return TokenValue._(List.unmodifiable(out));
  }

  /// Plain text, no tokens.
  factory TokenValue.text(String text) => TokenValue.of([text]);

  /// Nothing.
  static const empty = TokenValue._([]);

  /// The strings and tokens, in order.
  final List<Object> segments;

  bool get isEmpty => segments.isEmpty;
  bool get isNotEmpty => segments.isNotEmpty;

  /// How many offsets the value spans. A token is one.
  int get length {
    var n = 0;
    for (final s in segments) {
      n += s is Token ? 1 : (s as String).length;
    }
    return n;
  }

  /// The value as text with every token as U+FFFC, so offsets line up.
  String get offsetText {
    final b = StringBuffer();
    for (final s in segments) {
      b.write(s is Token ? tokenChar : s as String);
    }
    return b.toString();
  }

  /// The tokens, in order.
  List<Token> get tokens => [
    for (final s in segments)
      if (s is Token) s,
  ];

  /// Whether there is nothing to send: no token and only white space.
  bool get isBlank => segments.every((s) => s is String && s.trim().isEmpty);

  /// The part between two offsets (UI SDK `sliceValue`). Whole tokens only.
  TokenValue slice(int start, [int? end]) {
    final stop = end ?? 1 << 62;
    final out = <Object>[];
    var at = 0;
    for (final s in segments) {
      final length = s is Token ? 1 : (s as String).length;
      final from = (start - at) < 0 ? 0 : start - at;
      final to = (stop - at) > length ? length : stop - at;
      if (from < to) out.add(s is Token ? s : (s as String).substring(from, to));
      at += length;
      if (at >= stop) break;
    }
    // Segments alternate string and token, and a slice only cuts the ends,
    // so the pieces are already normal.
    return TokenValue._(List.unmodifiable(out));
  }

  /// Replaces [range] with [content]. Offsets never split a token, so an edit
  /// that covers part of a token's range covers all of it: the range rule.
  TokenValue replaceRange(OffsetRange range, TokenValue content) =>
      TokenValue.of([...slice(0, range.start).segments, ...content.segments, ...slice(range.end).segments]);

  /// The token at [offset], if one starts there.
  Token? tokenAt(int offset) {
    final s = slice(offset, offset + 1).segments;
    return s.isNotEmpty && s.first is Token ? s.first as Token : null;
  }

  /// Where the token [id] starts, or -1.
  int offsetOfToken(String id) {
    var at = 0;
    for (final s in segments) {
      if (s is Token && s.id == id) return at;
      at += s is Token ? 1 : (s as String).length;
    }
    return -1;
  }

  /// The value with the outer white space of the whole message trimmed (the
  /// first string's start and the last one's end); strings that become empty
  /// leave.
  TokenValue trimmed() {
    final out = [...segments];
    if (out.isNotEmpty && out.first is String) out[0] = (out.first as String).trimLeft();
    if (out.isNotEmpty && out.last is String) out[out.length - 1] = (out.last as String).trimRight();
    return TokenValue.of(out);
  }

  /// The value as people read it: text with each token as it shows
  /// ([Token.plain]) (UI SDK `toLabel`).
  String toLabel() {
    final b = StringBuffer();
    for (final s in segments) {
      b.write(s is Token ? s.plain : s as String);
    }
    return b.toString();
  }

  /// Where a word deletion from [offset] stops, going back (`-1`) or forward
  /// (`1`): past spaces, then past the word. A token is a word of its own, so
  /// the deletion stops at it, or removes just it when it is next (UI SDK
  /// `wordBoundary`).
  int wordBoundary(int offset, int direction) {
    final text = offsetText;
    var at = offset;
    String charAt(int i) {
      final j = direction < 0 ? i - 1 : i;
      return j >= 0 && j < text.length ? text[j] : '';
    }

    bool inside(int i) => direction < 0 ? i > 0 : i < text.length;
    bool space(String c) => c.isNotEmpty && _space.hasMatch(c);
    if (charAt(at) == tokenChar) return at + direction;
    while (inside(at) && space(charAt(at)) && charAt(at) != '\n') {
      at += direction;
    }
    if (charAt(at) == tokenChar && at != offset) return at;
    while (inside(at) && !space(charAt(at)) && charAt(at) != tokenChar) {
      at += direction;
    }
    return at == offset && inside(at) ? at + direction : at;
  }

  /// Where the line around [offset] starts (`-1`) or ends (`1`); at a line's
  /// own edge, the one newline across (UI SDK `lineBoundary`).
  int lineBoundary(int offset, int direction) {
    final text = offsetText;
    if (direction < 0) {
      if (offset <= 0) return 0;
      final start = text.lastIndexOf('\n', offset - 1) + 1;
      return start == offset ? offset - 1 : start;
    }
    final end = text.indexOf('\n', offset);
    return end == -1 ? text.length : (end == offset ? offset + 1 : end);
  }

  @override
  bool operator ==(Object other) {
    if (identical(this, other)) return true;
    if (other is! TokenValue || other.segments.length != segments.length) return false;
    for (var i = 0; i < segments.length; i++) {
      final a = segments[i];
      final b = other.segments[i];
      if (a is Token && b is Token) {
        if (!a.sameAs(b)) return false;
      } else if (a != b) {
        return false;
      }
    }
    return true;
  }

  @override
  int get hashCode => Object.hashAll([for (final s in segments) s is Token ? s.id : s]);

  @override
  String toString() => 'TokenValue(${segments.map((s) => s is Token ? s.toString() : "'$s'").join(', ')})';
}

/// The tokens in [before] that [after] no longer has (by id).
List<Token> removedTokens(TokenValue before, TokenValue after) {
  final kept = {for (final t in after.tokens) t.id};
  return [
    for (final t in before.tokens)
      if (!kept.contains(t.id)) t,
  ];
}
