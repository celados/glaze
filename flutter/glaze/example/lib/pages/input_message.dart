import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:glaze/glaze.dart';
import 'package:glaze/patterns.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../layout.dart';

/// The InputMessage gallery page: a composer driving a fake agent (send →
/// streaming → idle, Stop, queued follow-ups), suggestions, the placeholder
/// suggestion, attachments and the disabled state.
class InputMessagePage extends StatefulWidget {
  const InputMessagePage({super.key});
  @override
  State<InputMessagePage> createState() => _InputMessagePageState();
}

class _InputMessagePageState extends State<InputMessagePage> {
  final _status = signal(InputMessageStatus.idle, name: 'gallery.im.status');
  final _queue = signal(const <QueuedMessage>[], name: 'gallery.im.queue');
  final _sent = signal(const <String>[], name: 'gallery.im.sent');
  final _files = signal(const <GlazeFile>[
    GlazeFile(name: 'screenshot.png', size: 48213, mimeType: 'image/png'),
    GlazeFile(name: 'spec.pdf', size: 120400, mimeType: 'application/pdf'),
  ], name: 'gallery.im.files');
  final _mentioned = signal(const <String>[], name: 'gallery.im.mentioned');
  // What the app does from outside: insert a pending token, take text another
  // app dropped (an app wires its DnD plugin's drop to `dropText`).
  final _mentions = GlazeInputMessageController();
  Timer? _reply;

  // A loader for apps (# opens it): answers after a short wait, filtered by the query.
  Future<List<TriggerCandidate>> _searchApps(String query) async {
    await Future<void>.delayed(const Duration(milliseconds: 300));
    const apps = ['Board', 'Acme', 'Studio', 'Terminal', 'Notes'];
    final q = query.toLowerCase();
    return [
      for (final app in apps)
        if (app.toLowerCase().contains(q))
          GlazeTriggerItem(value: 'app-${app.toLowerCase()}', label: app, icon: iconLayoutGrid),
    ];
  }

  // Choosing an app inserts its token at once, pending (a spinner on the
  // chip); it settles after a moment, so typing goes on meanwhile.
  Future<TokenPatch?> _resolveApp(TriggerCandidate app) async {
    await Future<void>.delayed(const Duration(milliseconds: 1500));
    return null;
  }

  // The queued stack case: a reply that keeps running, four messages waiting.
  final _stackStatus = signal(InputMessageStatus.streaming, name: 'gallery.im.stackStatus');
  final _stackQueue = signal(const <QueuedMessage>[
    QueuedMessage(id: 's1', text: 'Then check the DNS settings'),
    QueuedMessage(id: 's2', text: 'And whether the tunnel drops on battery'),
    QueuedMessage(id: 's3', text: 'Summarize what you found'),
    QueuedMessage(id: 's4', text: 'Open an issue with the logs'),
  ], name: 'gallery.im.stackQueue');
  final _stackSent = signal(const <String>[], name: 'gallery.im.stackSent');
  // The composer's controller, from its slot builder: the stack's edit, remove
  // and Send now go through it.
  InputMessageController? _stackComposer;

  @override
  void dispose() {
    _reply?.cancel();
    super.dispose();
  }

  void _send(InputMessageSend m, ChangeDetails<InputMessageSend, InputMessageSendReason> d) {
    _sent.value = [..._sent.peek(), m.text];
    _status.value = InputMessageStatus.streaming;
    _reply?.cancel();
    _reply = Timer(const Duration(seconds: 3), () => _status.value = InputMessageStatus.idle);
  }

  void _stop(CommitDetails<InputMessageStopReason> d) {
    _reply?.cancel();
    _status.value = InputMessageStatus.idle;
  }

  @override
  Widget build(BuildContext context) {
    final t = context.glaze;
    return GalleryPage(
      intro: 'The chat composer: send, queue, steer, mentions, attachments.',
      children: [
        Section('Composer', [
          Case(
            'Agent composer',
            SizedBox(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                spacing: t.spacing.space2,
                children: [
                  Reactive(
                    builder: (context) =>
                        Note(_sent.value.isEmpty ? 'Nothing sent yet.' : 'Sent: ${_sent.value.join(' · ')}'),
                  ),
                  GlazeInputMessage(
                    placeholder: 'Message Acme',
                    status: _status,
                    queue: _queue,
                    onQueueChange: (next, _) => _queue.value = next,
                    onSend: _send,
                    onStop: _stop,
                    history: _sent,
                    suggestions: Readable.constant(const [
                      'Why is the tunnel slow?',
                      'Summarize today',
                      'Plan my week',
                    ]),
                    leftSlot: (context, c) =>
                        GlazeButton.icon(icon: iconPaperclip, semanticLabel: 'Attach', onPressed: () {}),
                  ),
                ],
              ),
            ),
            description: 'Send, Stop while it runs, queue follow-ups, history, suggestions.',
          ),
          Case(
            'Queued stack, steer on',
            SizedBox(
              height: _kStackRoom,
              child: Stack(
                children: [
                  Positioned(
                    left: 0,
                    right: 0,
                    top: 0,
                    child: Reactive(
                      builder: (context) => Note(
                        _stackSent.value.isEmpty ? 'Nothing steered yet.' : 'Steered: ${_stackSent.value.join(' · ')}',
                      ),
                    ),
                  ),
                  Positioned(
                    left: 0,
                    right: 0,
                    bottom: 0,
                    child: GlazeInputMessage(
                      placeholder: 'Message Acme',
                      status: _stackStatus,
                      queue: _stackQueue,
                      onQueueChange: (next, _) => _stackQueue.value = next,
                      showQueue: false,
                      steer: true,
                      onStop: (_) => _stackStatus.value = InputMessageStatus.idle,
                      onSend: (m, d) {
                        if (d.reason == InputMessageSendReason.steer) {
                          _stackSent.value = [..._stackSent.peek(), m.text];
                        }
                      },
                      leftSlot: (context, c) {
                        _stackComposer = c;
                        return GlazeButton.icon(icon: iconPaperclip, semanticLabel: 'Attach', onPressed: () {});
                      },
                    ),
                  ),
                  Positioned(
                    left: 0,
                    right: 0,
                    bottom: 98,
                    child: GlazeQueuedStack(
                      queue: _stackQueue,
                      onQueueChange: (next, _) => _stackQueue.value = next,
                      onEdit: (q) => _stackComposer?.editQueued(q.id, source: ChangeSource.mouse),
                      onRemove: (q) => _stackComposer?.removeQueued(q.id),
                      onSteer: (q) => _stackComposer?.steerQueued(q.id),
                    ),
                  ),
                ],
              ),
            ),
            description:
                'A streaming composer over a queue: hover or focus fans it out, drag or Alt+Arrow reorders, '
                'Cmd/Ctrl+Enter or Send now sends into the running reply.',
          ),
        ]),
        Section('Mentions and attachments', [
          Case(
            'Mentions',
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: t.spacing.space2,
              children: [
                SizedBox(
                  child: GlazeInputMessage(
                    placeholder: 'Type @ to mention a node, device or app…',
                    controller: _mentions,
                    tokenDeletion: TokenDeletion.select,
                    triggers: [
                      const GlazeTrigger(
                        char: '@',
                        type: 'node',
                        items: [
                          GlazeTriggerItem(
                            value: 'node-1',
                            label: 'Berlin edge',
                            icon: iconGlobe,
                            description: 'Node, online',
                          ),
                          GlazeTriggerItem(
                            value: 'node-2',
                            label: 'Tokyo edge',
                            icon: iconGlobe,
                            description: 'Node, 2 alerts',
                          ),
                          GlazeTriggerItem(
                            value: 'dev-1',
                            label: 'Pixel 9 Pro',
                            icon: iconPhone,
                            description: 'Device',
                          ),
                          GlazeTriggerItem(
                            value: 'dev-2',
                            label: 'Studio Mac',
                            icon: iconMonitor,
                            description: 'Device',
                          ),
                        ],
                      ),
                      GlazeTrigger.loader(char: '#', type: 'app', load: _searchApps, resolve: _resolveApp),
                    ],
                    onSend: (m, _) => _mentioned.value = [for (final p in m.parts.segments) p.toString()],
                  ),
                ),
                Cluster(
                  children: [
                    GlazeButton(
                      label: 'Insert a pending token',
                      onPressed: () => _mentions.insert(
                        const Token(
                          type: 'node',
                          value: 'node-3',
                          label: 'Oslo edge',
                          data: {'trigger': '@', 'glyph': iconGlobe},
                        ),
                        resolve: Future<TokenPatch?>.delayed(const Duration(seconds: 2)),
                      ),
                    ),
                    GlazeButton(
                      label: 'Drop text from another app',
                      onPressed: () => _mentions.dropText('Compare [@Tokyo edge](node:node-2) with this'),
                    ),
                  ],
                ),
                Reactive(
                  builder: (context) => Note(
                    _mentioned.value.isEmpty ? 'Send to see the structured parts.' : _mentioned.value.join('  '),
                  ),
                ),
              ],
            ),
            description:
                '@ nodes and devices, # apps (a loader; a chosen app is pending for a moment). Backspace selects a '
                'token first, the next press removes it; drag a chip to move it.',
          ),
          Case(
            'Placeholder suggestion',
            SizedBox(
              child: GlazeInputMessage(
                placeholderSuggestion: Readable.constant('Draft the release notes for 0.7'),
                onSend: (_, _) {},
              ),
            ),
            description: 'Tab fills it.',
          ),
          Case(
            'Attachments',
            SizedBox(
              child: GlazeInputMessage(
                files: _files,
                onFilesChange: (next, _) => _files.value = next,
                onSend: (_, _) {},
              ),
            ),
          ),
          Case(
            'Disabled',
            SizedBox(
              child: GlazeInputMessage(disabled: Readable.constant(true), placeholder: 'Sign in to chat'),
            ),
          ),
        ]),
      ],
    );
  }
}

/// The queued-stack demo overlays its stack on the composer; it needs a fixed
/// box to do so.
const double _kStackRoom = 380;
