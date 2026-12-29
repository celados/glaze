// Ported from vercel-labs/ui (UI SDK) packages/core/src/components/
// token-input/token-input-model.ts (`TokenCodec`, `defaultCodec`, `toText`,
// `fromText`), commit b4dbe88209ecf4dc555225f630268095f510ad49
// (0.1.0-beta.13), Apache-2.0; see NOTICE.
// Changed: a class with function fields; the link pattern is matched with
// `matchAsPrefix` where upstream uses a sticky regex; the label written is
// the token's `label`, which for Glaze does not hold the trigger character
// (upstream labels carry it, `[@@Alice](mention:alice)`), so Glaze writes
// `[@Alice](mention:alice)`; `toLabel` is `TokenValue.toLabel`.
import 'token_value.dart';

/// How tokens become text and back, for the clipboard, forms and drafts (UI
/// SDK `TokenCodec`).
final class TokenCodec {
  const TokenCodec({required this.format, required this.parse, this.escape});

  /// The text a token is written as.
  final String Function(Token token) format;

  /// Text back into a value, with tokens wherever their text appears.
  final TokenValue Function(String text) parse;

  /// How plain text is written so [parse] reads it back as text. `next` is
  /// the token that follows it, if any. Defaults to the text as is.
  final String Function(String text, Token? next)? escape;
}

String _escapeIn(String text, RegExp special) => text.replaceAllMapped(special, (m) => '\\${m[0]}');
String _unescape(String text) => text.replaceAllMapped(RegExp(r'\\([\s\S])'), (m) => m[1]!);

final _inLabel = RegExp(r'[\\\[\]]');
final _inValue = RegExp(r'[\\()]');
final _link = RegExp(r'\[@((?:\\[\s\S]|[^\\\]])*)\]\(([\w-]+):((?:\\[\s\S]|[^\\()])*)\)');

// Counted by hand: a regex for a run at the end retries from every backslash.
String _trailingSlashes(String text) {
  var end = text.length;
  while (end > 0 && text.codeUnitAt(end - 1) == 0x5c) {
    end--;
  }
  return text.substring(end);
}

String _format(Token token) =>
    '[@${_escapeIn(token.label, _inLabel)}](${token.type}:${_escapeIn(token.value, _inValue)})';

// Backslashes before `[@` double, plus one more when the bracket is literal.
// A run of backslashes at the end of text before a token doubles too.
String _escape(String text, Token? next) {
  final parts = text.split('[@');
  final last = parts.removeLast();
  final b = StringBuffer();
  for (final part in parts) {
    b
      ..write(part)
      ..write(_trailingSlashes(part))
      ..write('\\[@');
  }
  b.write(last);
  if (next != null) b.write(_trailingSlashes(last));
  return b.toString();
}

TokenValue _parse(String text) {
  final value = <Object>[];
  final plain = StringBuffer();
  var index = 0;
  while (index < text.length) {
    final bracket = text.indexOf('[@', index);
    if (bracket == -1) break;
    // An odd run of backslashes before the bracket makes it literal; each
    // pair is one backslash.
    var slashes = 0;
    while (bracket - slashes - 1 >= index && text.codeUnitAt(bracket - slashes - 1) == 0x5c) {
      slashes++;
    }
    plain
      ..write(text.substring(index, bracket - slashes))
      ..write('\\' * (slashes ~/ 2));
    if (slashes.isOdd) {
      plain.write('[@');
      index = bracket + 2;
      continue;
    }
    final link = _link.matchAsPrefix(text, bracket);
    if (link == null) {
      plain.write('[@');
      index = bracket + 2;
      continue;
    }
    value
      ..add(plain.toString())
      ..add(Token(type: link[2]!, value: _unescape(link[3]!), label: _unescape(link[1]!)));
    plain.clear();
    index = link.end;
  }
  value.add(plain.toString() + text.substring(index));
  return TokenValue.of(value);
}

/// The codec used unless you pass your own: `[@label](type:value)`, like a
/// markdown link. Inside the brackets `\`, `[` and `]` are escaped, inside
/// the parentheses `\`, `(` and `)`. In plain text, `[@` is escaped by an odd
/// run of backslashes before it, so text that looks like a token stays text.
/// A type is letters, digits, `_` and `-`; any other type is written but
/// reads back as text.
const defaultTokenCodec = TokenCodec(format: _format, parse: _parse, escape: _escape);

/// [value] as codec text, for the clipboard, a form or a draft.
String toText(TokenValue value, [TokenCodec codec = defaultTokenCodec]) {
  final b = StringBuffer();
  final segments = value.segments;
  for (var i = 0; i < segments.length; i++) {
    final s = segments[i];
    if (s is Token) {
      b.write(codec.format(s));
      continue;
    }
    final next = i + 1 < segments.length ? segments[i + 1] : null;
    final escape = codec.escape;
    b.write(escape == null ? s as String : escape(s as String, next is Token ? next : null));
  }
  return b.toString();
}

/// Codec text back into a value. Text that is not a well-formed token stays
/// text.
TokenValue fromText(String text, [TokenCodec codec = defaultTokenCodec]) => codec.parse(text);

/// What copying tokens puts on the clipboard (UI SDK `copy`).
enum TokenCopy {
  /// The codec text, so a paste into a token input gets the tokens back.
  codec,

  /// The labels as they show, plain text.
  label,
}
