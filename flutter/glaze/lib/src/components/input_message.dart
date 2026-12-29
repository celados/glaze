import 'dart:async' show Timer, unawaited;
import 'dart:math' as math;

import 'package:flutter/foundation.dart' show TargetPlatform, defaultTargetPlatform;
import 'package:flutter/gestures.dart' show PointerDeviceKind;
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../behavior/agent.dart';
import '../behavior/change.dart';
import '../behavior/file_input.dart';
import '../behavior/input.dart';
import '../behavior/input_message.dart';
import '../behavior/mentions.dart';
import '../behavior/token_codec.dart';
import '../behavior/token_editing.dart' show GlazeRichClipboard, TokenDeletion;
import '../behavior/token_value.dart' show OffsetRange, Token, TokenValue, caretAt, tokenChar;
import '../foundation/fluid_hover.dart';
import '../foundation/interaction.dart';
import '../foundation/paint.dart';
import '../foundation/surface.dart';
import '../icons/icon.dart';
import '../motion/motion.dart';
import '../motion/spring.dart';
import '../raw/agent.dart';
import '../theme/color.dart';
import '../theme/theme.dart';
import '../tokens/tokens.g.dart';
import 'input_message_editing.dart';
import 'input_message_mentions.dart';

/// What a slot builder of [GlazeInputMessage] gets: the composer's
/// controller (its files, `attachments.requestAdd` for files the app's picker
/// returned, its mode).
typedef GlazeInputMessageSlot = Widget Function(BuildContext context, InputMessageController controller);

/// A handle on a [GlazeInputMessage]'s tokens, for what an app does from
/// outside: insert a token (pending while it resolves), settle one, take text
/// dropped by another app, hand out a token being dragged away. Pass it as
/// `controller:`; it works while the composer is mounted and returns
/// `canceled` / false / null otherwise.
final class GlazeInputMessageController {
  _GlazeInputMessageState? _state;

  /// The draft's tokens, in order.
  List<Token> get tokens => _state?._c.draft.peek().tokens.toList() ?? const [];

  /// Inserts [content] (a `String`, a [Token] or a `TokenValue`) at [range],
  /// else at the caret (the end while the field has no focus): UI SDK's
  /// `insert`. A token gets a space after it unless white space follows. With
  /// [resolve] a token is inserted pending (a spinner on its chip) and
  /// settles with the patch the future gives (null: just resolved), or is
  /// removed if the future fails; typing goes on meanwhile.
  ChangeOutcome insert(Object content, {OffsetRange? range, Future<TokenPatch?>? resolve}) {
    final state = _state;
    if (state == null) return ChangeOutcome.canceled;
    return state._editor.insert(content, range: range, resolve: resolve);
  }

  /// Changes a token without an undo step or a caret move (UI SDK
  /// `updateToken`): its label, data or status, in the draft and in the undo
  /// history. False when there is no such token or nothing changed.
  bool updateToken(String id, TokenPatch patch) => _state?._c.updateToken(id, patch) ?? false;

  /// Removes the token [id].
  ChangeOutcome removeToken(String id) => _state?._c.removeToken(id) ?? ChangeOutcome.canceled;

  /// The offset of the draft under [position] (global coordinates): the caret
  /// position a drop there would take. Null while unmounted.
  int? offsetAt(Offset position) => _state?._offsetAt(position);

  /// Text dropped on the composer by another app (a platform drag and drop
  /// the app wires to its own plugin; Flutter has none for text): [codecText]
  /// is read with the composer's codec, so tokens come back as tokens with
  /// fresh ids (and the glyph of their trigger's type), and inserted at
  /// [offset], else under [at] (global coordinates), else at the caret, as
  /// one undo step.
  ChangeOutcome dropText(String codecText, {Offset? at, int? offset}) {
    final state = _state;
    if (state == null) return ChangeOutcome.canceled;
    final target = offset ?? (at == null ? null : state._offsetAt(at));
    return state._editor.dropText(codecText, target);
  }

  /// What [token] is dragged out as (UI SDK's `dragstart` data): its codec
  /// text, or its label with `copy: label`. The app puts it on the
  /// `text/plain` of its outbound drag (and `richClipboardHtml` of the codec
  /// text on `text/html`).
  String dragData(Token token) => _state?._c.dragData(token) ?? token.plain;
}

/// The Fluid Functionalism chat composer (web `InputMessage`,
/// src/components/input-message.tsx, src/styles/input-message.stylex.ts;
/// FF registry/default/input-message.tsx): one card raised a level above
/// the region it sits on (surface 2 on the page; inside a
/// `GlazeElevation(level: 2)` region, surface 3, like the web's
/// `layer.raised`) with, top to bottom, the attached files, the queued messages, an autosizing text field,
/// the action bar (your [leftSlot], your [rightSlot] and the send button) and
/// the suggested prompts.
///
/// - **Send / Stop.** The send button sends the trimmed draft (Enter does the
///   same; Shift+Enter adds a line). While [status] is
///   [InputMessageStatus.streaming] it becomes Stop with an empty draft (when
///   [onStop] is given) and Queue with a draft (when the queue is wired: a
///   [queue] or [onQueueChange]); the glyph swaps (the leaving one
///   fades to 0.6 on the `fast` exit, then the next grows in on the `fast`
///   spring). On the streaming → idle edge the head of the queue is sent with
///   its `queuedId`.
/// - **Callbacks run before the write** and can cancel: [onValueChange] (the
///   draft), [onFilesChange], [onQueueChange], and [onSend] (cancel keeps the
///   draft; otherwise the composer clears its text and files).
/// - **Suggestions.** While the draft is empty, [suggestions] list under the
///   action bar; ArrowDown enters the list (focus stays in the field),
///   ArrowUp climbs out, Enter or a click fills the prompt (it does not
///   send), Escape drops the highlight. One fluid highlight glides between
///   rows. [placeholderSuggestion] shows as the placeholder with a Tab keycap;
///   Tab fills it.
/// - **History.** ArrowUp on the first line recalls the previous message of
///   [history] (oldest first) and walks back; ArrowDown on the last line walks
///   forward to the draft.
/// - **Files** (on when [files], [defaultFiles], [onFilesChange] or [attachments] is given):
///   80px tiles with a remove badge. Glaze has no platform picker or drop
///   target: a slot's button calls the app's picker and hands the result to
///   `controller.attachments.requestAdd(files, reason: picker)`; an app with a
///   drop plugin calls `requestAdd(..., reason: drop)` and
///   `controller.setDragging` for the drag ring and placeholder.
/// - **Queue rows**: drag on y, Alt+ArrowUp/Down to reorder; Enter, F2 or a
///   double click pulls a row back into the composer; Delete removes it. With
///   [steer] each row also has a Send now button.
/// - **Steer** (with [steer], while streaming): Cmd/Ctrl+Enter sends the draft
///   into the running reply (`InputMessageSendReason.steer`); Enter still
///   queues.
/// - **Pasted files** ([readClipboardFiles]): the app reads the clipboard's
///   files; they attach through the rules with the `paste` reason, and a paste
///   without files is the normal text paste.
/// - The regions open and close on the `moderate` spring (one present at first
///   build does not animate); the card's hairline recolors for a file drag,
///   focus and hover (with [clickToFocus]).
class GlazeInputMessage extends StatefulWidget {
  const GlazeInputMessage({
    super.key,
    this.value,
    this.defaultValue,
    this.onValueChange,
    this.text,
    this.defaultText,
    this.onTextChange,
    this.codec = defaultTokenCodec,
    this.copy = TokenCopy.codec,
    this.tokenDeletion = TokenDeletion.whole,
    this.clipboard,
    this.controller,
    this.onTokenDragOut,
    this.placeholder = 'Ask me anything…',
    this.onSend,
    this.onStop,
    this.status,
    this.queue,
    this.defaultQueue,
    this.onQueueChange,
    this.showQueue = true,
    this.steer = false,
    this.files,
    this.defaultFiles,
    this.onFilesChange,
    this.attachments,
    this.readClipboardFiles,
    this.rules = InputMessageController.defaultRules,
    this.onFilesRejected,
    this.history,
    this.suggestions,
    this.placeholderSuggestion,
    this.leftSlot,
    this.rightSlot,
    this.disabled,
    this.minRows = 1,
    this.maxRows = 8,
    this.clickToFocus = true,
    this.sendLabel = 'Send',
    this.stopLabel = 'Stop',
    this.queueLabel = 'Queue message',
    this.steerLabel = 'Send now',
    this.attachmentCountLabel = englishAttachmentCount,
    this.queuedLabel = 'Queued messages',
    this.removeQueuedLabel = _englishRemoveQueued,
    this.queuedItemLabel = _englishQueuedItem,
    this.queuedItemHint = 'Enter to edit, Delete to remove, Alt+Arrow keys to move',
    this.removeFileLabel = _englishRemoveFile,
    this.suggestionsLabel = 'Suggested prompts',
    this.suggestionHint = _englishSuggestionHint,
    this.dropLabel = 'Drop files here to add to chat',
    this.dispatchedLabel = englishDispatched,
    this.mentionsLabel = 'Mentions',
    this.loadingLabel = 'Loading…',
    this.mentionsEmptyLabel = 'No matches',
    this.announcements = const GlazeMentionAnnouncements(),
    this.removeTokenLabel = _englishRemoveToken,
    this.triggers = const [],
    this.filePreviewSize = 80,
    this.focusNode,
    this.autofocus = false,
    this.semanticLabel = 'Message',
  }) : assert(
         value == null && defaultValue == null || text == null && defaultText == null && onTextChange == null,
         'The draft is either a TokenValue (value / defaultValue / onValueChange) or plain text '
         '(text / defaultText / onTextChange), not both.',
       ),
       assert(minRows >= 1, 'minRows must be at least 1'),
       assert(maxRows >= minRows, 'maxRows must be at least minRows');

  /// The draft as a value (UI SDK TokenInput's `value`): text and tokens in
  /// order. Controlled: the composer reads it and never writes it; a change
  /// is asked through [onValueChange] and the app writes its own source
  /// (`(v, _) => draft.value = v`). It is the model every edit is defined on,
  /// so copy and paste, undo and the input method keep the tokens.
  /// [InputMessageSend.parts] is this value, trimmed. Null: the composer owns
  /// the draft, starting at [defaultValue] (or empty).
  final Readable<TokenValue>? value;

  /// The initial draft when [value] is omitted.
  final TokenValue? defaultValue;

  /// The user (or an agent, history recall, a clear after sending) asks to
  /// change the draft. Runs before the write; cancel keeps the draft, an
  /// override stands. Typed edits are already in the field when it runs
  /// (`EditableText` applies them first); cancel brings the draft back.
  final GlazeChangeCallback<TokenValue, InputChangeReason>? onValueChange;

  /// The draft as plain-string state instead of a [value], for an app that
  /// keeps a string: controlled (read, never written, asked through
  /// [onTextChange]) or owned starting at [defaultText]. Without [triggers]
  /// it is the text as typed. With them it is the draft written with the
  /// [codec]: each token as codec text (`[@Node A](node:n1)` by default), so a
  /// draft saved as text and set back as text keeps its tokens (they get the
  /// trigger character and glyph of their trigger's type). The channel in use
  /// is the one given: [text], [defaultText] or [onTextChange] select it;
  /// giving a [value] as well is an error.
  final Readable<String>? text;

  /// The initial text when [text] is omitted (selects the text channel).
  final String? defaultText;

  /// Like [onValueChange] for the [text] channel.
  final GlazeChangeCallback<String, InputChangeReason>? onTextChange;

  /// How tokens are written as text: the clipboard (copy and paste), [text]
  /// and the entries of [history]. A custom codec reads and writes its own
  /// format (a Slack-style `<@id>`).
  final TokenCodec codec;

  /// What copying (or cutting) a selection with tokens puts on the clipboard:
  /// the [codec] text, so a paste into a composer gets the tokens back, or the
  /// labels as they show.
  final TokenCopy copy;

  /// What Backspace (and Delete, and their word forms) does with a token next
  /// to the caret (UI SDK `tokenDeletion`). [TokenDeletion.whole], UI SDK's
  /// default, removes it in one press; [TokenDeletion.select] selects it
  /// first (its chip wears the selection ring) and removes it on the next
  /// press, while typing or moving the caret leaves it; [TokenDeletion.revert]
  /// turns it back into its trigger and label as text, so the menu opens on
  /// it again. A line deletion (Cmd+Backspace) and a selection are never
  /// affected: they remove what they cover.
  final TokenDeletion tokenDeletion;

  /// The app's rich clipboard (UI SDK writes a `text/html` beside the plain
  /// text on a copy and cut, carrying the codec text, and reads it on a
  /// paste): Flutter's own is text only and Glaze takes no platform plugin,
  /// so an app that has one implements [GlazeRichClipboard]. Null: text only,
  /// the codec text, which carries the tokens within Glaze just as well.
  final GlazeRichClipboard? clipboard;

  /// A handle for what the app does from outside: insert a token (pending
  /// while it resolves), settle it, take dropped text.
  final GlazeInputMessageController? controller;

  /// A chip was dragged and dropped where no part of this composer takes it
  /// (outside the field, or on another app's target): the token, what it is
  /// dragged out as (`controller.dragData`) and where the pointer let go
  /// (global). The app starts its own platform drag from it, or drops the
  /// data on another composer (`controller.dropText`), and removes the token
  /// (`controller.removeToken`) for a move. A drag inside the field moves the
  /// token itself and never reports here.
  final void Function(Token token, String data, Offset position)? onTokenDragOut;

  /// Muted text while the draft is empty.
  final String placeholder;

  /// A message is sent (Enter, the send button, or a queued one dispatched
  /// when the response ends). `details.cancel()` keeps the draft.
  final GlazeChangeCallback<InputMessageSend, InputMessageSendReason>? onSend;

  /// Stop was pressed. The app halts the response and sets [status] to idle.
  final void Function(CommitDetails<InputMessageStopReason> details)? onStop;

  /// Whether the assistant is responding. Unset: send immediately, always.
  final Readable<InputMessageStatus>? status;

  /// The queued messages. Controlled: read, never written; a change is asked
  /// through [onQueueChange] and the app writes its own source. Null: the
  /// composer owns the queue, starting at [defaultQueue]. With [onQueueChange],
  /// [defaultQueue] or this, a submit while streaming queues.
  final Readable<List<QueuedMessage>>? queue;

  /// The initial queue when [queue] is omitted.
  final List<QueuedMessage>? defaultQueue;
  final GlazeChangeCallback<List<QueuedMessage>, InputMessageQueueReason>? onQueueChange;

  /// Draw the queue rows; false to render the queue yourself (enqueueing and
  /// dispatch still run).
  final bool showQueue;

  /// The agent takes a message mid-reply (steering, as Claude Code or Codex
  /// do): while [status] is streaming, Cmd+Enter (macOS, iOS) or Ctrl+Enter
  /// sends the draft now through [onSend] with
  /// [InputMessageSendReason.steer] (a commit clears the composer, a cancel
  /// keeps the draft; plain Enter still queues), and each queued row gets a
  /// Send now button that sends that message (`queuedId` set) and, when the
  /// send stands, removes it from the queue
  /// ([InputMessageQueueReason.steer]). The send button is unchanged.
  final bool steer;

  /// The attached files. Controlled: read, never written; a change is asked
  /// through [onFilesChange]. Null: the composer owns the list, starting at
  /// [defaultFiles].
  final Readable<List<GlazeFile>>? files;

  /// The initial files when [files] is omitted.
  final List<GlazeFile>? defaultFiles;
  final GlazeChangeCallback<List<GlazeFile>, FileInputChangeReason>? onFilesChange;

  /// Attachments on without [files] or [onFilesChange] (the composer owns
  /// the list).
  final bool? attachments;

  /// Reads files off the system clipboard. Flutter cannot without a platform
  /// plugin, so the app supplies it. With attachments on and this given, a
  /// paste in the field (Cmd/Ctrl+V) first awaits it: files go through the
  /// attachments rules (accept, `maxFiles`) with [FileInputChangeReason.paste];
  /// an empty result falls back to the normal text paste.
  final Future<List<GlazeFile>> Function()? readClipboardFiles;

  /// What files are accepted (default PNG, JPEG and PDF, several).
  final GlazeFileRules rules;
  final void Function(List<GlazeFileRejection> rejected)? onFilesRejected;

  /// Sent messages, oldest first, for ArrowUp / ArrowDown recall. With
  /// [triggers] an entry is read with the [codec], so one saved as codec text
  /// (`toText(message.parts)`) comes back with its tokens, and plain text
  /// (`message.text`) comes back as text. UI SDK's web recall is plain text;
  /// this is a superset.
  final Readable<List<String>>? history;

  /// Suggested prompts, listed while the draft is empty.
  final Readable<List<String>>? suggestions;

  /// A suggested prompt shown as the placeholder with a Tab keycap.
  final Readable<String?>? placeholderSuggestion;

  /// Bottom-left actions (attach, a model picker).
  final GlazeInputMessageSlot? leftSlot;

  /// Bottom-right actions, before the send button.
  final GlazeInputMessageSlot? rightSlot;

  /// The field, the send button and drops are off; half strength.
  final Readable<bool>? disabled;
  final int minRows;
  final int maxRows;

  /// A press on the card's empty space focuses the field.
  final bool clickToFocus;

  /// The send button's accessible name in send mode.
  final String sendLabel;

  /// The send button's accessible name while it stops a streaming reply.
  final String stopLabel;

  /// The send button's accessible name while a send joins the queue.
  final String queueLabel;

  /// A queued row's Send now button's accessible name (with [steer]).
  final String steerLabel;

  /// What a queued message with files and no text reads as, given the file
  /// count ("2 attachments"): the row's text and its accessible names.
  final String Function(int count) attachmentCountLabel;

  /// The queue list's accessible name.
  final String queuedLabel;

  /// A queued row's remove button's accessible name, given the row's label.
  final String Function(String label) removeQueuedLabel;

  /// A queued row's accessible name: its 1-based place, the count and its
  /// label ("Queued message 1 of 3: ...").
  final String Function(int index, int count, String label) queuedItemLabel;

  /// A queued row's accessible hint (its keys).
  final String queuedItemHint;

  /// An attached file's remove badge's accessible name, given the file's name.
  final String Function(String fileName) removeFileLabel;

  /// The suggested prompts list's accessible name.
  final String suggestionsLabel;

  /// The field's accessible hint while a placeholder suggestion shows, given
  /// the suggestion.
  final String Function(String suggestion) suggestionHint;

  /// The placeholder while files are dragged over the composer.
  final String dropLabel;

  /// What a polite live region says when a queued message is dispatched,
  /// given the number still queued ("Message sent. 2 still queued.").
  final String Function(int remaining) dispatchedLabel;

  /// The mentions menu's accessible name.
  final String mentionsLabel;

  /// The mentions menu's row while a loader answers (and its spinner's name).
  final String loadingLabel;

  /// The menu's row while nothing matches (UI SDK's `TriggerMenuEmpty`); null
  /// closes the menu instead.
  final String? mentionsEmptyLabel;

  /// What the mentions say to a screen reader, through a polite live region:
  /// a token inserted, removed, selected, ready; the menu loading, empty or
  /// its count of suggestions (once typing pauses); and how a token is
  /// described (its kind, "loading"). UI SDK's English by default; an app
  /// localizes them together.
  final GlazeMentionAnnouncements announcements;

  /// A mention chip's remove button, from the token's label: a screen reader
  /// hears "Remove Tokyo-1".
  final String Function(String label) removeTokenLabel;

  /// Characters that open a menu of candidates in the field (`@`). With
  /// them the field holds text mixed with tokens: choosing a candidate (Enter
  /// or Tab, or a press) replaces the trigger and what was typed after it with
  /// an inline token and a space. Typing filters (a static list) or asks the
  /// loader (the newest query wins); ArrowUp and ArrowDown move the highlight,
  /// Escape closes the menu and keeps the text, a space or the caret leaving
  /// closes it. While it is open it owns Enter, Tab, the arrows and Escape:
  /// nothing sends, steers or recalls history. Backspace or Delete next to a
  /// token removes it whole.
  ///
  /// The draft is a [TokenValue] (see [value]); [text] is its codec text.
  /// What is sent carries [InputMessageSend.text] (each token as its trigger
  /// and label) and [InputMessageSend.parts] (the value). Empty (the
  /// default): nothing changes, and [text] is the text as typed.
  final List<GlazeTrigger> triggers;

  /// A file tile's side.
  final double filePreviewSize;
  final FocusNode? focusNode;
  final bool autofocus;

  /// The field's accessible name.
  final String semanticLabel;

  @override
  State<GlazeInputMessage> createState() => _GlazeInputMessageState();
}

String _englishRemoveQueued(String label) => 'Remove queued message: $label';
String _englishQueuedItem(int index, int count, String label) => 'Queued message $index of $count: $label';
String _englishRemoveFile(String name) => 'Remove $name';
String _englishRemoveToken(String label) => 'Remove $label';

String _englishSuggestionHint(String suggestion) =>
    'Suggested prompt: $suggestion. Press Tab to fill the composer with it.';

enum _Edge { none, hover, focus, drag }

class _GlazeInputMessageState extends State<GlazeInputMessage>
    with TickerProviderStateMixin, ReactiveState<GlazeInputMessage>
    implements TextSelectionGestureDetectorBuilderDelegate {
  late final WidgetInput<InputMessageInputs> _inputs = input(_inputsOf(widget), name: 'inputMessage.inputs');
  late final InputMessageController _c = InputMessageController(inputs: _inputs.readable);
  final _agent = RawAgentSlot();

  InputMessageInputs _inputsOf(GlazeInputMessage w) => InputMessageInputs(
    value: w.value,
    defaultValue: w.defaultValue,
    onValueChange: w.onValueChange,
    text: w.text,
    defaultText: w.defaultText,
    onTextChange: w.onTextChange,
    codec: w.codec,
    copy: w.copy,
    tokenDeletion: w.tokenDeletion,
    announcements: w.announcements,
    showEmpty: w.mentionsEmptyLabel != null,
    clipboard: w.clipboard,
    files: w.files,
    defaultFiles: w.defaultFiles,
    onFilesChange: w.onFilesChange,
    rules: w.rules,
    onFilesRejected: w.onFilesRejected,
    attachments: w.attachments ?? (w.files != null || w.defaultFiles != null || w.onFilesChange != null),
    status: w.status,
    queue: w.queue,
    defaultQueue: w.defaultQueue,
    onQueueChange: w.onQueueChange,
    queueEnabled: w.queue != null || w.defaultQueue != null || w.onQueueChange != null,
    steer: w.steer,
    readClipboardFiles: w.readClipboardFiles,
    onSend: w.onSend,
    onStop: w.onStop,
    history: w.history,
    suggestions: w.suggestions,
    placeholderSuggestion: w.placeholderSuggestion,
    triggers: w.triggers,
    dispatchedLabel: w.dispatchedLabel,
    disabled: w.disabled,
  );

  // The field is a view of the draft's value: its text is the projection,
  // and the editor turns what the field reports into operations on the value.
  late final TokenTextController _controller = TokenTextController.fromValue(
    TextEditingValue(
      text: _c.draft.peek().offsetText,
      selection: TextSelection.collapsed(offset: _c.draft.peek().length),
    ),
  )..draft = _c.draft.peek;
  late final TokenFieldEditor _editor = TokenFieldEditor(c: _c, field: _controller, isMounted: () => mounted);
  // EditableText's own undo is not used (the value's history is the
  // controller's); the controller is ours so nothing else holds it.
  final UndoHistoryController _undo = UndoHistoryController();
  // The trigger's caret rect in the field's coordinates, for the menu.
  final Signal<Rect?> _caretRect = signal(null, name: 'inputMessage.caretRect');
  final Signal<bool> _hovered = signal(false, name: 'inputMessage.hovered');
  // The mentions menu's status as the live region has it: said once typing
  // pauses (UI SDK waits 350ms), the same message again changed a little.
  final Signal<String> _status = signal('', name: 'inputMessage.mentionStatus');
  Timer? _statusTimer;
  // Where a dragged chip would land: the caret rect there, or null.
  final Signal<Rect?> _dropRect = signal(null, name: 'inputMessage.dropRect');
  late final Signal<bool> _focused = signal(_node.hasFocus, name: 'inputMessage.focused');
  // The edge ring: one 0 → 1 fade per state, composed hover < focus < drag.
  late final GlazeMotion<double> _edgeHover = motionDouble(0, name: 'inputMessage.edgeHover');
  late final GlazeMotion<double> _edgeFocus = motionDouble(0, name: 'inputMessage.edgeFocus');
  late final GlazeMotion<double> _edgeDrag = motionDouble(0, name: 'inputMessage.edgeDrag');
  final _fluid = GlobalKey<GlazeFluidHoverState>();
  final _stops = <void Function()>[];
  FocusNode? _ownNode;
  FocusNode get _node => widget.focusNode ?? (_ownNode ??= FocusNode(debugLabel: 'GlazeInputMessage'));
  late FocusNode _listening = _node;
  // Tiles and rows that appear after the first frame pop in.
  bool _settled = false;

  @override
  final GlobalKey<EditableTextState> editableTextKey = GlobalKey<EditableTextState>(debugLabel: 'GlazeInputMessage');
  @override
  bool get forcePressEnabled => false;
  @override
  bool get selectionEnabled => !_c.disabled.peek();
  late final TextSelectionGestureDetectorBuilder _gestures = TextSelectionGestureDetectorBuilder(delegate: this);

  late final Computed<bool> _filesOpen = computed(
    () => _inputs.readable.value.attachments && _c.files.value.isNotEmpty,
    name: 'inputMessage.filesOpen',
  );
  late final Computed<bool> _queueOpen = computed(
    () => _c.supportsQueue.value && _c.queue.value.isNotEmpty,
    name: 'inputMessage.queueOpen',
  );
  // What the closing regions keep drawing: the last non-empty list.
  List<GlazeFile> _lastFiles = const [];

  late final Computed<_Edge> _edgeState = computed(() {
    if (_c.dragging.value) return _Edge.drag;
    if (_focused.value) return _Edge.focus;
    if (_hovered.value && widget.clickToFocus && !_c.disabled.value) return _Edge.hover;
    return _Edge.none;
  }, name: 'inputMessage.edgeState');

  @override
  void initState() {
    super.initState();
    _controller.addListener(_onController);
    _listening.addListener(_onFocus);
    _agent.bind(
      () => AgentTarget.of(
        _c,
        kind: 'input-message',
        label: widget.semanticLabel,
        actions: InputMessageController.agentActions,
      ),
    );
    _c.statusChanged(widget.status?.peek());
    widget.controller?._state = this;
    _stops
      ..add(watch(() => _c.draft.value, (value, _, _) => _editor.draftChanged(value)))
      ..add(
        watch(() => _c.mentionStatus.value, (message, _, _) {
          _statusTimer?.cancel();
          _statusTimer = Timer(const Duration(milliseconds: 350), () {
            if (!mounted) return;
            _status.value = message.isNotEmpty && message == _status.peek() ? '$message\u00a0' : message;
          });
        }),
      )
      ..add(
        watch(() => _c.mentions.match.value, (match, _, _) {
          if (match != null) _measureCaret();
        }),
      )
      ..add(watch(() => _inputs.readable.value.status?.value, (s, _, _) => _c.statusChanged(s)))
      ..add(
        watch(() => _c.activeSuggestion.value, (i, _, _) {
          final hover = _fluid.currentState;
          if (hover != null && hover.lit.peek() != i) hover.setActive(i);
        }),
      )
      ..add(
        watch(() => _c.suggestionsOpen.value, (open, _, _) {
          if (!open) _c.highlightSuggestion(null);
        }),
      )
      ..add(
        watch(() => _edgeState.value, (e, _, _) {
          _edgeHover.animateTo(e == _Edge.hover ? 1 : 0, GlazeTransition.fade);
          _edgeFocus.animateTo(e == _Edge.focus ? 1 : 0, GlazeTransition.fade);
          _edgeDrag.animateTo(e == _Edge.drag ? 1 : 0, GlazeTransition.fade);
        }),
      );
    WidgetsBinding.instance.addPostFrameCallback((_) => _settled = true);
  }

  @override
  void didUpdateWidget(GlazeInputMessage old) {
    super.didUpdateWidget(old);
    _inputs.sync(_inputsOf(widget));
    if (!identical(old.controller, widget.controller)) {
      if (identical(old.controller?._state, this)) old.controller?._state = null;
      widget.controller?._state = this;
    }
    final node = _node;
    if (!identical(node, _listening)) {
      _listening.removeListener(_onFocus);
      _listening = node;
      node.addListener(_onFocus);
      if (widget.focusNode != null) {
        _ownNode?.dispose();
        _ownNode = null;
      }
    }
  }

  @override
  void dispose() {
    _agent.dispose();
    _statusTimer?.cancel();
    if (identical(widget.controller?._state, this)) widget.controller?._state = null;
    _c.dispose();
    for (final stop in _stops) {
      stop();
    }
    _listening.removeListener(_onFocus);
    _controller.dispose();
    _undo.dispose();
    _ownNode?.dispose();
    _edgeHover.dispose();
    _edgeFocus.dispose();
    _edgeDrag.dispose();
    super.dispose();
  }

  // A change of the field: the draft is shown or the user edited it (the
  // editor knows which), and the menu follows the text and the caret.
  void _onController() {
    _editor.selectionChanged();
    _reportSelection();
    _syncMenu(edited: _editor.takeEdit());
  }

  // Tells the behavior layer where the caret is (`insert` at the caret).
  void _reportSelection() {
    final s = _controller.selection;
    _c.reportSelection(_node.hasFocus && s.isValid ? (start: s.start, end: s.end) : null);
  }

  // The caret position of the draft under a global point.
  int? _offsetAt(Offset global) {
    final editable = editableTextKey.currentState?.renderEditable;
    if (editable == null || !editable.attached || !editable.hasSize) return null;
    return editable.getPositionForPoint(global).offset.clamp(0, _c.draft.peek().length);
  }

  // Feeds the menu the text and the caret; with no focus, or a range
  // selected, there is no match. Only the user's own text edit may open it.
  void _syncMenu({bool edited = false}) {
    if (_c.triggers.peek().isEmpty) return;
    final composing = _controller.value.composing;
    if (composing.isValid && !composing.isCollapsed) return;
    final selection = _controller.selection;
    final caret = _node.hasFocus && selection.isValid && selection.isCollapsed ? selection.baseOffset : null;
    _c.mentions.update(_controller.text, caret, edited: edited);
  }

  void _measureCaret() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      final match = _c.mentions.match.peek();
      final editable = editableTextKey.currentState?.renderEditable;
      if (match == null || editable == null || !editable.attached || !editable.hasSize) return;
      final rect = editable.getLocalRectForCaret(TextPosition(offset: match.start));
      if (_caretRect.peek() != rect) _caretRect.value = rect;
    });
  }

  void _chooseMention(int? index, ChangeSource source) {
    final choice = _c.mentions.choose(index);
    if (choice == null) return;
    // Marked text an input method still holds right after the match is part
    // of the query being typed: the token replaces it too, and the write
    // drops the composing range.
    final composing = _controller.value.composing;
    var end = choice.end;
    if (composing.isValid && !composing.isCollapsed && composing.start <= end && composing.end > end) {
      end = composing.end;
    }
    _editor.pendingSelection = caretAt(choice.start + 2);
    _c.insertToken(choice.trigger, choice.item, start: choice.start, end: end, source: source);
    _editor.pendingSelection = null;
    _node.requestFocus();
    _syncMenu();
  }

  // A chip's ×: the token leaves the value, as a Backspace would take it,
  // with the caret where it was.
  void _removeToken(String id) {
    if (_c.disabled.peek()) return;
    _node.requestFocus();
    _editor.removeToken(id);
  }

  // Whether the selection is a range of tokens alone (a selected chip).
  static bool _tokensOnly(TextEditingController c) {
    final s = c.selection;
    if (!s.isValid || s.isCollapsed || s.end > c.text.length) return false;
    return c.text.substring(s.start, s.end).split('').every((ch) => ch == tokenChar);
  }

  // A chip drag that no target of this composer took: the app's to carry on.
  void _chipDragEnd(Token token, DraggableDetails details) {
    _dropRect.value = null;
    if (details.wasAccepted) return;
    widget.onTokenDragOut?.call(token, _c.dragData(token), details.offset);
  }

  void _onFocus() {
    _focused.value = _listening.hasFocus;
    _controller.focused = _listening.hasFocus;
    _reportSelection();
    if (!_listening.hasFocus) _c.highlightSuggestion(null);
    _syncMenu();
  }

  KeyEventResult _onKey(FocusNode node, KeyEvent event) {
    if (event is! KeyDownEvent && event is! KeyRepeatEvent) return KeyEventResult.ignored;
    final composing = _controller.value.composing;
    if (composing.isValid && !composing.isCollapsed) return KeyEventResult.ignored;
    final keyboard = HardwareKeyboard.instance;
    final shift = keyboard.isShiftPressed;
    final plain = !shift && !keyboard.isAltPressed && !keyboard.isControlPressed && !keyboard.isMetaPressed;
    final key = event.logicalKey;
    final name = switch (key) {
      LogicalKeyboardKey.arrowDown => 'ArrowDown',
      LogicalKeyboardKey.arrowUp => 'ArrowUp',
      LogicalKeyboardKey.enter || LogicalKeyboardKey.numpadEnter => 'Enter',
      LogicalKeyboardKey.escape => 'Escape',
      LogicalKeyboardKey.tab => 'Tab',
      _ => null,
    };
    if (name == null) return KeyEventResult.ignored;
    // The open menu owns Enter, Tab, the arrows and Escape: nothing sends,
    // steers, recalls history or fills a suggestion meanwhile. Shift+Enter
    // (a new line) closes it with the typing; Shift+Tab moves focus back.
    // (Tab with nothing highlighted, like an empty list, moves on.)
    if (_c.mentions.open.peek() &&
        !((name == 'Enter' || name == 'Tab') && shift) &&
        !(name == 'Tab' && _c.mentions.highlighted.peek() == null)) {
      switch (name) {
        case 'ArrowDown':
          _c.mentions.move(1);
        case 'ArrowUp':
          _c.mentions.move(-1);
        case 'Enter' || 'Tab':
          _chooseMention(null, ChangeSource.keyboard);
        case 'Escape':
          _c.mentions.dismiss();
      }
      return KeyEventResult.handled;
    }
    if (plain && _c.suggestionKey(name)) return KeyEventResult.handled;
    if (name == 'Tab' && !shift && _c.fillPlaceholderSuggestion()) return KeyEventResult.handled;
    if ((name == 'ArrowUp' || name == 'ArrowDown') && plain) {
      final sel = _controller.selection;
      final caret = sel.isValid ? sel.start : _controller.text.length;
      final end = sel.isValid ? sel.end : caret;
      if (_c.historyKey(up: name == 'ArrowUp', caret: caret, selectionEnd: end)) return KeyEventResult.handled;
    }
    if (name == 'Enter' && !shift) {
      if (_c.disabled.peek()) return KeyEventResult.handled;
      final steerKey = _apple ? keyboard.isMetaPressed : keyboard.isControlPressed;
      if (steerKey && !keyboard.isAltPressed && _c.canSteer.peek() && _c.canSend.peek()) {
        _c.steerDraft(source: ChangeSource.keyboard);
        return KeyEventResult.handled;
      }
      _c.submit(source: ChangeSource.keyboard);
      return KeyEventResult.handled;
    }
    return KeyEventResult.ignored;
  }

  static bool get _apple =>
      defaultTargetPlatform == TargetPlatform.macOS || defaultTargetPlatform == TargetPlatform.iOS;

  // The paste shortcut (and anything else that dispatches PasteTextIntent):
  // the app's files first, the normal text paste when it has none. The await
  // ends in an event path (the funnel), after a mounted check.
  Future<void> _paste(PasteTextIntent intent) async {
    final read = widget.readClipboardFiles;
    if (read == null || !_c.canPasteFiles.peek()) {
      _pasteText(intent.cause);
      return;
    }
    final files = await read();
    if (!mounted) return;
    if (files.isEmpty || !_c.canPasteFiles.peek()) {
      _pasteText(intent.cause);
      return;
    }
    _c.pasteFiles(files, source: ChangeSource.keyboard);
  }

  void _pasteText(SelectionChangedCause cause) => _editor.pasteText();

  static bool get _touch =>
      defaultTargetPlatform == TargetPlatform.iOS || defaultTargetPlatform == TargetPlatform.android;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final w = widget;
    final hx = const EdgeInsets.symmetric(horizontal: 8);

    final card = Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const SizedBox(height: 8),
        _Region(
          open: _filesOpen,
          builder: (context) => Padding(
            padding: hx.copyWith(bottom: 8),
            child: Reactive(builder: (context) => _files(t)),
          ),
        ),
        if (w.showQueue)
          _Region(
            open: _queueOpen,
            builder: (context) => Padding(
              padding: hx.copyWith(bottom: 8),
              child: _QueueList(controller: _c, animate: _settled, labels: w),
            ),
          ),
        Padding(padding: hx, child: _field(t)),
        const SizedBox(height: 4),
        Padding(padding: hx, child: _footer(t)),
        _Region(open: _c.suggestionsOpen, fadeOut: false, builder: (context) => _suggestions(t)),
        const SizedBox(height: 8),
        // Politely announces the auto-dispatch of a queued message.
        Reactive(
          builder: (context) =>
              Semantics(liveRegion: true, label: _c.announcement.value, child: const SizedBox.shrink()),
        ),
        // The mentions menu's status (loading, no matches, the count), said
        // once typing pauses.
        Reactive(
          builder: (context) => Semantics(liveRegion: true, label: _status.value, child: const SizedBox.shrink()),
        ),
      ],
    );

    Widget body = ReactivePaint(
      painter: _CardPainter(
        // A level above its region (web `layer.raised`), so it holds on a
        // muted or raised area where a fixed surface 2 would melt in.
        color: t.surface(GlazeElevation.of(context) + 1),
        shadows: t.shadow(2),
        radius: t.shape.container,
        hover: _edgeHover.value,
        focus: _edgeFocus.value,
        drag: _edgeDrag.value,
        hoverColor: t.colors.border,
        focusColor: GlazeColor.fade(t.colors.foreground, 0.2),
        dragColor: t.brand.focusRing,
      ),
      child: GlazeElevation(level: 2, child: card),
    );
    body = GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: () {
        if (w.clickToFocus && !_c.disabled.peek()) _node.requestFocus();
      },
      child: body,
    );
    body = MouseRegion(
      cursor: w.clickToFocus ? SystemMouseCursors.text : MouseCursor.defer,
      onEnter: (e) {
        if (e.kind != PointerDeviceKind.touch) _hovered.value = true;
      },
      onExit: (_) => _hovered.value = false,
      child: body,
    );
    return Reactive(
      builder: (context) {
        final off = _c.disabled.value;
        return Semantics(
          container: true,
          enabled: !off,
          child: IgnorePointer(
            ignoring: off,
            child: Opacity(opacity: off ? 0.5 : 1, child: body),
          ),
        );
      },
    );
  }

  // --- files --------------------------------------------------------------

  Widget _files(GlazeThemeData t) {
    final current = _c.files.value;
    if (current.isNotEmpty) _lastFiles = current;
    final files = current.isEmpty ? _lastFiles : current;
    return Wrap(
      spacing: 8,
      runSpacing: 8,
      children: [
        for (var i = 0; i < files.length; i++)
          _Pop(
            key: ObjectKey(files[i]),
            animate: _settled,
            scale: 0.9,
            child: _FileTile(
              removeLabel: widget.removeFileLabel(files[i].name),
              file: files[i],
              size: widget.filePreviewSize,
              touch: _touch,
              onRemove: () {
                final index = _c.files.peek().indexOf(files[i]);
                if (_c.files.peek().length == 1 && index == 0) _lastFiles = files;
                if (index >= 0) _c.attachments.removeAt(index);
              },
            ),
          ),
      ],
    );
  }

  // --- field --------------------------------------------------------------

  Widget _field(GlazeThemeData t) {
    final size = t.size;
    final style = t.text.control.copyWith(
      fontSize: size.composerText,
      height: size.composerLeading / size.composerText,
    );
    final muted = style.copyWith(color: t.colors.mutedForeground);
    final selection = t.brand.softActive;
    return Reactive(
      builder: (context) {
        final off = _c.disabled.value;
        _controller
          ..onRemove = off ? null : _removeToken
          ..removeLabel = widget.removeTokenLabel
          ..describe = widget.announcements.describe
          ..dragEnabled = !off && _c.triggers.value.isNotEmpty
          ..dragOwner = this
          ..touchDrag = _touch
          ..onDragEnd = _chipDragEnd;
        // A selection of tokens alone shows on the chips (their ring), not as
        // a brand tint behind them.
        Widget editable = ListenableBuilder(
          listenable: _controller,
          builder: (context, _) => EditableText(
            key: editableTextKey,
            controller: _controller,
            inputFormatters: [_editor.formatter],
            undoController: _undo,
            focusNode: _node,
            style: style,
            cursorColor: t.colors.foreground,
            backgroundCursorColor: t.colors.muted,
            selectionColor: _tokensOnly(_controller) ? const Color(0x00000000) : selection,
            cursorWidth: 1.5,
            cursorHeight: size.composerText * 1.2,
            cursorOpacityAnimates: false,
            minLines: widget.minRows,
            maxLines: widget.maxRows,
            autocorrect: false,
            readOnly: off,
            enableInteractiveSelection: !off,
            showSelectionHandles: false,
            rendererIgnoresPointer: true,
            autofocus: widget.autofocus,
            keyboardType: TextInputType.multiline,
            textInputAction: TextInputAction.newline,
            textScaler: TextScaler.noScaling,
            mouseCursor: off ? SystemMouseCursors.basic : SystemMouseCursors.text,
          ),
        );
        editable = _gestures.buildGestureDetector(behavior: HitTestBehavior.translucent, child: editable);
        editable = Focus(canRequestFocus: false, skipTraversal: true, onKeyEvent: _onKey, child: editable);
        editable = Actions(
          actions: <Type, Action<Intent>>{
            ..._editor.actions,
            PasteTextIntent: CallbackAction<PasteTextIntent>(
              onInvoke: (intent) {
                unawaited(_paste(intent));
                return null;
              },
            ),
          },
          child: editable,
        );
        editable = DefaultTextEditingShortcuts(child: editable);
        editable = ExcludeFocus(excluding: off, child: editable);

        final placeholder = Reactive(
          builder: (context) {
            if (_c.draft.value.isNotEmpty) return const SizedBox.shrink();
            final dragging = _c.dragging.value;
            final ghost = _c.ghost.value;
            if (ghost != null && !dragging) {
              return Row(
                spacing: 6,
                children: [
                  Flexible(
                    child: Text(ghost, style: muted, maxLines: 1, softWrap: false, overflow: TextOverflow.ellipsis),
                  ),
                  _Keycap(label: 'Tab'),
                ],
              );
            }
            return Text(
              dragging ? widget.dropLabel : widget.placeholder,
              style: muted,
              maxLines: 1,
              softWrap: false,
              overflow: TextOverflow.ellipsis,
            );
          },
        );
        final stack = Stack(
          alignment: AlignmentDirectional.topStart,
          fit: StackFit.passthrough,
          children: [
            ExcludeSemantics(child: IgnorePointer(child: placeholder)),
            editable,
            if (_c.triggers.value.isNotEmpty)
              Positioned.fill(
                child: IgnorePointer(
                  child: MentionMenu(
                    controller: _c,
                    anchor: _caretRect,
                    label: widget.mentionsLabel,
                    loadingLabel: widget.loadingLabel,
                    emptyLabel: widget.mentionsEmptyLabel,
                    onChoose: (i) => _chooseMention(i, ChangeSource.mouse),
                  ),
                ),
              ),
            // Where a dragged chip would land.
            Positioned.fill(
              child: IgnorePointer(
                child: Reactive(
                  builder: (context) {
                    final rect = _dropRect.value;
                    if (rect == null) return const SizedBox.shrink();
                    return Stack(
                      clipBehavior: Clip.none,
                      children: [
                        Positioned(
                          left: rect.left - 1,
                          top: rect.top,
                          width: 2,
                          height: rect.height,
                          child: DecoratedBox(
                            decoration: BoxDecoration(color: t.brand.focusRing, borderRadius: BorderRadius.circular(1)),
                          ),
                        ),
                      ],
                    );
                  },
                ),
              ),
            ),
          ],
        );
        // A chip dragged within the field lands at the caret position under
        // the pointer, shown by a caret at the drop point.
        final target = DragTarget<ChipDrag>(
          onWillAcceptWithDetails: (d) => identical(d.data.owner, this) && !_c.disabled.peek(),
          onMove: (d) {
            final at = _offsetAt(d.offset);
            final editable = editableTextKey.currentState?.renderEditable;
            _dropRect.value = at == null || editable == null
                ? null
                : editable.getLocalRectForCaret(TextPosition(offset: at));
          },
          onLeave: (_) => _dropRect.value = null,
          onAcceptWithDetails: (d) {
            _dropRect.value = null;
            final at = _offsetAt(d.offset);
            final id = d.data.token.id;
            if (at != null && id != null) _editor.moveToken(id, at);
            _node.requestFocus();
          },
          builder: (context, _, _) => stack,
        );
        return Reactive(
          builder: (context) {
            final ghost = _c.ghost.value;
            return MergeSemantics(
              child: Semantics(
                textField: true,
                multiline: true,
                enabled: !off,
                label: widget.semanticLabel,
                hint: ghost != null
                    ? widget.suggestionHint(ghost)
                    : (_c.draft.value.isEmpty ? widget.placeholder : null),
                child: Padding(
                  // FF keeps the textarea inline-block: the 6px descender gap
                  // under it is part of the look.
                  padding: EdgeInsets.only(bottom: 6),
                  child: Padding(padding: EdgeInsets.all(size.composerPad), child: target),
                ),
              ),
            );
          },
        );
      },
    );
  }

  // --- footer -------------------------------------------------------------

  Widget _footer(GlazeThemeData t) {
    final w = widget;
    return Row(
      spacing: t.size.composerGap,
      children: [
        Expanded(
          child: Align(
            alignment: AlignmentDirectional.centerStart,
            child: w.leftSlot == null
                ? const SizedBox.shrink()
                : Row(mainAxisSize: MainAxisSize.min, spacing: 6, children: [w.leftSlot!(context, _c)]),
          ),
        ),
        Row(
          mainAxisSize: MainAxisSize.min,
          spacing: 6,
          children: [
            if (w.rightSlot != null) w.rightSlot!(context, _c),
            _SendButton(controller: _c, sendLabel: w.sendLabel, stopLabel: w.stopLabel, queueLabel: w.queueLabel),
          ],
        ),
      ],
    );
  }

  // --- suggestions ----------------------------------------------------------

  Widget _suggestions(GlazeThemeData t) {
    final size = t.size;
    final style = t.text.control.copyWith(
      fontSize: size.composerText,
      height: size.composerLeading / size.composerText,
    );
    return Padding(
      padding: const EdgeInsets.only(top: 4),
      child: DecoratedBox(
        decoration: BoxDecoration(
          border: Border(top: BorderSide(color: GlazeColor.fade(t.colors.border, 0.6))),
        ),
        child: Padding(
          padding: const EdgeInsets.fromLTRB(6, 6, 6, 0),
          child: Semantics(
            label: widget.suggestionsLabel,
            container: true,
            child: GlazeFluidHover(
              key: _fluid,
              highlight: GlazeFluidLook(color: t.colors.hover, radius: t.shape.bg),
              onActiveChange: (i) {
                if (_c.activeSuggestion.peek() != i) _c.highlightSuggestion(i);
              },
              child: Reactive(
                builder: (context) {
                  final list = _c.suggestions.value;
                  final active = _c.activeSuggestion.value;
                  return Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      for (var i = 0; i < list.length; i++)
                        GlazeFluidItem(
                          index: i,
                          child: Semantics(
                            button: true,
                            selected: i == active,
                            label: list[i],
                            excludeSemantics: true,
                            onTap: () => _c.acceptSuggestion(i, source: ChangeSource.accessibility),
                            child: GestureDetector(
                              behavior: HitTestBehavior.opaque,
                              onTap: () {
                                _c.acceptSuggestion(i, source: ChangeSource.mouse);
                                _node.requestFocus();
                              },
                              child: MouseRegion(
                                cursor: SystemMouseCursors.click,
                                child: SizedBox(
                                  height: size.composerRow,
                                  child: Padding(
                                    padding: EdgeInsets.symmetric(horizontal: size.composerRowPx),
                                    child: Row(
                                      spacing: 8,
                                      children: [
                                        Expanded(
                                          child: Text(
                                            list[i],
                                            maxLines: 1,
                                            softWrap: false,
                                            overflow: TextOverflow.ellipsis,
                                            style: style.copyWith(
                                              color: i == active ? t.colors.foreground : t.colors.mutedForeground,
                                            ),
                                          ),
                                        ),
                                        if (active == null && i == 0)
                                          GlazeIcon(iconArrowDown, size: 13, color: t.colors.mutedForeground)
                                        else
                                          Opacity(
                                            opacity: i == active ? 1 : 0,
                                            child: GlazeIcon(iconCornerDownLeft, size: 13, color: t.colors.foreground),
                                          ),
                                      ],
                                    ),
                                  ),
                                ),
                              ),
                            ),
                          ),
                        ),
                    ],
                  );
                },
              ),
            ),
          ),
        ),
      ),
    );
  }
}

// --- the card ---------------------------------------------------------------

class _CardPainter extends ReactivePainter {
  _CardPainter({
    required this.color,
    required this.shadows,
    required this.radius,
    required this.hover,
    required this.focus,
    required this.drag,
    required this.hoverColor,
    required this.focusColor,
    required this.dragColor,
  });

  final Color color;
  final List<GlazeBoxShadow> shadows;
  final double radius;
  final Readable<double> hover;
  final Readable<double> focus;
  final Readable<double> drag;
  final Color hoverColor;
  final Color focusColor;
  final Color dragColor;

  @override
  void paint(Canvas canvas, Size size) {
    final box = rrectOf(Offset.zero & size, radius);
    paintBoxShadows(canvas, box, shadows);
    canvas.drawRRect(box, Paint()..color = color);
    // The edge recolors the hairline ring in place (web `data-edge`).
    const clear = Color(0x00000000);
    final e = Color.lerp(
      Color.lerp(Color.lerp(clear, hoverColor, hover.value), focusColor, focus.value),
      dragColor,
      drag.value,
    )!;
    if (e.a > 0) paintOuterRing(canvas, box, e);
  }
}

/// A keycap (the web's composer `kbd`): a 1px border on the background.
class _Keycap extends StatelessWidget {
  const _Keycap({required this.label});
  final String label;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    return Transform.translate(
      offset: const Offset(0, -1),
      child: Container(
        height: t.size.composerKbd,
        padding: const EdgeInsets.symmetric(horizontal: 4),
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: t.colors.background,
          border: Border.all(color: t.colors.border),
          borderRadius: BorderRadius.circular(t.shape.kbd),
        ),
        child: Text(label, style: t.text.footnote.copyWith(color: t.colors.mutedForeground, height: 1)),
      ),
    );
  }
}

// --- regions ----------------------------------------------------------------

/// A collapsible region (web `data-im-region` on Collapsible): its height
/// springs between zero and the content's on `moderate` (bounce 0); one open
/// at first build is not animated. While closing it keeps drawing the last
/// content. [fadeOut] false: the exit is height only (the suggestions).
class _Region extends StatefulWidget {
  const _Region({required this.open, required this.builder, this.fadeOut = true});
  final Readable<bool> open;
  final WidgetBuilder builder;
  final bool fadeOut;

  @override
  State<_Region> createState() => _RegionState();
}

class _RegionState extends State<_Region> with TickerProviderStateMixin, ReactiveState<_Region> {
  late final GlazeMotion<double> _p = motionDouble(widget.open.peek() ? 1 : 0, name: 'inputMessage.region');
  late final Signal<bool> _opening = signal(widget.open.peek(), name: 'inputMessage.regionOpening');
  late void Function() _stop;

  @override
  void initState() {
    super.initState();
    _stop = watch(() => widget.open.value, (open, previous, _) {
      if (previous == null) return;
      _opening.value = open;
      _p.animateTo(
        open ? 1 : 0,
        const GlazeTransition.spring(GlazeMotionTokens.moderate),
        reduced: glazeReducedMotion(context),
      );
    });
  }

  @override
  void dispose() {
    _stop();
    _p.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final content = widget.builder(context);
    return Reactive(
      builder: (context) {
        final p = _p.value.value;
        final opening = _opening.value;
        if (p <= 0 && !opening) return const SizedBox.shrink();
        final opacity = (opening || widget.fadeOut) ? p.clamp(0.0, 1.0) : 1.0;
        return ClipRect(
          child: Align(
            alignment: AlignmentDirectional.topStart,
            heightFactor: p.clamp(0.0, 1.0),
            child: Opacity(
              opacity: opacity,
              child: IgnorePointer(
                ignoring: !opening,
                child: ExcludeFocus(excluding: !opening, child: content),
              ),
            ),
          ),
        );
      },
    );
  }
}

/// A tile or row that pops in (opacity and [scale] → 1 on the `fast`
/// spring) when it appears after the first frame.
class _Pop extends StatefulWidget {
  const _Pop({super.key, required this.animate, required this.child, this.scale = 0.97});
  final bool animate;
  final double scale;
  final Widget child;

  @override
  State<_Pop> createState() => _PopState();
}

class _PopState extends State<_Pop> with TickerProviderStateMixin {
  late final GlazeMotion<double> _p = motionDouble(widget.animate ? 0 : 1, name: 'inputMessage.pop');
  bool _reduced = false;

  @override
  void initState() {
    super.initState();
    _reduced = context.getInheritedWidgetOfExactType<MediaQuery>()?.data.disableAnimations ?? false;
    if (widget.animate) _p.animateTo(1, const GlazeTransition.spring(GlazeMotionTokens.fast));
  }

  @override
  void dispose() {
    _p.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Reactive(
    builder: (context) {
      final p = _p.value.value;
      final s = _reduced ? 1.0 : widget.scale + (1 - widget.scale) * p;
      return Opacity(
        opacity: p.clamp(0.0, 1.0),
        child: Transform.scale(scale: s, child: widget.child),
      );
    },
  );
}

// --- file tiles -------------------------------------------------------------

class _FileTile extends StatefulWidget {
  const _FileTile({
    required this.file,
    required this.size,
    required this.touch,
    required this.onRemove,
    required this.removeLabel,
  });
  final String removeLabel;
  final GlazeFile file;
  final double size;
  final bool touch;
  final VoidCallback onRemove;

  @override
  State<_FileTile> createState() => _FileTileState();
}

class _FileTileState extends State<_FileTile> {
  final Signal<bool> _hover = signal(false, name: 'inputMessage.tileHover');

  bool get _image {
    final f = widget.file;
    final type = (f.mimeType ?? '').toLowerCase();
    return type.startsWith('image/') || const {'.png', '.jpg', '.jpeg', '.gif', '.webp'}.contains(f.extension);
  }

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final f = widget.file;
    final radius = math.max(0.0, t.shape.container - 8);
    final bytes = f.bytes;
    final glyph = ColoredBox(
      color: t.colors.muted,
      child: Center(child: GlazeIcon(_image ? iconFileImage : iconFileText, size: 24, color: t.colors.mutedForeground)),
    );
    final preview = _image && bytes != null
        ? Image.memory(
            bytes,
            fit: BoxFit.cover,
            width: widget.size,
            height: widget.size,
            gaplessPlayback: true,
            errorBuilder: (context, _, _) => glyph,
          )
        : null;
    return MouseRegion(
      onEnter: (_) => _hover.value = true,
      onExit: (_) => _hover.value = false,
      child: SizedBox.square(
        dimension: widget.size,
        child: Stack(
          children: [
            Positioned.fill(
              child: Semantics(
                image: true,
                label: f.name,
                child: ClipRRect(borderRadius: BorderRadius.circular(radius), child: preview ?? glyph),
              ),
            ),
            Positioned(
              top: 4,
              right: 4,
              child: Reactive(
                builder: (context) => _RemoveBadge(
                  visible: widget.touch || _hover.value,
                  label: widget.removeLabel,
                  onPressed: widget.onRemove,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// The tile's remove badge: a 20px dark disc with a white ×, fixed in every
/// theme so it reads over any image.
class _RemoveBadge extends StatelessWidget {
  const _RemoveBadge({required this.visible, required this.label, required this.onPressed});
  final bool visible;
  final String label;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    return GlazePressable(
      onPressed: onPressed,
      semanticLabel: label,
      excludeChildSemantics: true,
      builder: (context, state) => Reactive(
        builder: (context) {
          final shown = visible || state.focusVisible.value;
          return AnimatedOpacity(
            opacity: shown ? 1 : 0,
            duration: GlazeMotionTokens.colorFade,
            curve: glazeTailwindEase,
            child: IgnorePointer(
              ignoring: !shown,
              child: Container(
                width: 20,
                height: 20,
                decoration: BoxDecoration(
                  color: const Color(0xFF171717),
                  shape: BoxShape.circle,
                  border: state.focusVisible.value ? Border.all(color: t.brand.focusRing) : null,
                ),
                child: const Center(child: GlazeIcon(iconX, size: 12, strokeWidth: 2.5, color: Color(0xFFFFFFFF))),
              ),
            ),
          );
        },
      ),
    );
  }
}

// --- queue rows -------------------------------------------------------------

class _QueueList extends StatefulWidget {
  const _QueueList({required this.controller, required this.animate, required this.labels});
  final InputMessageController controller;
  final bool animate;
  final GlazeInputMessage labels;

  @override
  State<_QueueList> createState() => _QueueListState();
}

class _QueueListState extends State<_QueueList> {
  // The row being dragged, its index at grab, and the pointer travel.
  String? _dragId;
  int _grabIndex = 0;
  double _dy = 0;

  double _pitch(GlazeThemeData t) => t.size.composerRow + 4;

  void _start(String id, int index) => setState(() {
    _dragId = id;
    _grabIndex = index;
    _dy = 0;
  });

  void _update(double delta, GlazeThemeData t) {
    final c = widget.controller;
    final queue = c.queue.peek();
    final id = _dragId;
    if (id == null) return;
    setState(() => _dy += delta);
    final pitch = _pitch(t);
    final target = (_grabIndex + (_dy / pitch).round()).clamp(0, queue.length - 1);
    final current = queue.indexWhere((q) => q.id == id);
    if (current < 0 || target == current) return;
    final ids = [for (final q in queue) q.id]..remove(id);
    ids.insert(target, id);
    c.reorderQueued(ids, source: ChangeSource.mouse);
  }

  void _end() => setState(() => _dragId = null);

  List<QueuedMessage> _last = const [];

  @override
  Widget build(BuildContext context) => Reactive(builder: _build);

  Widget _build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final current = widget.controller.queue.value;
    if (current.isNotEmpty) _last = current;
    final queue = current.isEmpty ? _last : current;
    final pitch = _pitch(t);
    final dragIndex = _dragId == null ? -1 : queue.indexWhere((q) => q.id == _dragId);
    // The dragged row follows the pointer: its travel less the slots the
    // reorder already moved it.
    final dragOffset = dragIndex < 0 ? 0.0 : _dy - (dragIndex - _grabIndex) * pitch;
    final rows = <Widget>[];
    Widget? dragged;
    for (var i = 0; i < queue.length; i++) {
      final item = queue[i];
      final row = _QueueRow(
        key: ValueKey(item.id),
        item: item,
        index: i,
        count: queue.length,
        pitch: pitch,
        dragging: i == dragIndex,
        dragOffset: i == dragIndex ? dragOffset : 0,
        animate: widget.animate,
        controller: widget.controller,
        labels: widget.labels,
        onDragStart: () => _start(item.id, i),
        onDragUpdate: (d) => _update(d, t),
        onDragEnd: _end,
      );
      if (i == dragIndex) {
        dragged = row;
      } else {
        rows.add(row);
      }
    }
    return Semantics(
      label: widget.labels.queuedLabel,
      container: true,
      child: SizedBox(
        height: queue.isEmpty ? 0 : queue.length * pitch - 4,
        child: Stack(clipBehavior: Clip.none, children: [...rows, ?dragged]),
      ),
    );
  }
}

class _QueueRow extends StatefulWidget {
  const _QueueRow({
    super.key,
    required this.item,
    required this.index,
    required this.count,
    required this.pitch,
    required this.dragging,
    required this.dragOffset,
    required this.animate,
    required this.controller,
    required this.labels,
    required this.onDragStart,
    required this.onDragUpdate,
    required this.onDragEnd,
  });

  final QueuedMessage item;
  final int index;
  final int count;
  final double pitch;
  final bool dragging;
  final double dragOffset;
  final bool animate;
  final InputMessageController controller;
  final GlazeInputMessage labels;
  final VoidCallback onDragStart;
  final ValueChanged<double> onDragUpdate;
  final VoidCallback onDragEnd;

  @override
  State<_QueueRow> createState() => _QueueRowState();
}

class _QueueRowState extends State<_QueueRow> with TickerProviderStateMixin {
  // The slide into a new slot: an offset that springs back to 0 (`fast`).
  late final GlazeMotion<double> _slide = motionDouble(0, name: 'inputMessage.rowSlide');
  final Signal<bool> _hover = signal(false, name: 'inputMessage.rowHover');
  final _focus = FocusNode(debugLabel: 'GlazeInputMessage.row');
  bool _reduced = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _reduced = glazeReducedMotion(context);
  }

  // A slide decided in didUpdateWidget: drawn this frame from the field,
  // handed to the motion after it (no signal writes during a frame).
  double? _pending;

  @override
  void didUpdateWidget(_QueueRow old) {
    super.didUpdateWidget(old);
    double? from;
    if (old.dragging && !widget.dragging) {
      // Released: spring from where the pointer left it into the slot.
      from = old.dragOffset;
    } else if (!widget.dragging && old.index != widget.index) {
      from = (_pending ?? _slide.value.peek()) + (old.index - widget.index) * widget.pitch;
    }
    if (from == null || from == 0) return;
    _pending = from;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted || _pending == null) return;
      final start = _pending!;
      _pending = null;
      _slide.jumpTo(start);
      _slide.animateTo(0, const GlazeTransition.spring(GlazeMotionTokens.fast), reduced: _reduced);
    });
  }

  @override
  void dispose() {
    _slide.dispose();
    _focus.dispose();
    super.dispose();
  }

  KeyEventResult _onKey(FocusNode node, KeyEvent event) {
    if (event is! KeyDownEvent && event is! KeyRepeatEvent) return KeyEventResult.ignored;
    final c = widget.controller;
    final id = widget.item.id;
    final key = event.logicalKey;
    final alt = HardwareKeyboard.instance.isAltPressed;
    if (key == LogicalKeyboardKey.enter || key == LogicalKeyboardKey.f2) {
      c.editQueued(id);
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.delete || key == LogicalKeyboardKey.backspace) {
      c.removeQueued(id, source: ChangeSource.keyboard);
      return KeyEventResult.handled;
    }
    if (alt && (key == LogicalKeyboardKey.arrowUp || key == LogicalKeyboardKey.arrowDown)) {
      c.moveQueued(id, key == LogicalKeyboardKey.arrowUp ? -1 : 1);
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) _focus.requestFocus();
      });
      return KeyEventResult.handled;
    }
    return KeyEventResult.ignored;
  }

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final size = t.size;
    final item = widget.item;
    final label = item.labelWith(widget.labels.attachmentCountLabel);
    final touch = defaultTargetPlatform == TargetPlatform.iOS || defaultTargetPlatform == TargetPlatform.android;
    final body = Focus(
      focusNode: _focus,
      onKeyEvent: _onKey,
      child: Builder(
        builder: (context) {
          final focused = Focus.of(context).hasFocus;
          return Container(
            height: size.composerRow,
            padding: EdgeInsets.symmetric(horizontal: size.composerRowPx),
            decoration: BoxDecoration(
              color: t.colors.muted,
              borderRadius: BorderRadius.circular(t.shape.item),
              boxShadow: focused && GlazeModality.keyboard.peek()
                  ? [BoxShadow(color: t.brand.focusRing, spreadRadius: 1)]
                  : null,
            ),
            child: Row(
              spacing: 8,
              children: [
                if (item.files.isNotEmpty)
                  Row(
                    mainAxisSize: MainAxisSize.min,
                    spacing: 2,
                    children: [
                      GlazeIcon(iconImage, size: 13, color: t.colors.mutedForeground),
                      if (item.text.isNotEmpty)
                        Text(
                          '${item.files.length}',
                          style: t.text.body.copyWith(
                            color: t.colors.mutedForeground,
                            fontFeatures: const [FontFeature.tabularFigures()],
                          ),
                        ),
                    ],
                  ),
                Expanded(
                  // Only the label takes a double click: a double-tap
                  // recognizer over the buttons would hold their taps back.
                  child: GestureDetector(
                    behavior: HitTestBehavior.opaque,
                    onDoubleTap: () => widget.controller.editQueued(item.id, source: ChangeSource.mouse),
                    child: Text(
                      label,
                      maxLines: 1,
                      softWrap: false,
                      overflow: TextOverflow.ellipsis,
                      style: t.text.body,
                    ),
                  ),
                ),
                Reactive(
                  builder: (context) {
                    final shown = touch || _hover.value || focused;
                    if (!widget.controller.canSteer.value) return const SizedBox.shrink();
                    return _RowButton(
                      icon: iconArrowUp,
                      label: '${widget.labels.steerLabel}: $label',
                      shown: shown,
                      onPressed: () => widget.controller.steerQueued(item.id),
                    );
                  },
                ),
                Reactive(
                  builder: (context) {
                    final shown = touch || _hover.value || focused;
                    return GlazePressable(
                      onPressed: () => widget.controller.removeQueued(item.id),
                      semanticLabel: widget.labels.removeQueuedLabel(label),
                      excludeChildSemantics: true,
                      builder: (context, state) => Reactive(
                        builder: (context) {
                          final hot = state.hovered.value;
                          final visible = shown || state.focusVisible.value;
                          return AnimatedOpacity(
                            opacity: visible ? 1 : 0,
                            duration: GlazeMotionTokens.colorFade,
                            curve: glazeTailwindEase,
                            child: Container(
                              width: 20,
                              height: 20,
                              decoration: BoxDecoration(
                                color: hot ? t.colors.hover : const Color(0x00000000),
                                shape: BoxShape.circle,
                              ),
                              child: Center(
                                child: GlazeIcon(
                                  iconX,
                                  size: 13,
                                  strokeWidth: 2.5,
                                  color: hot ? t.colors.foreground : t.colors.mutedForeground,
                                ),
                              ),
                            ),
                          );
                        },
                      ),
                    );
                  },
                ),
              ],
            ),
          );
        },
      ),
    );
    final row = Semantics(
      label: widget.labels.queuedItemLabel(widget.index + 1, widget.count, label),
      hint: widget.labels.queuedItemHint,
      container: true,
      child: MouseRegion(
        cursor: widget.dragging ? SystemMouseCursors.grabbing : SystemMouseCursors.grab,
        onEnter: (_) => _hover.value = true,
        onExit: (_) => _hover.value = false,
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: () => _focus.requestFocus(),
          onVerticalDragStart: (_) => widget.onDragStart(),
          onVerticalDragUpdate: (d) => widget.onDragUpdate(d.delta.dy),
          onVerticalDragEnd: (_) => widget.onDragEnd(),
          onVerticalDragCancel: widget.onDragEnd,
          child: body,
        ),
      ),
    );
    return Positioned(
      left: 0,
      right: 0,
      top: widget.index * widget.pitch,
      height: widget.pitch - 4,
      child: _Pop(
        animate: widget.animate,
        child: Reactive(
          builder: (context) => Transform.translate(
            offset: Offset(0, widget.dragging ? widget.dragOffset : (_pending ?? _slide.value.value)),
            child: row,
          ),
        ),
      ),
    );
  }
}

/// A queued row's icon button (Send now): 20px, shown with the row's other
/// affordances (hover, focus, touch).
class _RowButton extends StatelessWidget {
  const _RowButton({required this.icon, required this.label, required this.shown, required this.onPressed});
  final SigilIconData icon;
  final String label;
  final bool shown;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    return GlazePressable(
      onPressed: onPressed,
      semanticLabel: label,
      excludeChildSemantics: true,
      builder: (context, state) => Reactive(
        builder: (context) {
          final hot = state.hovered.value;
          final visible = shown || state.focusVisible.value;
          return AnimatedOpacity(
            opacity: visible ? 1 : 0,
            duration: GlazeMotionTokens.colorFade,
            curve: glazeTailwindEase,
            child: Container(
              width: 20,
              height: 20,
              decoration: BoxDecoration(color: hot ? t.colors.hover : const Color(0x00000000), shape: BoxShape.circle),
              child: Center(
                child: GlazeIcon(
                  icon,
                  size: 13,
                  strokeWidth: 2.5,
                  color: hot ? t.colors.foreground : t.colors.mutedForeground,
                ),
              ),
            ),
          );
        },
      ),
    );
  }
}

// --- send button ------------------------------------------------------------

/// FF's icon-sm primary Button (28px, 24 compact): an arrow, or a rounded
/// square while it stops a response. The glyph swap waits for the leaving
/// glyph (AnimatePresence `mode="wait"`).
class _SendButton extends StatefulWidget {
  const _SendButton({
    required this.controller,
    required this.sendLabel,
    required this.stopLabel,
    required this.queueLabel,
  });
  final InputMessageController controller;
  final String sendLabel;
  final String stopLabel;
  final String queueLabel;

  @override
  State<_SendButton> createState() => _SendButtonState();
}

class _SendButtonState extends State<_SendButton> with TickerProviderStateMixin, ReactiveState<_SendButton> {
  InputMessageController get _c => widget.controller;
  late final Signal<bool> _shownStop = signal(_c.mode.peek() == InputMessageMode.stop, name: 'inputMessage.shownStop');
  late final GlazeMotion<double> _glyph = motionDouble(1, name: 'inputMessage.glyph');
  late final GlazeMotion<double> _hover = motionDouble(0, name: 'inputMessage.sendHover');
  late final void Function() _stop;
  late final Computed<bool> _off = computed(() => !_c.buttonEnabled.value, name: 'inputMessage.sendOff');
  bool _reduced = false;

  @override
  void initState() {
    super.initState();
    _stop = watch(() => _c.mode.value == InputMessageMode.stop, (stop, previous, _) {
      if (previous == null || stop == _shownStop.peek() && _glyph.target == 1) return;
      _glyph.animateTo(
        0,
        const GlazeTransition.exit(GlazeMotionTokens.fast),
        reduced: _reduced,
        onEnd: () {
          if (!mounted) return;
          _shownStop.value = _c.mode.peek() == InputMessageMode.stop;
          _glyph.animateTo(1, const GlazeTransition.spring(GlazeMotionTokens.fast), reduced: _reduced);
        },
      );
    });
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _reduced = glazeReducedMotion(context);
  }

  @override
  void dispose() {
    _stop();
    _glyph.dispose();
    _hover.dispose();
    super.dispose();
  }

  String _label(InputMessageMode m) => switch (m) {
    InputMessageMode.stop => widget.stopLabel,
    InputMessageMode.queue => widget.queueLabel,
    InputMessageMode.send => widget.sendLabel,
  };

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final size = t.size.composerSend;
    return Reactive(
      builder: (context) => GlazePressable(
        onActivate: (source) => _c.press(source: source),
        disabled: _off,
        semanticLabel: _label(_c.mode.value),
        excludeChildSemantics: true,
        onHoverChange: (h) => _hover.animateTo(h ? 1 : 0, GlazeTransition.fade),
        builder: (context, state) => Reactive(
          builder: (context) {
            final off = state.disabled.value;
            final bg = Color.lerp(t.brand.primary, t.brand.primaryHover, off ? 0 : _hover.value.value)!;
            final p = _glyph.value.value;
            final scale = _reduced ? 1.0 : 0.6 + 0.4 * p;
            final fg = t.brand.primaryForeground;
            final glyph = _shownStop.value
                ? Container(
                    width: 12,
                    height: 12,
                    decoration: BoxDecoration(color: fg, borderRadius: BorderRadius.circular(3)),
                  )
                : GlazeIcon(iconArrowUp, size: t.size.composerSendIcon, color: fg);
            return Opacity(
              opacity: off ? 0.5 : 1,
              child: CustomPaint(
                painter: _SendPainter(
                  bg: bg,
                  radius: t.shape.button,
                  focus: state.focusVisible.value ? t.brand.focusRing : null,
                ),
                child: SizedBox.square(
                  dimension: size,
                  child: Center(
                    child: Opacity(
                      opacity: p.clamp(0.0, 1.0),
                      child: Transform.scale(scale: scale, child: glyph),
                    ),
                  ),
                ),
              ),
            );
          },
        ),
      ),
    );
  }
}

class _SendPainter extends CustomPainter {
  _SendPainter({required this.bg, required this.radius, this.focus});
  final Color bg;
  final double radius;
  final Color? focus;

  @override
  void paint(Canvas canvas, Size size) {
    final box = rrectOf(Offset.zero & size, radius);
    canvas.drawRRect(box, Paint()..color = bg);
    if (focus != null) paintOuterRing(canvas, box, focus!);
  }

  @override
  bool shouldRepaint(_SendPainter old) => old.bg != bg || old.radius != radius || old.focus != focus;
}
