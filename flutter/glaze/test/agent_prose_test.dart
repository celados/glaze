import 'package:flutter/gestures.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
// ignore: implementation_imports
import 'package:glaze/src/patterns/agent_prose.dart';
import 'package:rill/rill.dart';

import 'golden.dart';

const _all = '''
# Heading one

## Heading two

### Heading three

A paragraph with *emphasis*, **strong text**, ~~struck~~, `inline code` and a [link to the docs](https://example.com/docs). A second sentence keeps the paragraph wrapping onto another line.

Another paragraph right after it.

- First item
- Second item with `code`
  - Nested one
  - Nested two
    - Deeper
- Third item

1. Step one
2. Step two
   1. Sub step
3. Step three

> A quoted remark that
> wraps over two lines.

---

```dart
final long = 'a very long line of code that must scroll sideways instead of wrapping or overflowing the block';
print(long);
```

| Name | Role |
| ---- | ---- |
| Ada | Engineer |
| Lin | Designer |
''';

const _cjk = '''
## 中文标题

这是一段很长的中文段落，用来检查换行是否在任意汉字之间正确发生，而不会把整行挤出容器之外。Glaze 的 **加粗文字** 和 `代码` 也应该正常显示。

- 第一项：日本語のテキストも折り返します。
- 第二项：包含 `mono` 的行内代码，以及一个很长很长很长很长很长很长很长很长的句子。

引用来自 [链接](https://example.com) 的内容。
''';

Widget _prose(
  String text, {
  GlazeProseKind kind = GlazeProseKind.response,
  ValueChanged<String>? onLink,
  double width = 360,
}) => SizedBox(
  width: width,
  child: GlazeAgentProse(markdown: Readable.constant(text), kind: kind, onLink: onLink),
);

void main() {
  for (final mode in modes) {
    testWidgets('golden response (${mode.name})', (tester) async {
      await pumpGlaze(tester, _prose(_all), mode: mode, size: const Size(400, 900));
      await expectGolden(tester, 'agent_prose/response_${mode.name}');
    });
    testWidgets('golden bubble (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        _prose(_all, kind: GlazeProseKind.bubble),
        mode: mode,
        size: const Size(400, 900),
      );
      await expectGolden(tester, 'agent_prose/bubble_${mode.name}');
    });
    testWidgets('golden CJK (${mode.name})', (tester) async {
      await pumpGlaze(tester, _prose(_cjk, width: 300), mode: mode, size: const Size(340, 420));
      await expectGolden(tester, 'agent_prose/cjk_${mode.name}');
    });
  }

  testWidgets('streaming growth keeps earlier blocks mounted and unbuilt', (tester) async {
    final text = signal('First paragraph.\n\nSecond');
    await pumpGlaze(
      tester,
      SizedBox(width: 360, child: GlazeAgentProse(markdown: text)),
      size: const Size(400, 300),
    );
    Element block(int i) => tester.element(find.byKey(ValueKey(i)));
    final first = block(0);
    final second = block(1);
    glazeProseBlockBuilds = 0;
    text.value = 'First paragraph.\n\nSecond paragraph grows';
    await tester.pump();
    expect(glazeProseBlockBuilds, 1);
    expect(identical(block(0), first), isTrue);
    expect(identical(block(1), second), isTrue);
    text.value = 'First paragraph.\n\nSecond paragraph grows\n\nThird';
    await tester.pump();
    expect(glazeProseBlockBuilds, 2); // the second is unchanged: only the new third built
    expect(find.text('Third', findRichText: true), findsOneWidget);
    expect(identical(block(0), first), isTrue);
  });

  testWidgets('streaming: unfinished syntax styles, the caret trails the text', (tester) async {
    const caret = SizedBox(key: Key('caret'), width: 8, height: 14);
    // The overlay keeps its first child: swap the prose's inputs below it.
    final input = ValueNotifier(('- 第一项 **重点', true));
    addTearDown(input.dispose);
    await pumpGlaze(
      tester,
      ValueListenableBuilder(
        valueListenable: input,
        builder: (context, v, _) => SizedBox(
          width: 360,
          child: GlazeAgentProse(markdown: Readable.constant(v.$1), streaming: v.$2, caret: caret),
        ),
      ),
      size: const Size(400, 200),
    );
    Future<void> show(String text, {required bool streaming}) async {
      input.value = (text, streaming);
      await tester.pump(); // the prose's widget updates
      await tester.pump(); // its swapped inputs re-run
    }

    expect(find.textContaining('**', findRichText: true), findsNothing);
    expect(find.textContaining('重点', findRichText: true), findsOneWidget);
    // Inline: the caret is a WidgetSpan in the list item's paragraph.
    expect(find.descendant(of: find.byType(RichText), matching: find.byKey(const Key('caret'))), findsOneWidget);

    await show('```\ncode', streaming: true);
    expect(find.textContaining('code', findRichText: true), findsOneWidget);
    expect(find.textContaining('```', findRichText: true), findsNothing);
    expect(find.byKey(const Key('caret')), findsOneWidget);

    await show('**注意：**这里', streaming: false);
    expect(find.byKey(const Key('caret')), findsNothing);
    expect(find.textContaining('**', findRichText: true), findsNothing);
    expect(find.textContaining('\u2008', findRichText: true), findsNothing);
    expect(find.textContaining('注意：这里', findRichText: true), findsOneWidget);
  });

  testWidgets('a link tap calls onLink with the href', (tester) async {
    final links = <String>[];
    await pumpGlaze(
      tester,
      _prose('[the docs](https://example.com/docs)', onLink: links.add),
      size: const Size(400, 100),
    );
    final box = find.byType(RichText).first;
    await tester.tapAt(tester.getTopLeft(box) + const Offset(10, 8));
    expect(links, ['https://example.com/docs']);
  });

  testWidgets('a long code line scrolls horizontally and does not overflow', (tester) async {
    final line = 'x' * 200;
    await pumpGlaze(tester, _prose('```\n$line\n```', width: 300), size: const Size(340, 120));
    final scroll = find.byType(SingleChildScrollView);
    expect(scroll, findsOneWidget);
    final position = tester
        .state<ScrollableState>(find.descendant(of: scroll, matching: find.byType(Scrollable)))
        .position;
    expect(position.maxScrollExtent, greaterThan(100));
    await tester.drag(scroll, const Offset(-120, 0), kind: PointerDeviceKind.trackpad);
    await tester.pump();
    expect(position.pixels, greaterThan(0));
    expect(tester.takeException(), isNull);
  });

  testWidgets('CJK wraps between characters inside the width', (tester) async {
    await pumpGlaze(
      tester,
      _prose('这是一段很长的中文段落用来检查换行是否在任意汉字之间正确发生而不会把整行挤出容器之外', width: 200),
      size: const Size(240, 200),
    );
    final paragraph = tester.renderObject<RenderParagraph>(find.byType(RichText).first);
    expect(paragraph.size.width, lessThanOrEqualTo(200));
    expect(paragraph.getFullHeightForCaret(const TextPosition(offset: 0)), isNotNull);
    expect(
      paragraph.size.height,
      greaterThan(2 * GlazeTheme.of(tester.element(find.byType(GlazeAgentProse))).text.body.fontSize! * 1.2),
    );
  });

  testWidgets('the text is selectable', (tester) async {
    await pumpGlaze(tester, _prose('Hello selectable world'));
    expect(find.byType(SelectableRegion), findsOneWidget);
  });

  testWidgets('semantics: headings and links are marked', (tester) async {
    final handle = tester.ensureSemantics();
    await pumpGlaze(
      tester,
      _prose('# Title here\n\nSee [the docs](https://example.com) now.', onLink: (_) {}),
      size: const Size(400, 200),
    );
    final heading = tester.getSemantics(find.bySemanticsLabel('Title here')).getSemanticsData();
    expect(heading.flagsCollection.isHeader, isTrue);
    expect(heading.headingLevel, 1);
    var root = tester.getSemantics(find.bySemanticsLabel('Title here'));
    while (root.parent != null) {
      root = root.parent!;
    }
    var links = 0;
    void visit(SemanticsNode n) {
      if (n.getSemanticsData().flagsCollection.isLink) links++;
      n.visitChildren((c) {
        visit(c);
        return true;
      });
    }

    visit(root);
    expect(links, 1);
    handle.dispose();
  });

  testWidgets('a table, rule and quote render', (tester) async {
    await pumpGlaze(tester, _prose('| A | B |\n|---|---|\n| 1 | 2 |\n\n---\n\n> quoted'), size: const Size(400, 200));
    expect(find.byType(Table), findsOneWidget);
    expect(find.text('quoted', findRichText: true), findsOneWidget);
  });
}
