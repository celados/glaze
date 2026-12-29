import 'package:flutter/widgets.dart';
import 'package:glaze/glaze.dart';
import 'package:glaze/patterns.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../layout.dart';

// The scripted answers: each exercises what agent text actually contains —
// CJK emphasis next to punctuation, lists with bold mid-line, a code fence,
// a table, a link — so a stream shows every unfinished state on its way.
const _answers = [
  (
    question: '为什么公司网络下隧道老是断？',
    steps: ['读取连接日志', '对比 NAT 超时', '检查 keepalive 配置'],
    tool: (title: 'Read file', summary: 'tunnel.log · 214 行', body: 'tunnel.log: 37 次重连，间隔 28–31 秒'),
    answer: '''
**结论：**keepalive 间隔比公司网关的 NAT 超时长，映射在两个包之间过期了，所以隧道每半分钟断一次。

## 原因

- 网关的 UDP 映射超时是 **30 秒**（日志里重连间隔集中在 28–31 秒）
- 当前 keepalive 是 **45 秒**，比它长
- 换成 TCP 也不行：网关会重置**「空闲超过 1 分钟」**的连接

## 建议

1. 把 keepalive 调到 `25s`：
```yaml
outbounds:
  - type: wireguard
    persistent_keepalive_interval: 25s
```
2. 观察一天，看重连次数：

| 指标 | 现在 | 预期 |
| ---- | ---- | ---- |
| 每小时重连 | 120 | 0 |
| 额外流量 | 0 | 约 4 KB/小时 |

> **注意：**如果办公网络更激进，可以降到 `15s`，代价是多一点流量。

详细原理见 [WireGuard 文档](https://www.wireguard.com/quickstart/)。''',
  ),
  (
    question: 'Summarize what changed in the last sync.',
    steps: ['Fetch the sync log', 'Group changes by kind'],
    tool: (title: 'Run command', summary: 'gfw sync --log · 0.8s', body: '3 nodes added, 1 rule changed, 0 conflicts'),
    answer: '''
The last sync **added three nodes** and *changed one rule*; nothing conflicted.

- **Nodes:** `hk-03`, `jp-07` and `sg-02`, all from the main subscription
- **Rule:** `DOMAIN-SUFFIX,openai.com` now routes through ~~Auto~~ **US**
- **Conflicts:** none

```diff
- DOMAIN-SUFFIX,openai.com,Auto
+ DOMAIN-SUFFIX,openai.com,US
```

Open [the sync history](https://example.com/sync) for the full list.''',
  ),
];

enum _Phase { thinking, tool, writing, done }

class _Turn {
  _Turn(this.id, this.role, {String text = '', this.script})
    : text = signal(text, name: 'gallery.agent.text$id'),
      phase = signal(role == GlazeChatRole.user ? _Phase.done : _Phase.thinking, name: 'gallery.agent.phase$id');
  final int id;
  final GlazeChatRole role;
  final int? script;
  final Signal<String> text;
  final Signal<_Phase> phase;
  final steps = signal<List<GlazeThinkingStep>>([], name: 'gallery.agent.steps');
  final statuses = <Signal<GlazeThinkingStatus>>[];
  var ticks = 0;
}

/// The agent gallery page: a whole agent turn as an app wires it. Send a
/// message (or pick a suggestion); the answer thinks in steps, calls a tool,
/// then streams Markdown with a caret, a few characters per 40ms tick. Stop
/// halts it where it is. Below, the stream's unfinished states side by side.
class AgentPage extends StatefulWidget {
  const AgentPage({super.key});
  @override
  State<AgentPage> createState() => _AgentPageState();
}

class _AgentPageState extends State<AgentPage> with ReactiveState<AgentPage> {
  final _pulse = Pulse.every(const Duration(milliseconds: 40));
  final _turns = signal<List<_Turn>>([], name: 'gallery.agent.turns');
  final _status = signal(InputMessageStatus.idle, name: 'gallery.agent.status');
  final _atBottom = signal(true, name: 'gallery.agent.atBottom');
  var _nextId = 0;
  var _nextScript = 0;

  @override
  void initState() {
    super.initState();
    watch(() => _status.value == InputMessageStatus.streaming ? _pulse.value : null, (tick, _, _) {
      if (tick != null) _step(_turns.peek().last);
    });
  }

  /// One tick of the running turn: thinking steps advance, the tool shows,
  /// then the answer grows by 2–6 characters.
  void _step(_Turn turn) {
    final script = _answers[turn.script!];
    turn.ticks++;
    switch (turn.phase.peek()) {
      case _Phase.thinking:
        final i = turn.ticks ~/ 14;
        if (i > 0 && i <= turn.statuses.length) turn.statuses[i - 1].value = GlazeThinkingStatus.complete;
        if (i < turn.statuses.length) {
          turn.statuses[i].value = GlazeThinkingStatus.active;
        } else {
          turn.phase.value = _Phase.tool;
          turn.ticks = 0;
        }
      case _Phase.tool:
        if (turn.ticks > 16) turn.phase.value = _Phase.writing;
      case _Phase.writing:
        final now = turn.text.peek();
        final next = (now.length + 2 + turn.ticks % 5).clamp(0, script.answer.length);
        turn.text.value = script.answer.substring(0, next);
        if (next == script.answer.length) _finish(turn);
      case _Phase.done:
    }
  }

  void _finish(_Turn turn) {
    for (final s in turn.statuses) {
      if (s.peek() != GlazeThinkingStatus.pending) s.value = GlazeThinkingStatus.complete;
    }
    turn.phase.value = _Phase.done;
    _status.value = InputMessageStatus.idle;
  }

  void _ask(String question) {
    final script = _nextScript++ % _answers.length;
    final reply = _Turn(_nextId++, GlazeChatRole.assistant, script: script);
    final steps = _answers[script].steps;
    for (var i = 0; i < steps.length; i++) {
      reply.statuses.add(signal(GlazeThinkingStatus.pending, name: 'gallery.agent.step$i'));
    }
    reply.steps.value = [
      for (var i = 0; i < steps.length; i++)
        GlazeThinkingStep(id: i, label: steps[i], icon: iconSearch, status: reply.statuses[i]),
    ];
    _turns.value = [..._turns.peek(), _Turn(_nextId++, GlazeChatRole.user, text: question), reply];
    _status.value = InputMessageStatus.streaming;
  }

  @override
  Widget build(BuildContext context) {
    final t = context.glaze;
    return GalleryPage(
      intro:
          'A whole agent turn: thinking steps, a tool call, then Markdown streamed with a caret. Unfinished syntax '
          'styles as it arrives (no raw ** or ```), and CJK emphasis next to punctuation renders.',
      children: [
        Section('Session', [
          Case(
            'Ask, watch it stream, stop',
            SizedBox(
              height: 620,
              child: DecoratedBox(
                decoration: BoxDecoration(
                  color: t.colors.card,
                  border: Border.all(color: t.colors.border),
                  borderRadius: BorderRadius.circular(t.shape.container),
                ),
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(t.shape.container),
                  child: Column(
                    children: [
                      Expanded(
                        child: Reactive(
                          builder: (context) => _turns.value.isEmpty
                              ? Center(
                                  child: Text('Ask something, or pick a suggestion.', style: mutedCaption(context)),
                                )
                              : GlazeMessageScroller<_Turn>(
                                  items: _turns,
                                  keyOf: (turn) => turn.id,
                                  atBottom: _atBottom,
                                  onAtBottomChange: (next) => _atBottom.value = next,
                                  itemBuilder: (context, turn, entering) => GlazeChatMessage(
                                    role: turn.role,
                                    entrance: entering,
                                    maxWidthFactor: turn.role == GlazeChatRole.assistant ? 1 : 0.8,
                                    body: turn.role == GlazeChatRole.user
                                        ? Text(turn.text.peek())
                                        : _Answer(turn: turn),
                                  ),
                                ),
                        ),
                      ),
                      Padding(
                        padding: EdgeInsets.all(t.spacing.space3),
                        child: GlazeInputMessage(
                          placeholder: 'Ask Waytap',
                          status: _status,
                          onSend: (m, _) => _ask(m.text),
                          onStop: (_) => _finish(_turns.peek().last),
                          suggestions: Readable.constant([for (final a in _answers) a.question]),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
            description: 'Answers alternate between a Chinese and an English script.',
            bare: true,
          ),
        ]),
        Section('Unfinished states', [
          CaseGrid(
            children: [
              for (final (label, text) in _tails)
                Case(
                  label,
                  GlazeAgentProse(markdown: Readable.constant(text), streaming: true, caret: const _Caret()),
                  description: text.replaceAll('\n', '⏎'),
                  half: true,
                ),
            ],
          ),
        ]),
      ],
    );
  }
}

/// Mid-stream snapshots: each would show raw syntax without completion.
const _tails = [
  ('Bold, open', '- 网关超时是 **30 秒'),
  ('CJK emphasis', '**结论：**keepalive 间隔'),
  ('Code span, open', 'Set it to `25'),
  ('Fence, open', '```yaml\noutbounds:\n  - type: wire'),
  ('Link, half', 'See [the sync history](https://exa'),
  ('Image, half', 'The chart: ![latency](https://'),
];

/// The assistant's side of a turn: steps, the tool call once reached, the
/// answer once it starts.
class _Answer extends StatelessWidget {
  const _Answer({required this.turn});
  final _Turn turn;

  @override
  Widget build(BuildContext context) {
    final t = context.glaze;
    final tool = _answers[turn.script!].tool;
    return Reactive(
      builder: (context) {
        final phase = turn.phase.value;
        final writing = phase == _Phase.writing;
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          spacing: t.spacing.space3,
          children: [
            GlazeThinkingSteps(steps: turn.steps, defaultOpen: true),
            if (phase != _Phase.thinking)
              GlazeAgentDisclosure(
                title: tool.title,
                summary: tool.summary,
                icon: iconWrench,
                content: (context) => Padding(
                  padding: EdgeInsets.only(top: t.spacing.space1, left: t.spacing.space1),
                  child: Text(tool.body, style: t.text.mono),
                ),
              ),
            if (writing || phase == _Phase.done)
              GlazeAgentProse(markdown: turn.text, streaming: writing, caret: const _Caret()),
          ],
        );
      },
    );
  }
}

/// A block caret that breathes while the answer streams.
class _Caret extends StatefulWidget {
  const _Caret();
  @override
  State<_Caret> createState() => _CaretState();
}

class _CaretState extends State<_Caret> with SingleTickerProviderStateMixin {
  late final _blink = AnimationController(vsync: this, duration: const Duration(milliseconds: 1000))
    ..repeat(reverse: true);

  @override
  void dispose() {
    _blink.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = context.glaze;
    return FadeTransition(
      opacity: Tween(begin: 1.0, end: 0.25).animate(CurvedAnimation(parent: _blink, curve: Curves.easeInOut)),
      child: Container(
        width: 7,
        height: 15,
        margin: const EdgeInsetsDirectional.only(start: 2),
        decoration: BoxDecoration(color: t.colors.foreground, borderRadius: BorderRadius.circular(1.5)),
      ),
    );
  }
}
