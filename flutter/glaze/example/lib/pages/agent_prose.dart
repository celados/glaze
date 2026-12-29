import 'package:flutter/widgets.dart';
import 'package:glaze/glaze.dart';
import 'package:glaze/patterns.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../layout.dart';

const _sample = '''
# A response

Streamed answers are **Markdown**: *emphasis*, ~~strike~~, `inline code` and [links](https://example.com/docs) all render, and the text can be selected.

## Lists

- A first point
- A second point with `code`
  - A nested point
  - Another one
1. Step one
2. Step two

> A blockquote sits back in the muted tone.

---

```dart
final line = 'a long line of code scrolls sideways instead of wrapping, however far it runs on';
print(line);
```

| Kind | Rhythm |
| ---- | ------ |
| bubble | 8px |
| response | 12px |
''';

const _cjk = '''
## 中文与混排

这是一段很长的中文段落，用来检查换行是否在任意汉字之间正确发生，而不会把整行挤出容器之外。Glaze 的 **加粗文字** 和 `代码` 也应该正常显示。

- 第一项：日本語のテキストも折り返します。
- 第二项：混排 English words 与中文。
''';

const _stream =
    'Here is a **streamed** answer, arriving a few characters at a time.\n\n'
    '- It grows block by block\n- earlier blocks never rebuild\n\n'
    '```\nprint("only the tail changes");\n```\n\n'
    'And a closing paragraph with a [link](https://example.com).';

/// The agent prose and disclosure gallery page: both prose kinds with every
/// element, a streaming demo (a block per 50ms tick of rill's Pulse), CJK, and
/// disclosures closed, open and with a long body.
class AgentProsePage extends StatefulWidget {
  const AgentProsePage({super.key});
  @override
  State<AgentProsePage> createState() => _AgentProsePageState();
}

class _AgentProsePageState extends State<AgentProsePage> with ReactiveState<AgentProsePage> {
  final _streamed = signal('', name: 'gallery.agentProse.streamed');
  final _clicked = signal<String?>(null, name: 'gallery.agentProse.link');
  final _open = signal(true, name: 'gallery.agentProse.open');
  final Readable<DateTime> _tick = Pulse.every(const Duration(milliseconds: 50));

  @override
  void initState() {
    super.initState();
    // Three characters per tick; at the end it waits a moment and starts over.
    var pause = 0;
    watch(() => _tick.value, (_, previous, _) {
      if (previous == null) return;
      final now = _streamed.peek();
      if (now.length >= _stream.length) {
        if (++pause > 30) {
          pause = 0;
          _streamed.value = '';
        }
        return;
      }
      _streamed.value = _stream.substring(0, (now.length + 3).clamp(0, _stream.length));
    });
  }

  void _link(String href) => _clicked.value = href;

  @override
  Widget build(BuildContext context) {
    final t = context.glaze;
    return GalleryPage(
      intro: 'Markdown as an agent writes it: a response, a bubble, a stream, CJK, and tool-call disclosures.',
      children: [
        Section('Prose', [
          Case(
            'Response',
            DemoColumn(
              spacing: t.spacing.space2,
              children: [
                GlazeAgentProse(markdown: Readable.constant(_sample), onLink: _link),
                Reactive(builder: (context) => Note('Last link: ${_clicked.value ?? 'none'}')),
              ],
            ),
            description: 'Every element; a link press shows below.',
          ),
          Case(
            'Bubble',
            DecoratedBox(
              decoration: BoxDecoration(color: t.colors.muted, borderRadius: BorderRadius.circular(t.shape.container)),
              child: Padding(
                padding: EdgeInsets.all(t.spacing.space3),
                child: GlazeAgentProse(
                  markdown: Readable.constant(_sample),
                  kind: GlazeProseKind.bubble,
                  onLink: _link,
                ),
              ),
            ),
          ),
          Case(
            'Streaming',
            GlazeAgentProse(markdown: _streamed, onLink: _link),
            description: 'A block per 50ms tick.',
          ),
          Case('CJK', GlazeAgentProse(markdown: Readable.constant(_cjk))),
        ]),
        Section('Disclosures', [
          Case(
            'Closed, open, long body',
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: t.spacing.space2,
              children: [
                GlazeAgentDisclosure(
                  title: 'Read file',
                  summary: '3 results',
                  icon: iconChevronDown,
                  content: (context) => const _Body('lib/src/patterns/agent_prose.dart'),
                ),
                GlazeAgentDisclosure(
                  title: 'Thinking',
                  open: _open,
                  onOpenChange: (v, _) => _open.value = v,
                  content: (context) =>
                      const _Body('The user wants the prose pattern ported; start from the stylex recipes.'),
                ),
                GlazeAgentDisclosure(
                  title: 'Run tests',
                  summary: '12.4s',
                  content: (context) => Padding(
                    padding: EdgeInsets.only(top: t.spacing.space1),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        for (var i = 1; i <= 24; i++)
                          Text('test ${i.toString().padLeft(2, '0')} passed', style: t.text.mono),
                      ],
                    ),
                  ),
                ),
              ],
            ),
            description: 'The middle one shares a signal.',
          ),
        ]),
      ],
    );
  }
}

class _Body extends StatelessWidget {
  const _Body(this.text);
  final String text;
  @override
  Widget build(BuildContext context) {
    final s = context.glaze.spacing;
    return Padding(
      padding: EdgeInsets.only(top: s.space1, left: s.space1),
      child: Text(text, style: mutedCaption(context)),
    );
  }
}
