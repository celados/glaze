import 'package:flutter_test/flutter_test.dart';
// ignore: implementation_imports
import 'package:glaze/src/patterns/prose_source.dart';
import 'package:markdown/markdown.dart' as md;

String html(String text, {bool streaming = false}) => md
    .markdownToHtml(proseSource(text, streaming: streaming), extensionSet: md.ExtensionSet.gitHubFlavored)
    .replaceAll(cjkGap, '')
    .trim();

void main() {
  group('CJK emphasis', () {
    final cases = {
      '**注意：**这里要看': '<p><strong>注意：</strong>这里要看</p>',
      '这是**「引用」**后文': '<p>这是<strong>「引用」</strong>后文</p>',
      '先说**结论（重要）**再说': '<p>先说<strong>结论（重要）</strong>再说</p>',
      '一个*强调：*字': '<p>一个<em>强调：</em>字</p>',
      '~~删掉，~~留下': '<p><del>删掉，</del>留下</p>',
      '**结论：**keepalive 太长': '<p><strong>结论：</strong>keepalive 太长</p>',
      'set**「keepalive」**now': '<p>set<strong>「keepalive」</strong>now</p>',
    };
    cases.forEach((input, want) => test(input, () => expect(html(input), want)));

    test('leaves code alone', () {
      expect(html('`**注意：**这`'), '<p><code>**注意：**这</code></p>');
      expect(html('```\n**注意：**这\n```'), contains('**注意：**这'));
    });

    test('leaves non-CJK text alone', () {
      const s = 'a **b** c\n\n* item';
      expect(proseSource(s), s);
    });
  });

  group('streaming completion', () {
    final cases = {
      '- 第一项 **重': '<ul>\n<li>第一项 <strong>重</strong></li>\n</ul>',
      'Say **bold': '<p>Say <strong>bold</strong></p>',
      'Say **bold *and em': '<p>Say <strong>bold <em>and em</em></strong></p>',
      'Say **': '<p>Say</p>',
      'Run `npm i': '<p>Run <code>npm i</code></p>',
      'Run `': '<p>Run</p>',
      'See [the docs](https://exa': '<p>See the docs</p>',
      'See [the do': '<p>See the do</p>',
      'Look ![a chart](http': '<p>Look</p>',
      '~~gone': '<p><del>gone</del></p>',
    };
    cases.forEach((input, want) => test(input, () => expect(html(input, streaming: true), want)));

    test('closes an open fence', () {
      expect(html('```dart\nfinal a = 1;', streaming: true), contains('<pre><code class="language-dart">final a = 1;'));
      expect(html('```dart\nfinal a = **1', streaming: true), contains('final a = **1'));
    });

    test('only touches the last paragraph', () {
      expect(html('a **b\n\nc', streaming: true), '<p>a **b</p>\n<p>c</p>');
    });

    test('finished text is not rewritten', () {
      expect(html('Say **bold'), '<p>Say **bold</p>');
    });
  });
}
