// The composer's mentions: triggers as data. UI SDK's TokenInput +
// TriggerMenu model (docs `token-input.md`, `trigger-menu.md`): text mixed
// with tokens, and a menu that suggests what to insert at a trigger
// character. The value is `token_value.dart`'s (ported), the matching lives in
// `trigger_match.dart` (ported), the menu's state in `trigger_menu.dart`.
// The announcement phrases and `TokenPatch` follow UI SDK's token-input-api.ts
// (`say`, `defaultDescription`, `insertAt`'s resolve, `updateToken`) and
// trigger-menu-api.ts (`statusMessage`), commit
// b4dbe88209ecf4dc555225f630268095f510ad49 (0.1.0-beta.13), Apache-2.0; see
// NOTICE.
import 'token_value.dart';
import 'trigger_match.dart';

/// A candidate a trigger offers: what is inserted ([value] and [label]) and a
/// muted line in the menu ([description]). The component's `GlazeTriggerItem`
/// adds the glyph slots.
class TriggerCandidate {
  const TriggerCandidate({required this.value, required this.label, this.description});

  /// A glyph the token keeps (the component layer's icon or leading widget);
  /// null here.
  Object? get glyph => null;

  /// What the app gets back: a node id, a device id.
  final String value;

  /// The text the token shows, and what typing filters by.
  final String label;

  /// A second, muted line under the label.
  final String? description;

  @override
  String toString() => 'TriggerCandidate($value, $label)';
}

/// A trigger's async loader: the candidates for the text typed after the
/// trigger. The newest query wins; an older answer is dropped.
typedef GlazeTriggerLoader = Future<List<TriggerCandidate>> Function(String query);

/// What a token changes into once it is settled (UI SDK `Partial<TokenInsert>`
/// a `resolve` promise gives, and `updateToken`'s patch): the fields given
/// replace the token's. A token that was pending is resolved, unless [status]
/// says it still needs the user ([TokenStatus.unresolved]); an update of a
/// settled token keeps its status unless [resolve] or [status] says otherwise.
final class TokenPatch {
  const TokenPatch({this.type, this.value, this.label, this.data, this.status, this.resolve = false});

  final String? type;
  final String? value;
  final String? label;

  /// Replaces the token's `data` (Glaze keeps the trigger and the glyph there).
  final Map<String, Object?>? data;

  /// The new status; null leaves it, or clears it with [resolve].
  final TokenStatus? status;

  /// Clears the status (resolved), unless [status] is given.
  final bool resolve;

  /// [token] with the patch applied. Its id stays.
  Token applyTo(Token token) {
    final settled = status ?? (resolve ? null : token.status);
    return Token(
      id: token.id,
      type: type ?? token.type,
      value: value ?? token.value,
      label: label ?? token.label,
      status: settled,
      data: data ?? token.data,
    );
  }
}

/// What the mentions say to a screen reader through a polite live region:
/// UI SDK's English, every phrase a formatter (TokenInput's `say`,
/// `getTokenDescription` and TriggerMenu's status). An app localizes them
/// together.
final class GlazeMentionAnnouncements {
  const GlazeMentionAnnouncements({
    this.describe = englishTokenDescription,
    this.inserted = _inserted,
    this.removed = _removed,
    this.selected = _selected,
    this.ready = _ready,
    this.failed = _failed,
    this.loading = 'Loading',
    this.noMatches = 'No matches',
    this.suggestions = englishSuggestions,
  });

  /// What a token says besides its label, like its kind and status (UI SDK's
  /// `getTokenDescription`): "node", "node, loading". Also the chip's
  /// accessible hint.
  final String Function(Token token) describe;

  /// A token was inserted: its description and label.
  final String Function(Token token, String description) inserted;

  /// A token was removed.
  final String Function(Token token, String description) removed;

  /// Backspace selected a token (`tokenDeletion: select`).
  final String Function(Token token, String description) selected;

  /// A pending token settled: its (new) label.
  final String Function(String label) ready;

  /// A pending token could not be added (it is removed): its label.
  final String Function(String label) failed;

  /// The menu is loading its candidates.
  final String loading;

  /// The menu is open and nothing matches.
  final String noMatches;

  /// The menu lists [count] candidates, and the keys.
  final String Function(int count) suggestions;

  static String _inserted(Token token, String description) => 'Inserted $description ${token.label}';
  static String _removed(Token token, String description) => 'Removed $description ${token.label}';
  static String _selected(Token token, String description) =>
      '${token.label}, $description, selected. Press Backspace again to remove it';
  static String _ready(String label) => '$label ready';
  static String _failed(String label) => "Couldn't add $label";
}

/// UI SDK's default token description: the type, and "loading" or
/// "unresolved" with its status.
String englishTokenDescription(Token token) => switch (token.status) {
  TokenStatus.pending => '${token.type}, loading',
  TokenStatus.unresolved => '${token.type}, unresolved',
  null => token.type,
};

/// UI SDK's TriggerMenu status: the count and the keys.
String englishSuggestions(int count) =>
    '$count ${count == 1 ? 'suggestion' : 'suggestions'}. Up and Down to choose, Enter to insert';

/// A character that opens a menu of candidates in the composer (UI SDK
/// `TriggerMenu` `triggers`): `@` for nodes, `/` for commands. Candidates
/// are a static [items] list (filtered by the query, contains, ignoring case
/// and accents) or a loader ([GlazeTrigger.loader], already filtered by the
/// app).
class GlazeTrigger {
  const GlazeTrigger({
    required this.char,
    required this.type,
    required List<TriggerCandidate> this.items,
    this.boundary = TriggerBoundary.word,
    this.spaces = false,
    this.maxLength = 50,
    this.resolve,
  }) : load = null;

  const GlazeTrigger.loader({
    required this.char,
    required this.type,
    required GlazeTriggerLoader this.load,
    this.boundary = TriggerBoundary.word,
    this.spaces = false,
    this.maxLength = 50,
    this.resolve,
  }) : items = null;

  /// The text that opens the menu.
  final String char;

  /// What a token of this trigger is: `mention`, `node`, `device`. Sent with
  /// each token.
  final String type;

  /// The static candidates, or null with a loader.
  final List<TriggerCandidate>? items;

  /// The loader, or null with static [items].
  final GlazeTriggerLoader? load;

  /// Where the trigger may start (default: after whitespace, an opening
  /// bracket or quote, a token, or at the start).
  final TriggerBoundary boundary;

  /// Whether the query may hold spaces (`true`), or up to this many words.
  final Object spaces;

  /// The longest query.
  final int maxLength;

  /// Settles a chosen candidate that is not ready yet (UI SDK's `onSelect`
  /// returning a Promise): the token is inserted at once as
  /// [TokenStatus.pending], updated with the patch the future gives (null:
  /// just resolved), and removed if it fails; typing goes on meanwhile.
  final Future<TokenPatch?> Function(TriggerCandidate item)? resolve;

  /// The matching rule.
  TriggerRule get rule => TriggerRule(char: char, boundary: boundary, spaces: spaces, maxLength: maxLength);
}
