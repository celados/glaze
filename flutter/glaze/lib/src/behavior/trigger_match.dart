// Ported from vercel-labs/ui (UI SDK) packages/core/src/components/
// trigger-menu/trigger-match.ts, commit b4dbe88209ecf4dc555225f630268095f510ad49,
// Apache-2.0; see NOTICE.
// Changed: classes and records instead of object literals; `mapDismissed`
// takes the edited range as named `start` / `end` instead of a `TextRange`;
// `RegExp` is built with
// `unicode: true` and has no global/sticky state to guard (Dart's `hasMatch`
// is stateless), so the `stateless` copy is not needed; query characters are
// iterated by code point (`runes`) like the upstream `for...of`.

/// Where a match may start. [start]: offset 0 only, so a leading space
/// escapes it. [line]: the start of a line. [word]: the start, whitespace, an
/// opening bracket or quote, or right after a token. [anywhere]: mid-word
/// too.
enum TriggerBoundary { start, line, word, anywhere }

/// How a trigger matches.
final class TriggerRule {
  const TriggerRule({
    required this.char,
    this.boundary = TriggerBoundary.word,
    this.spaces = false,
    this.pattern,
    this.maxLength = 50,
  });

  /// The text that starts a match: `@`, `/`, `#`, or several characters like
  /// `[[`.
  final String char;

  /// Where a match may start.
  final TriggerBoundary boundary;

  /// Whether the query may contain spaces (`true`), or up to how many words
  /// (an `int`), like `@next Wednesday`. `false` or `int`; anything else is a
  /// programming error.
  final Object spaces;

  /// Characters a query may contain, tested one at a time. Default: letters,
  /// numbers, marks, `_`, `-` and `.`.
  final RegExp? pattern;

  /// The longest query before the match ends.
  final int maxLength;
}

/// A trigger and the text after it, up to the caret.
final class TriggerMatch {
  const TriggerMatch({required this.trigger, required this.start, required this.end, required this.query});

  /// The trigger's text, like `@`.
  final String trigger;

  /// Where the trigger starts.
  final int start;

  /// The caret: where the query ends.
  final int end;

  /// The text between the trigger and the caret.
  final String query;

  @override
  bool operator ==(Object other) =>
      other is TriggerMatch &&
      other.trigger == trigger &&
      other.start == start &&
      other.end == end &&
      other.query == query;

  @override
  int get hashCode => Object.hash(trigger, start, end, query);

  @override
  String toString() => 'TriggerMatch($trigger$query@$start..$end)';
}

/// What [findTriggerMatch] found: the rule's index and the match.
typedef TriggerFound = ({int rule, TriggerMatch match});

/// A match a user dismissed with Escape, which edits move along.
final class DismissedMatch {
  const DismissedMatch({required this.trigger, required this.start, required this.end});
  final String trigger;
  final int start;
  final int end;

  DismissedMatch _with({int? start, int? end}) =>
      DismissedMatch(trigger: trigger, start: start ?? this.start, end: end ?? this.end);

  @override
  bool operator ==(Object other) =>
      other is DismissedMatch && other.trigger == trigger && other.start == start && other.end == end;

  @override
  int get hashCode => Object.hash(trigger, start, end);

  @override
  String toString() => 'DismissedMatch($trigger, $start..$end)';
}

final _defaultPattern = RegExp(r'[\p{L}\p{N}\p{M}_\-.]', unicode: true);

// Full-width forms an input method commits, like a Japanese keyboard's ＠.
// Each is one UTF-16 unit, like its ASCII form, so offsets don't move.
const _fullWidth = {'＠': '@', '＃': '#', '／': '/', '＋': '+', '：': ':', '［': '['};
final _fullWidthPattern = RegExp('[＠＃／＋：［]');

/// [text] with full-width triggers replaced by their ASCII forms, offsets
/// unchanged.
String normalizeTriggerText(String text) => text.replaceAllMapped(_fullWidthPattern, (m) => _fullWidth[m[0]]!);

// Characters after which a "word" trigger may start: brackets and quotes that
// open a phrase, and a token, which reads as U+FFFC.
const _openers = {'(', '[', '{', '"', "'", '￼'};

final _whitespace = RegExp(r'\s');

/// Whether [query] is text [rule] accepts after its trigger.
bool isValidQuery(String query, TriggerRule rule) {
  if (query.length > rule.maxLength) return false;
  // A trigger followed by whitespace is just text, like "@ home".
  if (query.isNotEmpty && _whitespace.hasMatch(query[0]) || query.contains('\n')) return false;
  final pattern = rule.pattern ?? _defaultPattern;
  final spaces = rule.spaces;
  var words = 1;
  var previous = '';
  for (final rune in query.runes) {
    final char = String.fromCharCode(rune);
    if (char == ' ') {
      // Two spaces in a row end a phrase.
      if (spaces == false || previous == ' ') return false;
      words++;
    } else if (!pattern.hasMatch(char)) {
      return false;
    }
    previous = char;
  }
  return spaces is! int || words - (previous == ' ' ? 1 : 0) <= spaces;
}

/// Whether a trigger at [index] of [text], which starts at [offset], is where
/// its [boundary] allows.
bool isAtBoundary(String text, int index, int offset, TriggerBoundary boundary) {
  final absolute = offset + index;
  if (boundary == TriggerBoundary.anywhere || absolute == 0) return true;
  if (boundary == TriggerBoundary.start) return false;
  // The character before is outside the text: callers read one extra, so
  // this means unknown.
  if (index == 0) return false;
  final before = text[index - 1];
  if (boundary == TriggerBoundary.line) return before == '\n';
  return _whitespace.hasMatch(before) || _openers.contains(before);
}

/// How many characters before the caret matching needs: the longest query and
/// trigger, plus one for the character a boundary checks.
int lookBehind(List<TriggerRule> rules) {
  var longest = 0;
  for (final rule in rules) {
    final length = rule.maxLength + rule.char.length;
    if (length > longest) longest = length;
  }
  return longest + 1;
}

/// The trigger match that ends at the caret, if any. [text] is what comes
/// before the caret and [offset] where it starts. Scans back from the caret,
/// so the nearest trigger wins, and stops at the first character no query may
/// contain.
TriggerFound? findTriggerMatch(String text, int offset, List<TriggerRule> rules) {
  if (rules.isEmpty) return null;
  final source = normalizeTriggerText(text);
  final caret = source.length;
  final limit = lookBehind(rules);
  for (var index = caret - 1; index >= 0 && caret - index <= limit; index--) {
    for (var i = 0; i < rules.length; i++) {
      final rule = rules[i];
      final char = rule.char;
      if (char.isEmpty || !source.startsWith(char, index)) continue;
      final query = text.substring(index + char.length);
      if (isValidQuery(normalizeTriggerText(query), rule) && isAtBoundary(source, index, offset, rule.boundary)) {
        return (rule: i, match: TriggerMatch(trigger: char, start: offset + index, end: offset + caret, query: query));
      }
    }
    final char = source[index];
    final continues = rules.any(
      (rule) =>
          rule.char.contains(char) ||
          (char == ' ' && rule.spaces != false) ||
          (rule.pattern ?? _defaultPattern).hasMatch(char),
    );
    if (!continues) break;
  }
  return null;
}

/// Moves a dismissed match along with an edit that replaced [start]..[end]
/// with [inserted] characters. Edits before it shift it, edits inside or at
/// its end grow or shrink it, and an edit that touches the trigger itself
/// clears it (null): the trigger was deleted or retyped. Caret moves and
/// other edits leave it.
DismissedMatch? mapDismissed(DismissedMatch dismissed, {required int start, required int end, required int inserted}) {
  final delta = inserted - (end - start);
  final triggerEnd = dismissed.start + dismissed.trigger.length;
  if (end <= dismissed.start) {
    return dismissed._with(start: dismissed.start + delta, end: dismissed.end + delta);
  }
  if (start < triggerEnd) return null;
  if (start <= dismissed.end) {
    final next = dismissed.end + delta;
    return dismissed._with(end: next > triggerEnd ? next : triggerEnd);
  }
  return dismissed;
}
