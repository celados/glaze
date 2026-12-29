import 'package:flutter/widgets.dart';
import 'package:glaze/glaze.dart';
import 'package:glaze/patterns.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../layout.dart';

const _words =
    'The keepalive interval is longer than the NAT timeout so the mapping expires between packets and the tunnel '
    'drops. Lowering it to twenty five seconds keeps the mapping warm at the cost of a few bytes every half minute. '
    'If the office network still resets idle flows sooner than that, switch the tunnel to UDP and let the client '
    'reconnect on its own when the path changes.';

class _Turn {
  _Turn(this.id, this.role, String text, {this.time}) : text = signal(text, name: 'gallery.conversation.turn$id');
  final int id;
  final GlazeChatRole role;
  final String? time;
  final Signal<String> text;
}

/// The conversation gallery page: A chat between the user and an agent.
/// Send a message and the reply streams in word by word; the view follows the
/// bottom while it does. Scroll up (wheel or trackpad) to stop following and
/// get the jump-to-latest button.
class ConversationPage extends StatefulWidget {
  const ConversationPage({super.key});
  @override
  State<ConversationPage> createState() => _ConversationPageState();
}

class _ConversationPageState extends State<ConversationPage> with ReactiveState<ConversationPage> {
  final _pulse = Pulse.every(const Duration(milliseconds: 60));
  late final _turns = signal<List<_Turn>>(_seed(), name: 'gallery.conversation.turns');
  final _streaming = signal(false, name: 'gallery.conversation.streaming');
  final _atBottom = signal(true, name: 'gallery.conversation.atBottom');
  var _nextId = 0;
  var _cursor = 0;
  late final void Function() _stop;

  @override
  void initState() {
    super.initState();
    _stop = _follow();
  }

  // Seeded at creation: a signal is never written while the page builds.
  List<_Turn> _seed() => [
    for (var i = 0; i < 4; i++) ...[
      _Turn(
        _nextId++,
        GlazeChatRole.user,
        'Question ${i + 1}: why does the tunnel drop on the office network?',
        time: 'Wednesday 6:0$i PM',
      ),
      _Turn(_nextId++, GlazeChatRole.assistant, '$_words\n\n$_words'),
    ],
  ];

  void Function() _follow() => watch(() => _streaming.value ? _pulse.value : null, (tick, _, _) {
    if (tick == null) return;
    final words = _words.split(' ');
    final last = _turns.peek().last;
    final word = words[_cursor++ % words.length];
    last.text.value = last.text.peek().isEmpty ? word : '${last.text.peek()} $word';
  });

  @override
  void dispose() {
    _stop();
    super.dispose();
  }

  void _send() {
    _cursor = 0;
    _turns.value = [
      ..._turns.peek(),
      _Turn(_nextId++, GlazeChatRole.user, 'Another question, number ${_nextId ~/ 2}?', time: 'Just now'),
      _Turn(_nextId++, GlazeChatRole.assistant, ''),
    ];
    _streaming.value = true;
  }

  @override
  Widget build(BuildContext context) {
    final t = context.glaze;
    return GalleryPage(
      intro:
          'A chat between the user and an agent. Send a message and the reply streams in word by word; the view '
          'follows the bottom. Scroll up to stop following and get the jump-to-latest button.',
      children: [
        Section('Scroller', [
          Case(
            'Messages',
            SizedBox(
              height: _kScrollerHeight,
              child: DecoratedBox(
                decoration: BoxDecoration(
                  color: t.colors.card,
                  border: Border.all(color: t.colors.border),
                  borderRadius: BorderRadius.circular(t.shape.container),
                ),
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(t.shape.container),
                  child: GlazeMessageScroller<_Turn>(
                    items: _turns,
                    keyOf: (turn) => turn.id,
                    atBottom: _atBottom,
                    onAtBottomChange: (next) => _atBottom.value = next,
                    itemBuilder: (context, turn, entering) => GlazeChatMessage(
                      role: turn.role,
                      entrance: entering,
                      time: turn.time,
                      actions: [
                        GlazeButton.icon(icon: iconCopy, semanticLabel: 'Copy', onPressed: () {}),
                        if (turn.role == GlazeChatRole.assistant)
                          GlazeButton.icon(icon: iconRefreshCw, semanticLabel: 'Regenerate', onPressed: () {}),
                      ],
                      // A plain text body; agent-prose can replace it, the body is a widget.
                      body: Reactive(builder: (context) => Text(turn.text.value)),
                    ),
                  ),
                ),
              ),
            ),
            description: 'Follows the bottom while the reply streams.',
            bare: true,
          ),
          Case(
            'Controls',
            Cluster(
              children: [
                GlazeButton(label: 'Send and stream', onPressed: _send),
                Reactive(
                  builder: (context) => GlazeButton(
                    label: _streaming.value ? 'Stop' : 'Resume',
                    variant: GlazeButtonVariant.secondary,
                    onPressed: () => _streaming.value = !_streaming.peek(),
                  ),
                ),
                Reactive(builder: (context) => Note(_atBottom.value ? 'following' : 'not following')),
              ],
            ),
          ),
        ]),
      ],
    );
  }
}

/// The scroller is a scroll view: it needs a height.
const double _kScrollerHeight = 460;
