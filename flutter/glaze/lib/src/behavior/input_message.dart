// The chat composer's behavior (web `InputMessage`, src/components/
// input-message.tsx, FF registry/default/input-message.tsx): the send
// button's mode, sending and queueing, the queue's edits and reorder, the
// auto-dispatch on the streaming to idle edge, history recall and the
// suggested prompts. Text and files go through their own controllers
// (InputController, FileInputController), so every change is asked before it
// is written, as on the web.
import 'dart:async' show scheduleMicrotask, unawaited;

import 'package:rill/rill.dart';

import 'agent.dart';
import 'change.dart';
import 'file_input.dart';
import 'input.dart';
import 'mentions.dart';
import 'token_codec.dart';
import 'token_editing.dart';
import 'token_value.dart';
import 'trigger_menu.dart';

/// Whether the assistant is responding (web `status`).
enum InputMessageStatus { idle, streaming }

/// What the send button does now.
enum InputMessageMode {
  /// Sends the draft (not streaming).
  send,

  /// Queues the draft (streaming, a draft, queue wired).
  queue,

  /// Stops the response (streaming, nothing to queue, `onStop` given).
  stop,
}

/// Why a message was sent.
enum InputMessageSendReason implements ChangeReason {
  /// Enter in the composer.
  submitKey('submit-key'),

  /// A press on the send button.
  sendPress('send-press'),

  /// The head of the queue, dispatched when the response ended.
  queueDispatch('queue-dispatch'),

  /// Sent into the running reply (`steer`): Cmd/Ctrl+Enter on the draft, or a
  /// queued row's Send now.
  steer('steer'),

  /// A controller call from code or an agent.
  imperative('imperative');

  const InputMessageSendReason(this.vocabulary);
  @override
  final String vocabulary;
  @override
  bool get isDismissal => false;
}

/// Why the response was stopped.
enum InputMessageStopReason implements ChangeReason {
  /// A press on the Stop button.
  stopPress('stop-press'),

  /// A controller call from code or an agent.
  imperative('imperative');

  const InputMessageStopReason(this.vocabulary);
  @override
  final String vocabulary;
  @override
  bool get isDismissal => false;
}

/// Why the queue changed.
enum InputMessageQueueReason implements ChangeReason {
  /// A draft submitted while streaming joined the queue.
  enqueue('enqueue'),

  /// A row was pulled back into the composer (Enter, F2, double click).
  edit('edit'),

  /// A row's remove button, or Delete / Backspace on a row.
  removePress('remove-press'),

  /// Alt+ArrowUp / Alt+ArrowDown moved a row.
  moveKey('move-key'),

  /// A row was dragged to a new place.
  drag('drag'),

  /// The head was sent when the response ended.
  dispatch('dispatch'),

  /// A row was sent into the running reply (Send now); it leaves the queue.
  steer('steer'),

  /// A controller call from code or an agent.
  imperative('imperative');

  const InputMessageQueueReason(this.vocabulary);
  @override
  final String vocabulary;
  @override
  bool get isDismissal => false;
}

/// The English count label of a message with only files: "2 attachments".
String englishAttachmentCount(int count) => '$count attachment${count == 1 ? '' : 's'}';

/// A message held while the assistant responds (web `QueuedMessage`).
final class QueuedMessage {
  const QueuedMessage({required this.id, required this.text, this.files = const [], this.parts = TokenValue.empty});

  /// A stable key minted on enqueue.
  final String id;

  /// The trimmed text; with mentions, the plain-text projection (each token
  /// as its trigger character and label, [TokenValue.toLabel]).
  final String text;

  /// The files attached when it was queued, so editing restores both.
  final List<GlazeFile> files;

  /// The structured content (text and tokens in order), so dispatch, steer
  /// and editing keep the tokens. A message an app builds from text alone
  /// may leave it empty: [text] is then all there is.
  final TokenValue parts;

  /// The row's label: the text, or "N attachment(s)".
  String get label => labelWith(englishAttachmentCount);

  /// The row's label: the text, or [attachmentCount] of the files (the app's
  /// language).
  String labelWith(String Function(int count) attachmentCount) =>
      text.isNotEmpty ? text : attachmentCount(files.length);

  @override
  String toString() => 'QueuedMessage($id, $label)';
}

/// What a send carries.
final class InputMessageSend {
  const InputMessageSend({required this.text, this.files = const [], this.queuedId, this.parts = TokenValue.empty});

  /// The trimmed text: the plain-text projection, each token as its trigger
  /// character and label ("ask @Node A about it").
  final String text;
  final List<GlazeFile> files;

  /// The draft's value, in order: text pieces and tokens (`Token.trigger`,
  /// `type`, `value`, `label`), the very value the composer held. White
  /// space is trimmed at both ends of the whole message. Empty when nothing
  /// was typed (files only). `toText(parts, codec)` is the codec text.
  final TokenValue parts;

  /// The queued item this send dispatched (`queue-dispatch`), so the app can
  /// morph the queued row into the sent message.
  final String? queuedId;
}

/// What an input message is configured with; the widget owns it as a rill
/// `WidgetInput`.
final class InputMessageInputs {
  const InputMessageInputs({
    this.value,
    this.defaultValue,
    this.onValueChange,
    this.text,
    this.defaultText,
    this.onTextChange,
    this.codec = defaultTokenCodec,
    this.copy = TokenCopy.codec,
    this.tokenDeletion = TokenDeletion.whole,
    this.announcements = const GlazeMentionAnnouncements(),
    this.showEmpty = true,
    this.clipboard,
    this.files,
    this.defaultFiles,
    this.onFilesChange,
    this.rules = InputMessageController.defaultRules,
    this.onFilesRejected,
    this.attachments = false,
    this.status,
    this.queue,
    this.defaultQueue,
    this.onQueueChange,
    this.queueEnabled = false,
    this.steer = false,
    this.readClipboardFiles,
    this.onSend,
    this.onStop,
    this.history,
    this.suggestions,
    this.placeholderSuggestion,
    this.triggers = const [],
    this.dispatchedLabel = englishDispatched,
    this.disabled,
  }) : assert(
         value == null && defaultValue == null || text == null && defaultText == null && onTextChange == null,
         'The draft is either a TokenValue (value / defaultValue / onValueChange) or plain text '
         '(text / defaultText / onTextChange), not both.',
       );

  /// The draft as a value, controlled (read, never written); null: the
  /// composer owns it, starting at [defaultValue]. Asked through
  /// [onValueChange].
  final Readable<TokenValue>? value;
  final TokenValue? defaultValue;
  final GlazeChangeCallback<TokenValue, InputChangeReason>? onValueChange;

  /// The draft as plain-string state instead of a [value]: controlled
  /// (read, never written), or owned starting at [defaultText]; asked
  /// through [onTextChange]. It holds codec text when [triggers] are given.
  /// Used when any of the three is given; [value] is the default channel.
  final Readable<String>? text;
  final String? defaultText;
  final GlazeChangeCallback<String, InputChangeReason>? onTextChange;

  /// How tokens are written as text (the clipboard, [text], history).
  final TokenCodec codec;

  /// What a copy of tokens puts on the clipboard.
  final TokenCopy copy;

  /// What Backspace does at a token.
  final TokenDeletion tokenDeletion;

  /// What the mentions say to a screen reader.
  final GlazeMentionAnnouncements announcements;

  /// Whether the menu stays open with no matches, to say so.
  final bool showEmpty;

  /// The app's rich clipboard, or null: text only.
  final GlazeRichClipboard? clipboard;

  /// The attachments, controlled (read, never written), or owned starting at
  /// [defaultFiles].
  final Readable<List<GlazeFile>>? files;
  final List<GlazeFile>? defaultFiles;
  final GlazeChangeCallback<List<GlazeFile>, FileInputChangeReason>? onFilesChange;
  final GlazeFileRules rules;
  final void Function(List<GlazeFileRejection> rejected)? onFilesRejected;

  /// Whether files can be attached at all.
  final bool attachments;
  final Readable<InputMessageStatus>? status;

  /// The queue, controlled (read, never written), or owned starting at
  /// [defaultQueue].
  final Readable<List<QueuedMessage>>? queue;
  final List<QueuedMessage>? defaultQueue;
  final GlazeChangeCallback<List<QueuedMessage>, InputMessageQueueReason>? onQueueChange;

  /// Whether a submit while streaming queues (a queue signal or callback was
  /// given).
  final bool queueEnabled;

  /// The agent takes a message mid-reply (steering, as Claude Code or Codex):
  /// while streaming, Cmd/Ctrl+Enter and a queued row's Send now send into
  /// the running reply.
  final bool steer;

  /// The app's clipboard reader for pasted files (Flutter reads no clipboard
  /// files without a platform plugin).
  final Future<List<GlazeFile>> Function()? readClipboardFiles;
  final GlazeChangeCallback<InputMessageSend, InputMessageSendReason>? onSend;
  final void Function(CommitDetails<InputMessageStopReason> details)? onStop;
  final Readable<List<String>>? history;
  final Readable<List<String>>? suggestions;
  final Readable<String?>? placeholderSuggestion;

  /// The triggers that open a menu of candidates (`@`); empty: no mentions.
  final List<GlazeTrigger> triggers;

  /// What a polite live region says when a queued message was dispatched;
  /// gets the number still queued.
  final String Function(int remaining) dispatchedLabel;
  final Readable<bool>? disabled;

  @override
  bool operator ==(Object other) =>
      other is InputMessageInputs &&
      identical(other.value, value) &&
      other.defaultValue == defaultValue &&
      other.onValueChange == onValueChange &&
      identical(other.text, text) &&
      other.defaultText == defaultText &&
      other.onTextChange == onTextChange &&
      other.codec == codec &&
      other.copy == copy &&
      other.tokenDeletion == tokenDeletion &&
      other.announcements == announcements &&
      other.showEmpty == showEmpty &&
      other.clipboard == clipboard &&
      identical(other.files, files) &&
      other.defaultFiles == defaultFiles &&
      other.onFilesChange == onFilesChange &&
      other.rules == rules &&
      other.onFilesRejected == onFilesRejected &&
      other.attachments == attachments &&
      identical(other.status, status) &&
      identical(other.queue, queue) &&
      other.defaultQueue == defaultQueue &&
      other.onQueueChange == onQueueChange &&
      other.queueEnabled == queueEnabled &&
      other.steer == steer &&
      other.readClipboardFiles == readClipboardFiles &&
      other.onSend == onSend &&
      other.onStop == onStop &&
      identical(other.history, history) &&
      identical(other.suggestions, suggestions) &&
      identical(other.placeholderSuggestion, placeholderSuggestion) &&
      _sameTriggers(other.triggers, triggers) &&
      other.dispatchedLabel == dispatchedLabel &&
      identical(other.disabled, disabled);

  @override
  int get hashCode => Object.hashAll([
    value,
    defaultValue,
    onValueChange,
    text,
    defaultText,
    onTextChange,
    codec,
    copy,
    tokenDeletion,
    announcements,
    showEmpty,
    clipboard,
    files,
    defaultFiles,
    onFilesChange,
    rules,
    onFilesRejected,
    attachments,
    status,
    queue,
    defaultQueue,
    onQueueChange,
    queueEnabled,
    steer,
    readClipboardFiles,
    onSend,
    onStop,
    history,
    suggestions,
    placeholderSuggestion,
    Object.hashAll(triggers),
    dispatchedLabel,
    disabled,
  ]);
}

/// "Message sent. 2 still queued." (nothing after it when none are left).
String englishDispatched(int remaining) => 'Message sent.${remaining == 0 ? '' : ' $remaining still queued.'}';

bool _sameTriggers(List<GlazeTrigger> a, List<GlazeTrigger> b) {
  if (identical(a, b)) return true;
  if (a.length != b.length) return false;
  for (var i = 0; i < a.length; i++) {
    if (!identical(a[i], b[i])) return false;
  }
  return true;
}

bool _sameQueue(List<QueuedMessage> a, List<QueuedMessage> b) {
  if (identical(a, b)) return true;
  if (a.length != b.length) return false;
  for (var i = 0; i < a.length; i++) {
    if (!identical(a[i], b[i])) return false;
  }
  return true;
}

/// The composer's behavior. Every write is asked first: text through an
/// [InputController] (`onValueChange`), files through a
/// [FileInputController] (`onFilesChange`), the queue through its own funnel
/// (`onQueueChange`), and a send through `onSend`, which a cancel stops
/// before the composer clears.
final class InputMessageController {
  InputMessageController({required this._inputs}) {
    text;
    mode;
    _known = draft.peek();
    _history.reset(_known);
  }

  /// FF's default accept: PNG, JPEG and PDF, several at a time.
  static const defaultRules = GlazeFileRules(accept: ['image/png', 'image/jpeg', 'application/pdf'], multiple: true);

  final Readable<InputMessageInputs> _inputs;

  late final Computed<InputInputs> _textInputs = computed(() {
    final i = _inputs.value;
    return InputInputs(
      value: _textMode(i) ? i.text : null,
      onValueChange: _textMode(i) ? i.onTextChange : null,
      disabled: i.disabled,
    );
  }, name: 'inputMessage.textInputs');
  late final Computed<FileInputInputs> _fileInputs = computed(() {
    final i = _inputs.value;
    return FileInputInputs(
      value: i.files,
      onValueChange: i.onFilesChange,
      rules: i.rules,
      onRejected: i.onFilesRejected,
      disabled: i.disabled,
    );
  }, name: 'inputMessage.fileInputs');

  /// The draft's text channel, used in text mode (`text` / `defaultText` /
  /// `onTextChange`). The draft itself is [draft]; this is its text state.
  late final InputController input = InputController(inputs: _textInputs, initial: _inputs.peek().defaultText ?? '');

  /// The attachments.
  late final FileInputController attachments = FileInputController(
    inputs: _fileInputs,
    initial: _inputs.peek().defaultFiles ?? const [],
  );

  late final Signal<List<QueuedMessage>> _ownQueue = signal(
    _inputs.peek().defaultQueue ?? const <QueuedMessage>[],
    name: 'inputMessage.queue',
  );
  late final ChangeFunnel<List<QueuedMessage>, InputMessageQueueReason> _queueFunnel = ChangeFunnel(
    _ownQueue,
    equals: _sameQueue,
  );
  // A send is asked through a funnel too, so its details are the shared
  // contract's; the sink only holds the last message asked for.
  final Signal<InputMessageSend> _sent = signal(const InputMessageSend(text: ''), name: 'inputMessage.sent');
  late final ChangeFunnel<InputMessageSend, InputMessageSendReason> _sendFunnel = ChangeFunnel(
    _sent,
    equals: identical,
  );

  // The draft's value in value mode: the composer's own state (from
  // `defaultValue`), or the app's `value` asked through the funnel.
  late final Signal<TokenValue> _ownValue = signal(
    _inputs.peek().defaultValue ?? TokenValue.empty,
    name: 'inputMessage.ownValue',
  );
  late final ChangeFunnel<TokenValue, InputChangeReason> _valueFunnel = ChangeFunnel(_ownValue);
  // With a `text` signal, the value that text was written from (tokens keep
  // their ids and data); a text the app wrote itself is parsed.
  final Signal<({String text, TokenValue value})> _held = signal((
    text: '',
    value: TokenValue.empty,
  ), name: 'inputMessage.held');
  late final TokenHistory _history = TokenHistory(TokenValue.empty);
  TokenValue _known = TokenValue.empty;
  bool _editing = false;
  final Signal<int?> _historyIndex = signal(null, name: 'inputMessage.historyIndex');
  TokenValue _draftBeforeHistory = TokenValue.empty;
  final Signal<int?> _activeSuggestion = signal(null, name: 'inputMessage.activeSuggestion');
  final Signal<String> _announcement = signal('', name: 'inputMessage.announcement');
  final Signal<bool> _dragging = signal(false, name: 'inputMessage.dragging');
  InputMessageStatus? _lastStatus;
  int _ids = 0;

  /// What an agent may do with a composer (behavior-layer.md §9).
  static final agentActions = <AgentAction<InputMessageController>>[
    AgentAction(
      id: 'setText',
      label: 'Set text',
      arguments: const [AgentArgument('text', description: 'The whole new draft.')],
      enabled: (c) => !c.disabled.peek(),
      invoke: (c, call) => c.requestText(call.arg<String>('text'), source: call.source),
    ),
    AgentAction(
      id: 'send',
      label: 'Send',
      enabled: (c) => c.mode.peek() != InputMessageMode.stop && c.canSend.peek(),
      invoke: (c, call) => c.submit(reason: InputMessageSendReason.imperative, source: call.source),
    ),
    AgentAction(
      id: 'steer',
      label: 'Send now',
      arguments: const [
        AgentArgument(
          'id',
          description: 'A queued message to send into the running reply; without it the draft is sent.',
          required: false,
        ),
      ],
      enabled: (c) => c.canSteer.peek() && (c.canSend.peek() || c.queue.peek().isNotEmpty),
      invoke: (c, call) {
        final id = call.args['id'];
        if (id == null) return c.steerDraft(source: call.source);
        if (id is! String) throw AgentCallError('argument "id" must be a String, got ${id.runtimeType}');
        if (!c.queue.peek().any((q) => q.id == id)) throw AgentCallError('no queued message "$id"');
        return c.steerQueued(id, source: call.source);
      },
    ),
    AgentAction(
      id: 'stop',
      label: 'Stop',
      enabled: (c) => c.mode.peek() == InputMessageMode.stop,
      invoke: (c, call) => c.stop(reason: InputMessageStopReason.imperative, source: call.source),
    ),
    AgentAction(
      id: 'insertToken',
      label: 'Insert mention',
      arguments: const [
        AgentArgument('trigger', description: 'The trigger character, like @.'),
        AgentArgument('value', description: 'The candidate\'s value (an id) from the trigger\'s items.'),
        AgentArgument(
          'label',
          description: 'The label to show; defaults to the static candidate\'s label, else the value.',
          required: false,
        ),
      ],
      enabled: (c) => !c.disabled.peek() && c.triggers.peek().isNotEmpty,
      invoke: (c, call) {
        final char = call.arg<String>('trigger');
        final value = call.arg<String>('value');
        final trigger = c.triggers.peek().where((t) => t.char == char).firstOrNull;
        if (trigger == null) throw AgentCallError('no trigger "$char"');
        final known = trigger.items?.where((i) => i.value == value).firstOrNull;
        final label = call.args['label'];
        if (label != null && label is! String) throw AgentCallError('argument "label" must be a String');
        if (known == null && trigger.items != null && label == null) {
          throw AgentCallError('no candidate "$value" for "$char"');
        }
        final item = known ?? TriggerCandidate(value: value, label: (label as String?) ?? value);
        return c.insertToken(trigger, item, source: call.source);
      },
    ),
    AgentAction(
      id: 'fillSuggestion',
      label: 'Fill suggestion',
      arguments: const [AgentArgument('index', description: 'The suggested prompt, from 0.')],
      enabled: (c) => c.suggestionsOpen.peek(),
      invoke: (c, call) {
        final i = call.arg<int>('index');
        final list = c.suggestions.peek();
        if (i < 0 || i >= list.length) throw AgentCallError('no suggestion $i (there are ${list.length})');
        return c.acceptSuggestion(i, source: call.source);
      },
    ),
  ];

  /// The draft as a value (reactive): text and tokens, the model every edit,
  /// the clipboard, undo and the send are defined on. With `value` it is that
  /// signal's; otherwise it follows the text, which the composer wrote from
  /// its value (kept, ids and data included) or the app wrote (parsed).
  late final Computed<TokenValue> draft = computed(() {
    final i = _inputs.value;
    if (!_textMode(i)) return (i.value ?? _ownValue).value;
    final text = input.text.value;
    final held = _held.value;
    return held.text == text ? held.value : _parse(i, text);
  }, name: 'inputMessage.draft');

  /// The draft as text (reactive): the `text` signal's, which holds codec
  /// text with triggers (or a `value`) and plain text without.
  late final Computed<String> text = computed(() {
    final i = _inputs.value;
    return _textMode(i) ? input.text.value : _project(i, draft.value);
  }, name: 'inputMessage.text');

  /// The attached files (reactive).
  Computed<List<GlazeFile>> get files => attachments.files;

  /// The triggers that open the mentions menu (reactive); empty: no mentions.
  late final Computed<List<GlazeTrigger>> triggers = computed(
    () => _inputs.value.triggers,
    name: 'inputMessage.triggers',
  );

  /// The mentions menu's state: the match at the caret, the candidates, the
  /// highlight. The widget feeds it the text and the caret.
  late final TriggerMenuController mentions = TriggerMenuController(
    triggers: triggers,
    showEmpty: computed(() => _inputs.value.showEmpty, name: 'inputMessage.showEmpty'),
  );

  /// The queue (reactive): the caller's signal, else the controller's own.
  late final Computed<List<QueuedMessage>> queue = computed(
    () => (_inputs.value.queue ?? _ownQueue).value,
    name: 'inputMessage.queueState',
    equals: _sameQueue,
  );

  /// Disabled (reactive).
  late final Computed<bool> disabled = computed(() => _inputs.value.disabled?.value ?? false, name: 'inputMessage.off');

  /// Streaming (reactive).
  late final Computed<bool> streaming = computed(
    () => _inputs.value.status?.value == InputMessageStatus.streaming,
    name: 'inputMessage.streaming',
  );

  /// Whether a submit while streaming queues.
  late final Computed<bool> supportsQueue = computed(() {
    final i = _inputs.value;
    return i.status != null && i.queueEnabled;
  }, name: 'inputMessage.supportsQueue');

  /// A message can be sent into the running reply: `steer` is on and the
  /// assistant is streaming (and the composer is not disabled).
  late final Computed<bool> canSteer = computed(
    () => _inputs.value.steer && streaming.value && !disabled.value,
    name: 'inputMessage.canSteer',
  );

  /// Pasted files can be asked of the app: attachments are on, the app gave a
  /// reader, and the composer is not disabled.
  late final Computed<bool> canPasteFiles = computed(() {
    final i = _inputs.value;
    return i.attachments && i.readClipboardFiles != null && !disabled.value;
  }, name: 'inputMessage.canPasteFiles');

  /// There is something to send: trimmed text or a file, and not disabled.
  late final Computed<bool> canSend = computed(
    () => !disabled.value && (!draft.value.isBlank || files.value.isNotEmpty),
    name: 'inputMessage.canSend',
  );

  /// The send button's mode (reactive): Stop (streaming, empty draft) →
  /// Queue (streaming, a draft) → Send (idle).
  late final Computed<InputMessageMode> mode = computed(() {
    if (!streaming.value) return InputMessageMode.send;
    if (canSend.value && supportsQueue.value) return InputMessageMode.queue;
    return _inputs.value.onStop != null ? InputMessageMode.stop : InputMessageMode.send;
  }, name: 'inputMessage.mode');

  /// Whether the send button can be pressed now.
  late final Computed<bool> buttonEnabled = computed(
    () => mode.value == InputMessageMode.stop ? !disabled.value : canSend.value,
    name: 'inputMessage.buttonEnabled',
  );

  /// The suggested prompts.
  late final Computed<List<String>> suggestions = computed(
    () => _inputs.value.suggestions?.value ?? const <String>[],
    name: 'inputMessage.suggestions',
  );

  /// The suggestion list shows: prompts given and the draft empty.
  late final Computed<bool> suggestionsOpen = computed(
    () => suggestions.value.isNotEmpty && draft.value.isEmpty,
    name: 'inputMessage.suggestionsOpen',
  );

  /// The ghost placeholder shows: a suggestion, an empty draft, no file drag.
  late final Computed<String?> ghost = computed(() {
    final s = _inputs.value.placeholderSuggestion?.value;
    if (s == null || s.isEmpty || draft.value.isNotEmpty) return null;
    if (_dragging.value && _inputs.value.attachments) return null;
    return s;
  }, name: 'inputMessage.ghost');

  /// The highlighted suggestion (reactive), or null.
  Readable<int?> get activeSuggestion => _activeSuggestion;

  /// What a polite live region says (an auto-dispatch).
  Readable<String> get announcement => _announcement;

  /// Files are dragged over the composer (the app's drop plugin sets it).
  Readable<bool> get dragging => _dragging;

  /// Where history recall is, or null while editing the draft.
  Readable<int?> get historyIndex => _historyIndex;

  void setDragging(bool value) => _dragging.value = value && _inputs.peek().attachments && !disabled.peek();

  /// The user edited the text: leave history and drop the highlight.
  void edited() {
    batch(() {
      _historyIndex.value = null;
      _activeSuggestion.value = null;
    });
  }

  // --- the value ----------------------------------------------------------

  // Plain-string state (`text`, `defaultText` or `onTextChange` given), else
  // the TokenValue state.
  bool _textMode(InputMessageInputs i) => i.text != null || i.defaultText != null || i.onTextChange != null;

  bool _codecOn(InputMessageInputs i) =>
      i.triggers.isNotEmpty || !_textMode(i) && (i.value != null || i.defaultValue != null);

  // The text a value is written as: the codec's with triggers (or a `value`),
  // else the plain text.
  String _project(InputMessageInputs i, TokenValue v) => _codecOn(i) ? toText(v, i.codec) : v.offsetText;

  TokenValue _parse(InputMessageInputs i, String text) =>
      _codecOn(i) ? _hydrate(i, fromText(text, i.codec)) : TokenValue.text(text);

  // A token that came from text has no data: the trigger of its type gives
  // it the trigger character and, for a static candidate, the glyph.
  TokenValue _hydrate(InputMessageInputs i, TokenValue v) {
    if (i.triggers.isEmpty || v.tokens.every((t) => t.data != null)) return v;
    return TokenValue.of([
      for (final s in v.segments)
        if (s is Token && s.data == null) _withData(i, s) else s,
    ]);
  }

  Token _withData(InputMessageInputs i, Token token) {
    final trigger = i.triggers.where((t) => t.type == token.type).firstOrNull;
    if (trigger == null) return token;
    final known = trigger.items?.where((c) => c.value == token.value).firstOrNull;
    return token.copyWith(data: {'trigger': trigger.char, if (known?.glyph != null) 'glyph': known!.glyph});
  }

  /// [text] as a value: codec text (with triggers or a `value`) back into
  /// text and tokens, else plain text. Tokens get the trigger and glyph of
  /// their trigger's type.
  TokenValue parse(String text) => _parse(_inputs.peek(), text);

  /// The codec text of [range] of the draft, whatever `copy` says: what a
  /// rich clipboard carries beside the plain text.
  String codecText(OffsetRange range) => copyTextOf(draft.peek(), range, codec: _inputs.peek().codec);

  /// What a copy or a cut of [range] of the draft puts on the clipboard: the
  /// codec text, or the labels with `copy: label`.
  String copyText(OffsetRange range) {
    final i = _inputs.peek();
    return copyTextOf(draft.peek(), range, codec: i.codec, asLabels: i.copy == TokenCopy.label);
  }

  /// Asks to set the whole draft, one funnel call: the value's (`value` /
  /// `defaultValue`, asked through `onValueChange`), or in text mode the
  /// text's, written from [next] (`onTextChange`). A cancel keeps the draft; an override's text or value
  /// stands. This is the one write every edit comes down to.
  ChangeOutcome requestValue(
    TokenValue next, {
    InputChangeReason reason = InputChangeReason.imperative,
    ChangeSource source = ChangeSource.programmatic,
  }) {
    if (disabled.peek()) return ChangeOutcome.canceled;
    final i = _inputs.peek();
    if (!_textMode(i)) {
      _valueFunnel
        ..controlled = i.value
        ..onChange = i.onValueChange;
      return _valueFunnel.request(next, reason: reason, source: source);
    }
    var outcome = ChangeOutcome.canceled;
    final projected = _project(i, next);
    batch(() {
      outcome = input.requestText(projected, reason: reason, source: source);
      // The value stays with the text it was written as: only a text the app
      // wrote, or an override, is parsed. Keyed by the asked text, so a
      // read-only `text` the app has not followed shows its own text, and one
      // it follows with exactly this keeps the tokens.
      if (outcome == ChangeOutcome.committed || outcome == ChangeOutcome.unchanged) {
        _held.value = (text: projected, value: next);
      }
    });
    return outcome;
  }

  /// Asks to set the draft to [text] (parsed as [parse] does).
  ChangeOutcome requestText(
    String text, {
    InputChangeReason reason = InputChangeReason.imperative,
    ChangeSource source = ChangeSource.programmatic,
  }) => requestValue(parse(text), reason: reason, source: source);

  /// The user's edit: the draft becomes [next], with the caret or selection
  /// [selection] after it. It is asked as `input-change`, leaves history
  /// recall and the suggestion highlight, and, with [record], is a step of
  /// the undo history: [group] (`insert`, `delete`) joins steps that
  /// continue where the last one ended ([at] is where this one began, [typed]
  /// the text it inserted); no group is a step of its own. An input method's
  /// composition is not recorded until it ends (call [sealHistory] around
  /// the commit, then record it).
  ChangeOutcome editValue(
    TokenValue next, {
    OffsetRange? selection,
    String? group,
    int? at,
    String typed = '',
    bool record = true,
    ChangeSource source = ChangeSource.keyboard,
  }) {
    final before = draft.peek();
    final outcome = _asEditing(() => requestValue(next, reason: InputChangeReason.inputChange, source: source));
    if (outcome == ChangeOutcome.canceled || outcome == ChangeOutcome.superseded) return outcome;
    batch(() {
      _historyIndex.value = null;
      _activeSuggestion.value = null;
    });
    _sayRemoved(before);
    // A read-only draft the app has not followed is not a step.
    if (record && outcome != ChangeOutcome.unchanged && draft.peek() != before) {
      _history.record(draft.peek(), selection: selection, group: group, at: at, typed: typed);
    }
    return outcome;
  }

  T _asEditing<T>(T Function() body) {
    final was = _editing;
    _editing = true;
    try {
      return body();
    } finally {
      _editing = was;
      _known = draft.peek();
    }
  }

  /// Ends the open undo group: the next edit is a step of its own (after a
  /// caret jump, around an input method's commit).
  void sealHistory() => _history.seal();

  /// Records the draft as it is, as a step of its own (an input method's
  /// composition that ended).
  void recordDraft({OffsetRange? selection}) {
    _history.seal();
    _history.record(draft.peek(), selection: selection);
    _history.seal();
  }

  /// The draft changed (the widget calls it from a watch). A value from
  /// outside, like the app's write or a clear after sending, is a step of
  /// its own in the undo history; what the composer wrote itself is not.
  void noticeDraft(TokenValue value) {
    if (_editing || value == _known) return;
    _known = value;
    _history.record(value);
  }

  /// Whether there is a step to go back to or forward to.
  bool get canUndo => _history.canUndo;
  bool get canRedo => _history.canRedo;

  /// Steps back (Cmd/Ctrl+Z): the draft becomes the previous step's, tokens
  /// and all, and the selection it had. Null with nothing to undo.
  ({ChangeOutcome outcome, OffsetRange? selection})? undo({ChangeSource source = ChangeSource.keyboard}) =>
      _step(_history.undo(), source);

  /// Steps forward again (Shift+Cmd+Z, Ctrl+Y).
  ({ChangeOutcome outcome, OffsetRange? selection})? redo({ChangeSource source = ChangeSource.keyboard}) =>
      _step(_history.redo(), source);

  ({ChangeOutcome outcome, OffsetRange? selection})? _step(TokenSnapshot? entry, ChangeSource source) {
    if (entry == null) return null;
    final before = draft.peek();
    final outcome = _asEditing(() => requestValue(entry.value, reason: InputChangeReason.inputChange, source: source));
    batch(() {
      _historyIndex.value = null;
      _activeSuggestion.value = null;
    });
    if (outcome == ChangeOutcome.committed) _sayRemoved(before);
    return (outcome: outcome, selection: entry.selection);
  }

  // --- mentions ---------------------------------------------------------

  /// What Backspace does at a token (`tokenDeletion`).
  TokenDeletion get tokenDeletion => _inputs.peek().tokenDeletion;

  /// What the mentions say, and how a token is described.
  GlazeMentionAnnouncements get announcements => _inputs.peek().announcements;

  /// The app's rich clipboard, or null.
  GlazeRichClipboard? get clipboard => _inputs.peek().clipboard;

  OffsetRange? _selection;

  /// Where the caret or selection is in the draft, or null while the field
  /// has no focus. The widget reports it; [insert] without a place inserts
  /// there.
  OffsetRange? get selection => _selection;
  void reportSelection(OffsetRange? selection) => _selection = selection;

  // What was said this turn, joined: several changes at once are one message.
  final List<String> _said = [];

  /// Says [message] through the polite live region ([announcement]), joined
  /// with what else is said in the same turn (UI SDK `say`).
  void say(String message) {
    if (message.isEmpty) return;
    _said.add(message);
    final joined = _said.join('. ');
    // The same message again is changed a little, so it is said again.
    _announcement.value = joined == _announcement.peek() ? '$joined\u00a0' : joined;
    scheduleMicrotask(_said.clear);
  }

  void _sayRemoved(TokenValue before) {
    final a = announcements;
    for (final token in removedTokens(before, draft.peek())) {
      say(a.removed(token, a.describe(token)));
    }
  }

  /// The mentions menu's status for a screen reader (reactive): loading,
  /// nothing matching, or the count and the keys; empty while closed (UI
  /// SDK's `statusMessage`). The widget says it once typing pauses.
  late final Computed<String> mentionStatus = computed(() {
    final a = _inputs.value.announcements;
    if (mentions.match.value == null) return '';
    if (mentions.loading.value) return a.loading;
    if (!mentions.open.value) return '';
    final count = mentions.items.value.length;
    return count == 0 ? a.noMatches : a.suggestions(count);
  }, name: 'inputMessage.mentionStatus');

  /// Inserts a token for [item] of [trigger]: it replaces [start]..[end] of
  /// the draft (a match's trigger and query) and a space follows it. Without
  /// a range the token is appended (a space before it unless the draft is
  /// empty or ends in white space). It is an edit of its own in the undo
  /// history. With [resolve] (else the trigger's own `resolve`) the token is
  /// inserted pending and settles with what the future gives; see [insert].
  ChangeOutcome insertToken(
    GlazeTrigger trigger,
    TriggerCandidate item, {
    int? start,
    int? end,
    ChangeSource source = ChangeSource.keyboard,
    Future<TokenPatch?>? resolve,
  }) {
    if (disabled.peek()) return ChangeOutcome.canceled;
    final current = draft.peek();
    final length = current.length;
    final from = (start ?? length).clamp(0, length);
    final to = (end ?? from).clamp(from, length);
    final lead = start == null && length > 0 && !RegExp(r'\s$|\uFFFC$').hasMatch(current.offsetText) ? ' ' : '';
    final pending = resolve ?? trigger.resolve?.call(item);
    final token = Token(
      type: trigger.type,
      value: item.value,
      label: item.label,
      status: pending == null ? null : TokenStatus.pending,
      data: {'trigger': trigger.char, if (item.glyph != null) 'glyph': item.glyph},
    );
    final next = current.replaceRange((start: from, end: to), TokenValue.of([lead, token, ' ']));
    final outcome = editValue(next, selection: caretAt(from + lead.length + 2), source: source);
    _afterInsert(outcome, token, from + lead.length, pending);
    return outcome;
  }

  /// Inserts [content] (a `String`, a [Token] or a [TokenValue]) at [range],
  /// else at the caret (the end without one): UI SDK's `insert`. A token is
  /// followed by a space unless white space follows. An edit of its own in
  /// the undo history. With [resolve] a token is inserted pending
  /// ([TokenStatus.pending], a spinner on its chip), updated with the patch
  /// the future gives (null: just resolved), and removed if it fails, with no
  /// undo step of its own. The caret goes after the insert ([selection], for
  /// the field).
  ({ChangeOutcome outcome, OffsetRange? selection}) insert(
    Object content, {
    OffsetRange? range,
    Future<TokenPatch?>? resolve,
    ChangeSource source = ChangeSource.programmatic,
  }) {
    if (disabled.peek()) return (outcome: ChangeOutcome.canceled, selection: null);
    final current = draft.peek();
    final length = current.length;
    final at = range ?? _selection ?? caretAt(length);
    final from = at.start.clamp(0, length);
    final to = at.end.clamp(from, length);
    var inserted = switch (content) {
      String() => TokenValue.text(content),
      Token() => TokenValue.of([resolve == null ? content : content.copyWith(status: TokenStatus.pending)]),
      TokenValue() => content,
      _ => throw ArgumentError.value(content, 'content', 'a String, a Token or a TokenValue'),
    };
    final single = inserted.segments.length == 1 ? inserted.segments.single : null;
    final token = single is Token ? single : null;
    final following = to < length ? current.offsetText[to] : null;
    if (token != null && (following == null || !RegExp(r'\s').hasMatch(following))) {
      inserted = TokenValue.of([...inserted.segments, ' ']);
    }
    final next = current.replaceRange((start: from, end: to), inserted);
    final caret = caretAt(from + inserted.length);
    final outcome = editValue(next, selection: caret, source: source);
    _afterInsert(outcome, token, from, token == null ? null : resolve);
    return (outcome: outcome, selection: caret);
  }

  // What follows an insert that committed: the announcement, and a pending
  // token waiting for its future. The settle is a then-callback with a
  // staleness check (the token may be gone, the composer closed).
  void _afterInsert(ChangeOutcome outcome, Token? sent, int at, Future<TokenPatch?>? pending) {
    if (sent == null || (outcome != ChangeOutcome.committed && outcome != ChangeOutcome.overridden)) return;
    final token = draft.peek().tokenAt(at);
    if (token == null) return;
    final a = announcements;
    say(a.inserted(token, a.describe(token)));
    if (pending == null) return;
    final id = token.id!;
    unawaited(
      pending.then(
        (patch) {
          if (_disposed) return;
          final given = patch ?? const TokenPatch();
          updateToken(
            id,
            TokenPatch(
              type: given.type,
              value: given.value,
              label: given.label,
              data: given.data,
              status: given.status,
              resolve: true,
            ),
          );
        },
        onError: (Object _) {
          if (_disposed) return;
          say(announcements.failed(token.label));
          _dropToken(id);
        },
      ),
    );
  }

  bool _disposed = false;

  /// The composer is gone: a pending token's answer no longer writes.
  void dispose() {
    _disposed = true;
    mentions.dispose();
  }

  /// Changes a token's type, value, label, data or status everywhere, history
  /// included, with no undo step and no caret move (UI SDK `updateToken`): a
  /// token removed while it loads comes back settled on undo. Settling a
  /// pending token says it is ready. False when there is no such token or
  /// nothing changed.
  bool updateToken(String id, TokenPatch patch) {
    TokenValue map(TokenValue v) => v.tokens.every((t) => t.id != id)
        ? v
        : TokenValue.of([
            for (final s in v.segments)
              if (s is Token && s.id == id) patch.applyTo(s) else s,
          ]);
    final current = draft.peek();
    final before = current.tokens.where((t) => t.id == id).firstOrNull;
    _history.mapValues(map, current: map(current));
    if (before == null) return false;
    final outcome = _asEditing(
      () => requestValue(map(current), reason: InputChangeReason.imperative, source: ChangeSource.programmatic),
    );
    final changed = outcome == ChangeOutcome.committed || outcome == ChangeOutcome.overridden;
    if (changed && before.status == TokenStatus.pending && patch.status == null) {
      say(announcements.ready(patch.label ?? before.label));
    }
    return changed;
  }

  // A token that failed to resolve leaves the draft and the history, with no
  // step of its own.
  void _dropToken(String id) {
    TokenValue drop(TokenValue v) => TokenValue.of([
      for (final s in v.segments)
        if (!(s is Token && s.id == id)) s,
    ]);
    final current = draft.peek();
    if (current.tokens.every((t) => t.id != id)) return;
    _history.mapValues(drop, current: drop(current));
    _asEditing(() => requestValue(drop(current), reason: InputChangeReason.imperative));
  }

  /// Removes the token [id] (a chip's ×).
  ChangeOutcome removeToken(String id, {ChangeSource source = ChangeSource.mouse}) {
    final current = draft.peek();
    final at = current.offsetOfToken(id);
    if (at < 0) return ChangeOutcome.canceled;
    return editValue(
      current.replaceRange((start: at, end: at + 1), TokenValue.empty),
      selection: caretAt(at),
      source: source,
    );
  }

  // --- drag and drop of tokens ------------------------------------------

  /// The text a token is dragged out as (a drag to another app, UI SDK's
  /// `dragstart` writing the selection): its codec text, or its label with
  /// `copy: label`. The app puts it on its drag's `text/plain` (and
  /// [richClipboardHtml] of it on `text/html`).
  String dragData(Token token) {
    final i = _inputs.peek();
    final part = TokenValue.of([token]);
    return i.copy == TokenCopy.label ? part.toLabel() : toText(part, i.codec);
  }

  /// Text dropped on the composer by another app (UI SDK's `drop` on the
  /// editor): [codecText] is read with the codec, so tokens come back as
  /// tokens with fresh ids and the glyph of their trigger's type, and
  /// inserted at [offset] (an offset of the draft; the caret, else the end,
  /// without one; a selection there is replaced) as one undo step, the caret
  /// after it ([selection], for the field). Nothing happens with no text or
  /// a disabled composer.
  ({ChangeOutcome outcome, OffsetRange? selection}) dropText(
    String codecText, {
    int? offset,
    ChangeSource source = ChangeSource.mouse,
  }) {
    const none = (outcome: ChangeOutcome.canceled, selection: null);
    if (disabled.peek() || codecText.isEmpty) return none;
    final content = parse(codecText);
    if (content.isEmpty) return none;
    final current = draft.peek();
    final length = current.length;
    final range = offset != null ? caretAt(offset.clamp(0, length)) : (_selection ?? caretAt(length));
    final from = range.start.clamp(0, length);
    final to = range.end.clamp(from, length);
    final caret = caretAt(from + content.length);
    final outcome = editValue(current.replaceRange((start: from, end: to), content), selection: caret, source: source);
    return (outcome: outcome, selection: caret);
  }

  /// Moves the token [id] to [offset] (an offset of the draft as it is): the
  /// drop of a chip inside the field, one value operation (the token leaves
  /// and enters at the shifted offset, ids kept) and one undo step.
  ({ChangeOutcome outcome, OffsetRange? selection}) moveToken(
    String id,
    int offset, {
    ChangeSource source = ChangeSource.mouse,
  }) {
    final current = draft.peek();
    final from = current.offsetOfToken(id);
    if (disabled.peek() || from < 0) return (outcome: ChangeOutcome.canceled, selection: null);
    final plan = planMove(current, from, offset);
    if (plan == null) return (outcome: ChangeOutcome.unchanged, selection: null);
    final caret = caretAt(plan.caret);
    return (outcome: editValue(plan.value, selection: caret, source: source), selection: caret);
  }

  /// Puts [parts] in the composer, replacing the draft: the tokens come back
  /// as tokens.
  ChangeOutcome restoreParts(TokenValue parts, {ChangeSource source = ChangeSource.keyboard}) =>
      requestValue(parts, source: source);

  /// The draft as a message: the value (the outer white space trimmed) and
  /// its plain-text projection.
  InputMessageSend _draftMessage({String? queuedId}) {
    final parts = draft.peek().trimmed();
    return InputMessageSend(text: parts.toLabel(), parts: parts, files: files.peek(), queuedId: queuedId);
  }

  // --- sending ----------------------------------------------------------

  /// Enter or the send button. While streaming with the queue wired, the
  /// draft joins the queue; otherwise `onSend` is asked and, unless it
  /// cancels, the composer clears. Returns the outcome (canceled when there
  /// is nothing to send).
  ChangeOutcome submit({
    InputMessageSendReason reason = InputMessageSendReason.submitKey,
    ChangeSource source = ChangeSource.keyboard,
  }) {
    if (!canSend.peek()) return ChangeOutcome.canceled;
    _historyIndex.value = null;
    final message = _draftMessage();
    if (streaming.peek() && supportsQueue.peek()) {
      final item = QueuedMessage(
        id: 'q${++_ids}-${DateTime.now().microsecondsSinceEpoch}',
        text: message.text,
        files: message.files,
        parts: message.parts,
      );
      final outcome = _requestQueue([...queue.peek(), item], InputMessageQueueReason.enqueue, source);
      if (outcome == ChangeOutcome.committed || outcome == ChangeOutcome.overridden) _clear(source);
      return outcome;
    }
    final outcome = _send(message, reason, source);
    if (outcome == ChangeOutcome.committed || outcome == ChangeOutcome.overridden) _clear(source);
    return outcome;
  }

  /// Cmd/Ctrl+Enter with [InputMessageInputs.steer] on while streaming: the
  /// draft is sent now, into the running reply (`steer`), not queued. A commit
  /// clears the composer like a send; a cancel keeps the draft. Canceled when
  /// steering is off or nothing is streaming (use [submit]).
  ChangeOutcome steerDraft({ChangeSource source = ChangeSource.keyboard}) {
    if (!canSteer.peek() || !canSend.peek()) return ChangeOutcome.canceled;
    _historyIndex.value = null;
    final outcome = _send(_draftMessage(), InputMessageSendReason.steer, source);
    if (outcome == ChangeOutcome.committed || outcome == ChangeOutcome.overridden) _clear(source);
    return outcome;
  }

  /// A queued row's Send now: sends [id] into the running reply (`steer`,
  /// `queuedId` set) and, when the send stands, removes it from the queue
  /// (`InputMessageQueueReason.steer`). A cancel changes nothing.
  ChangeOutcome steerQueued(String id, {ChangeSource source = ChangeSource.mouse}) {
    if (!canSteer.peek()) return ChangeOutcome.canceled;
    final item = queue.peek().where((q) => q.id == id).firstOrNull;
    if (item == null) return ChangeOutcome.canceled;
    final outcome = _send(_queuedMessage(item), InputMessageSendReason.steer, source);
    if (outcome == ChangeOutcome.committed || outcome == ChangeOutcome.overridden) {
      _requestQueue(
        [
          for (final q in queue.peek())
            if (q.id != id) q,
        ],
        InputMessageQueueReason.steer,
        source,
      );
    }
    return outcome;
  }

  /// Files the app read from the clipboard ([InputMessageInputs.readClipboardFiles])
  /// join the attachments through the rules (accept, dedup, `maxFiles`) with
  /// the `paste` reason. The widget awaits the app's reader and checks it is
  /// still mounted before it calls this.
  GlazeFileAdd pasteFiles(List<GlazeFile> incoming, {ChangeSource source = ChangeSource.keyboard}) {
    if (!_inputs.peek().attachments) return GlazeFileAdd(files: files.peek(), accepted: const [], rejected: const []);
    return attachments.requestAdd(incoming, reason: FileInputChangeReason.paste, source: source);
  }

  /// The send button: Stop in stop mode, else [submit].
  ChangeOutcome press({ChangeSource source = ChangeSource.mouse}) {
    if (mode.peek() == InputMessageMode.stop) {
      stop(source: source);
      return ChangeOutcome.committed;
    }
    return submit(reason: InputMessageSendReason.sendPress, source: source);
  }

  /// Stops the response (`onStop`). The app sets the status back to idle,
  /// which dispatches the next queued message.
  void stop({
    InputMessageStopReason reason = InputMessageStopReason.stopPress,
    ChangeSource source = ChangeSource.mouse,
  }) {
    if (disabled.peek()) return;
    _inputs.peek().onStop?.call(CommitDetails(reason, source));
  }

  ChangeOutcome _send(InputMessageSend message, InputMessageSendReason reason, ChangeSource source) {
    _sendFunnel.onChange = _inputs.peek().onSend;
    return _sendFunnel.request(message, reason: reason, source: source);
  }

  InputMessageSend _queuedMessage(QueuedMessage item) => InputMessageSend(
    text: item.text,
    files: item.files,
    queuedId: item.id,
    parts: item.parts.isNotEmpty ? item.parts : TokenValue.text(item.text),
  );

  void _clear(ChangeSource source) {
    requestValue(TokenValue.empty, source: source);
    if (_inputs.peek().attachments && files.peek().isNotEmpty) attachments.requestFiles(const [], source: source);
  }

  /// The status changed (the widget calls it from a watch). On the
  /// streaming to idle edge the head of the queue is dispatched.
  void statusChanged(InputMessageStatus? next) {
    final previous = _lastStatus;
    _lastStatus = next;
    if (previous != InputMessageStatus.streaming || next != InputMessageStatus.idle) return;
    if (!supportsQueue.peek()) return;
    final pending = queue.peek();
    if (pending.isEmpty) return;
    final head = pending.first;
    final rest = pending.sublist(1);
    final outcome = _requestQueue(rest, InputMessageQueueReason.dispatch, ChangeSource.programmatic);
    if (outcome == ChangeOutcome.canceled || outcome == ChangeOutcome.superseded) return;
    _send(_queuedMessage(head), InputMessageSendReason.queueDispatch, ChangeSource.programmatic);
    _announcement.value = _inputs.peek().dispatchedLabel(rest.length);
  }

  // --- queue ------------------------------------------------------------

  ChangeOutcome _requestQueue(List<QueuedMessage> next, InputMessageQueueReason reason, ChangeSource source) {
    final i = _inputs.peek();
    _queueFunnel
      ..controlled = i.queue
      ..onChange = i.onQueueChange;
    return _queueFunnel.request(List.unmodifiable(next), reason: reason, source: source);
  }

  /// Asks to replace the whole queue.
  ChangeOutcome requestQueue(
    List<QueuedMessage> next, {
    InputMessageQueueReason reason = InputMessageQueueReason.imperative,
    ChangeSource source = ChangeSource.programmatic,
  }) => _requestQueue(next, reason, source);

  /// Pulls [id] back into the composer, replacing the draft (and its files).
  /// Sending it again queues it at the end.
  ChangeOutcome editQueued(String id, {ChangeSource source = ChangeSource.keyboard}) {
    if (!supportsQueue.peek()) return ChangeOutcome.canceled;
    final current = queue.peek();
    final item = current.where((q) => q.id == id).firstOrNull;
    if (item == null) return ChangeOutcome.canceled;
    final outcome = _requestQueue(
      [
        for (final q in current)
          if (q.id != id) q,
      ],
      InputMessageQueueReason.edit,
      source,
    );
    if (outcome == ChangeOutcome.canceled || outcome == ChangeOutcome.superseded) return outcome;
    _historyIndex.value = null;
    requestValue(item.parts.isNotEmpty ? item.parts : TokenValue.text(item.text), source: source);
    if (_inputs.peek().attachments) {
      final max = _inputs.peek().rules.maxFiles;
      attachments.requestFiles(max == null ? item.files : item.files.take(max).toList(), source: source);
    }
    return outcome;
  }

  /// Removes [id] from the queue.
  ChangeOutcome removeQueued(String id, {ChangeSource source = ChangeSource.mouse}) => _requestQueue(
    [
      for (final q in queue.peek())
        if (q.id != id) q,
    ],
    InputMessageQueueReason.removePress,
    source,
  );

  /// Moves [id] one slot (`-1` up, `1` down); canceled when it cannot move.
  ChangeOutcome moveQueued(String id, int direction, {ChangeSource source = ChangeSource.keyboard}) {
    final next = [...queue.peek()];
    final from = next.indexWhere((q) => q.id == id);
    final to = from + direction;
    if (from < 0 || to < 0 || to >= next.length) return ChangeOutcome.canceled;
    final moved = next.removeAt(from);
    next.insert(to, moved);
    return _requestQueue(next, InputMessageQueueReason.moveKey, source);
  }

  /// Reorders the queue to [ids] (a drag reports keys).
  ChangeOutcome reorderQueued(List<String> ids, {ChangeSource source = ChangeSource.mouse}) {
    final byId = {for (final q in queue.peek()) q.id: q};
    final next = [for (final id in ids) ?byId[id]];
    if (next.length != byId.length) return ChangeOutcome.canceled;
    return _requestQueue(next, InputMessageQueueReason.drag, source);
  }

  // --- history ----------------------------------------------------------

  /// Readline-style recall: ArrowUp ([up]) with nothing but the first line
  /// before the caret steps back; ArrowDown with nothing but the last line
  /// after the selection steps forward and finally restores the draft.
  /// Returns whether the key was the composer's.
  bool historyKey({required bool up, required int caret, required int selectionEnd}) {
    final history = _inputs.peek().history?.peek() ?? const <String>[];
    if (history.isEmpty) return false;
    final draftValue = draft.peek();
    final value = draftValue.offsetText;
    final index = _historyIndex.peek();
    if (up && !value.substring(0, caret.clamp(0, value.length)).contains('\n')) {
      final start = index ?? history.length;
      if (start <= 0) return true;
      final next = start - 1;
      if (index == null) _draftBeforeHistory = draftValue;
      _historyIndex.value = next;
      requestText(history[next], source: ChangeSource.keyboard);
      return true;
    }
    if (!up && index != null && !value.substring(selectionEnd.clamp(0, value.length)).contains('\n')) {
      final next = index + 1;
      if (next >= history.length) {
        _historyIndex.value = null;
        requestValue(_draftBeforeHistory, source: ChangeSource.keyboard);
      } else {
        _historyIndex.value = next;
        requestText(history[next], source: ChangeSource.keyboard);
      }
      return true;
    }
    return false;
  }

  // --- suggestions ------------------------------------------------------

  /// Highlights a suggestion (pointer or keyboard), or clears with null.
  void highlightSuggestion(int? index) => _activeSuggestion.value = index;

  /// The list's keys while it is open: ArrowDown enters and descends,
  /// ArrowUp climbs and leaves, Enter fills, Escape drops the highlight.
  /// Returns whether the key was the list's.
  bool suggestionKey(String key) {
    if (!suggestionsOpen.peek()) return false;
    final active = _activeSuggestion.peek();
    final count = suggestions.peek().length;
    switch (key) {
      case 'ArrowDown':
        _activeSuggestion.value = active == null ? 0 : (active + 1).clamp(0, count - 1);
        return true;
      case 'ArrowUp':
        if (active == null) return false;
        _activeSuggestion.value = active == 0 ? null : active - 1;
        return true;
      case 'Enter':
        if (active == null) return false;
        acceptSuggestion(active);
        return true;
      case 'Escape':
        if (active == null) return false;
        _activeSuggestion.value = null;
        return true;
    }
    return false;
  }

  /// Fills suggestion [index] into the composer. It does not send.
  ChangeOutcome acceptSuggestion(int index, {ChangeSource source = ChangeSource.keyboard}) {
    final list = suggestions.peek();
    if (index < 0 || index >= list.length) return ChangeOutcome.canceled;
    batch(() {
      _activeSuggestion.value = null;
      _historyIndex.value = null;
    });
    return requestValue(TokenValue.text(list[index]), source: source);
  }

  /// Tab on the empty composer: fills the ghost placeholder. Returns whether
  /// it did.
  bool fillPlaceholderSuggestion({ChangeSource source = ChangeSource.keyboard}) {
    final s = ghost.peek();
    if (s == null) return false;
    _historyIndex.value = null;
    requestValue(TokenValue.text(s), source: source);
    return true;
  }
}
