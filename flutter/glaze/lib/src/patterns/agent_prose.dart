import 'dart:convert' show LineSplitter;

import 'package:flutter/gestures.dart';
import 'package:flutter/widgets.dart';
import 'package:markdown/markdown.dart' as md;
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../theme/text.dart';
import '../theme/theme.dart';
import '../foundation/readable.dart';
import 'prose_source.dart';

/// The two surfaces prose sits on (`patterns/agents/agent-prose.stylex.ts`).
enum GlazeProseKind {
  /// Inside a message bubble: tight 8px rhythm, code on a translucent
  /// `background`.
  bubble,

  /// A streamed response on the page: 12px rhythm, code on `muted`, code
  /// blocks bordered.
  response,
}

/// Counts every build of a prose block (tests: earlier blocks of a streaming
/// message must not rebuild).
@visibleForTesting
int glazeProseBlockBuilds = 0;

final _extensions = md.ExtensionSet(
  [const md.FencedCodeBlockSyntax(), const md.TableSyntax()],
  [md.StrikethroughSyntax(), md.AutolinkExtensionSyntax()],
);

/// Rich text for an agent's message, rendered from Markdown
/// (`patterns/agents/agent-prose.ts`): the `markdown` package parses, this
/// draws it on the widgets layer.
///
/// [markdown] is a [Readable], so a streamed message just grows it: the text is
/// re-parsed only when it changes, and a block whose parsed content is the same
/// as before is reused as the same widget, so earlier blocks of a growing
/// message never rebuild; only the tail does.
///
/// Elements: paragraphs, headings, emphasis, strong, strikethrough, inline
/// code, links ([onLink] gets the href), nested ordered and unordered lists,
/// fenced and indented code blocks (monospace, scrolling horizontally),
/// blockquotes, rules and simple tables. Images show their alt text; raw HTML
/// shows as text. Emphasis next to CJK punctuation (`**注意：**这里`) styles
/// even where strict CommonMark would leave the asterisks raw.
///
/// While [streaming], unfinished syntax at the end of the text is completed
/// (emphasis, code spans and fences closed, a link's label shown, an image
/// hidden) so it styles as it arrives, and [caret] sits after the last
/// character. The text is selectable (a [SelectableRegion], which needs an
/// [Overlay] above, as a `WidgetsApp` has) unless [selectable] is false.
class GlazeAgentProse extends StatefulWidget {
  const GlazeAgentProse({
    super.key,
    required this.markdown,
    this.kind = GlazeProseKind.response,
    this.onLink,
    this.selectable = true,
    this.streaming = false,
    this.caret,
  });

  final Readable<String> markdown;
  final GlazeProseKind kind;

  /// A link was pressed (its href, as written).
  final ValueChanged<String>? onLink;

  /// Wrap the prose in a selection region (drag to select across blocks).
  final bool selectable;

  /// The text is still arriving: its unfinished end is completed and [caret]
  /// shows.
  final bool streaming;

  /// Drawn inline after the last character while [streaming] (in a code block,
  /// on a line of its own below it).
  final Widget? caret;

  @override
  State<GlazeAgentProse> createState() => _GlazeAgentProseState();
}

class _GlazeAgentProseState extends State<GlazeAgentProse> with ReactiveState<GlazeAgentProse> {
  // Inputs, so a rebuild passing another readable or flag re-reads them.
  late final _markdown = input(widget.markdown, name: 'agentProse.markdown');
  late final _streamingIn = input(widget.streaming, name: 'agentProse.streaming');
  final _focus = FocusNode(debugLabel: 'GlazeAgentProse');
  String? _text;
  bool? _streaming;
  var _sigs = <String>[];
  var _blocks = <Widget>[];

  @override
  void didUpdateWidget(GlazeAgentProse old) {
    super.didUpdateWidget(old);
    _markdown.sync(widget.markdown);
    _streamingIn.sync(widget.streaming);
  }

  @override
  void dispose() {
    _focus.dispose();
    super.dispose();
  }

  List<Widget> _parse(String text, bool streaming) {
    if (text == _text && streaming == _streaming) return _blocks;
    _text = text;
    _streaming = streaming;
    final source = proseSource(text, streaming: streaming);
    final nodes = md.Document(
      extensionSet: _extensions,
      encodeHtml: false,
    ).parseLines(LineSplitter.split(source).toList());
    if (streaming && widget.caret != null && !(nodes.isNotEmpty && _placeCaret(nodes.last))) {
      nodes.add(md.Element.empty(_caretTag));
    }
    final sigs = <String>[];
    final blocks = <Widget>[];
    for (var i = 0; i < nodes.length; i++) {
      final sig = md.renderToHtml([nodes[i]]);
      sigs.add(sig);
      blocks.add(i < _sigs.length && _sigs[i] == sig ? _blocks[i] : _ProseBlock(key: ValueKey(i), node: nodes[i]));
    }
    _sigs = sigs;
    return _blocks = blocks;
  }

  void _link(String href) => widget.onLink?.call(href);

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final kind = widget.kind;
    Widget body = Reactive(
      builder: (context) {
        final blocks = _parse(_markdown.now, _streamingIn.readable.value);
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          spacing: kind == GlazeProseKind.response ? 12 : 8,
          children: blocks,
        );
      },
    );
    body = _ProseScope(kind: kind, onLink: _link, caret: widget.caret, child: body);
    if (!widget.selectable) return body;
    return DefaultSelectionStyle(
      selectionColor: t.brand.soft,
      child: SelectableRegion(focusNode: _focus, selectionControls: emptyTextSelectionControls, child: body),
    );
  }
}

const _caretTag = 'glaze-caret';

/// Puts the caret marker at the end of [node]'s last run of text; false when
/// that end is not text (a code block, a rule, a table).
bool _placeCaret(md.Node node) {
  if (node is! md.Element) return false;
  final kids = node.children;
  if (kids == null || const {'pre', 'table', 'hr'}.contains(node.tag)) return false;
  final last = kids.lastOrNull;
  if (last is md.Element && _blockTags.contains(last.tag)) return _placeCaret(last);
  kids.add(md.Element.empty(_caretTag));
  return true;
}

class _ProseScope extends InheritedWidget {
  const _ProseScope({required this.kind, required this.onLink, required this.caret, required super.child});
  final GlazeProseKind kind;
  final ValueChanged<String> onLink;
  final Widget? caret;

  static _ProseScope of(BuildContext context) => context.dependOnInheritedWidgetOfExactType<_ProseScope>()!;

  @override
  bool updateShouldNotify(_ProseScope old) => kind != old.kind || caret != old.caret;
}

/// One top-level block. Keyed by its index: the stream appends, so an earlier
/// block keeps its element (and its scroll offset).
class _ProseBlock extends StatelessWidget {
  const _ProseBlock({super.key, required this.node});
  final md.Node node;

  @override
  Widget build(BuildContext context) {
    glazeProseBlockBuilds++;
    return _block(context, node, 0);
  }
}

bool _isInline(md.Node n) => n is md.Text || (n is md.Element && !_blockTags.contains(n.tag));

const _blockTags = {
  'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'pre', 'blockquote', 'hr', 'table', //
};

Widget _block(BuildContext context, md.Node node, int depth) {
  final t = GlazeTheme.of(context);
  final kind = _ProseScope.of(context).kind;
  final response = kind == GlazeProseKind.response;
  if (node is md.Text) return _Inline(nodes: [node], style: t.text.body);
  final el = node as md.Element;
  switch (el.tag) {
    case _caretTag:
      return Align(alignment: AlignmentDirectional.centerStart, child: _ProseScope.of(context).caret);
    case 'h1' || 'h2' || 'h3' || 'h4' || 'h5' || 'h6':
      final level = int.parse(el.tag.substring(1));
      final role = switch (level) {
        1 => t.text.heading,
        2 => t.text.title,
        3 => t.text.subtitle,
        _ => t.text.body,
      };
      return Semantics(
        header: true,
        headingLevel: level,
        child: _Inline(nodes: el.children ?? const [], style: role.weight(GlazeWeight.semibold)),
      );
    case 'ul' || 'ol':
      return _list(context, el, depth, kind);
    case 'pre':
      return _pre(context, el, response);
    case 'blockquote':
      return DecoratedBox(
        decoration: BoxDecoration(
          border: BorderDirectional(start: BorderSide(color: t.colors.borderStrong, width: 2)),
        ),
        child: Padding(
          padding: const EdgeInsetsDirectional.only(start: 12),
          child: DefaultTextStyle.merge(
            style: TextStyle(color: t.colors.mutedForeground),
            child: _stack(context, el.children ?? const [], depth, kind, muted: true),
          ),
        ),
      );
    case 'hr':
      return Padding(
        padding: const EdgeInsets.symmetric(vertical: 4),
        child: SizedBox(height: 1, child: ColoredBox(color: t.colors.border)),
      );
    case 'table':
      return _table(context, el);
    default:
      return _Inline(nodes: el.children ?? [el], style: t.text.body);
  }
}

/// Blocks and runs of inline nodes, stacked (a list item's or quote's body).
Widget _stack(BuildContext context, List<md.Node> nodes, int depth, GlazeProseKind kind, {bool muted = false}) {
  final t = GlazeTheme.of(context);
  final children = <Widget>[];
  var run = <md.Node>[];
  void flush() {
    if (run.isEmpty) return;
    children.add(
      _Inline(
        nodes: run,
        style: t.text.body.copyWith(color: muted ? t.colors.mutedForeground : null),
      ),
    );
    run = [];
  }

  for (final n in nodes) {
    if (_isInline(n)) {
      run.add(n);
    } else {
      flush();
      children.add(_block(context, n, depth));
    }
  }
  flush();
  return Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    mainAxisSize: MainAxisSize.min,
    spacing: kind == GlazeProseKind.response ? 4 : 4,
    children: children,
  );
}

Widget _list(BuildContext context, md.Element el, int depth, GlazeProseKind kind) {
  final t = GlazeTheme.of(context);
  final ordered = el.tag == 'ol';
  final start = int.tryParse(el.attributes['start'] ?? '') ?? 1;
  final items = [
    for (final c in el.children ?? const <md.Node>[])
      if (c is md.Element && c.tag == 'li') c,
  ];
  final last = start + items.length - 1;
  final markerWidth = ordered ? 20.0 + ('$last.'.length - 2).clamp(0, 6) * 8 : 20.0;
  final marker = t.text.body.copyWith(fontFeatures: const [FontFeature.tabularFigures()]);
  return Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    mainAxisSize: MainAxisSize.min,
    spacing: kind == GlazeProseKind.response ? 4 : 0,
    children: [
      for (var i = 0; i < items.length; i++)
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            SizedBox(
              width: markerWidth,
              child: Padding(
                padding: const EdgeInsetsDirectional.only(end: 6),
                child: ExcludeSemantics(
                  child: Text(
                    ordered ? '${start + i}.' : const ['•', '◦', '▪'][depth.clamp(0, 2)],
                    textAlign: TextAlign.end,
                    style: marker,
                  ),
                ),
              ),
            ),
            Expanded(child: _stack(context, items[i].children ?? const [], depth + 1, kind)),
          ],
        ),
    ],
  );
}

Widget _pre(BuildContext context, md.Element el, bool response) {
  final t = GlazeTheme.of(context);
  var code = el.textContent;
  if (code.endsWith('\n')) code = code.substring(0, code.length - 1);
  final background = response
      ? t.colors.muted.withValues(alpha: t.colors.muted.a * 0.45)
      : t.colors.background.withValues(alpha: 0.6);
  return DecoratedBox(
    decoration: BoxDecoration(
      color: background,
      borderRadius: BorderRadius.circular(t.shape.container),
      border: response ? Border.all(color: t.colors.border) : null,
    ),
    child: Padding(
      padding: const EdgeInsets.all(12),
      child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        child: Text(code, softWrap: false, style: t.text.mono),
      ),
    ),
  );
}

Widget _table(BuildContext context, md.Element el) {
  final t = GlazeTheme.of(context);
  final rows = <TableRow>[];
  var width = 0;
  for (final section in el.children ?? const <md.Node>[]) {
    if (section is! md.Element) continue;
    for (final tr in section.children ?? const <md.Node>[]) {
      if (tr is! md.Element || tr.tag != 'tr') continue;
      final cells = [
        for (final c in tr.children ?? const <md.Node>[])
          if (c is md.Element) c,
      ];
      if (cells.length > width) width = cells.length;
      rows.add(
        TableRow(
          children: [
            for (final c in cells)
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
                child: _Inline(
                  nodes: c.children ?? const [],
                  style: c.tag == 'th' ? t.text.body.weight(GlazeWeight.semibold) : t.text.body,
                ),
              ),
          ],
        ),
      );
    }
  }
  for (var i = 0; i < rows.length; i++) {
    final missing = width - rows[i].children.length;
    if (missing > 0) {
      rows[i] = TableRow(children: [...rows[i].children, for (var k = 0; k < missing; k++) const SizedBox()]);
    }
  }
  if (rows.isEmpty) return const SizedBox.shrink();
  final line = BorderSide(color: t.colors.border);
  return Table(
    border: TableBorder(top: line, bottom: line, horizontalInside: line),
    children: rows,
  );
}

final _cjk = r'[⺀-鿿가-힯豈-﫿＀-￯]';
final _cjkBreak = RegExp('(?<=$_cjk)\\n(?=$_cjk)');

/// Markdown soft breaks fold to a space; between two CJK characters they fold
/// to nothing (CJK text has no word spaces).
String _fold(String s) {
  if (s.contains(cjkGap)) s = s.replaceAll(cjkGap, '');
  return s.contains('\n') ? s.replaceAll(_cjkBreak, '').replaceAll('\n', ' ') : s;
}

/// A run of inline nodes as one selectable paragraph. Stateful only to own
/// the link recognizers.
class _Inline extends StatefulWidget {
  const _Inline({required this.nodes, required this.style});
  final List<md.Node> nodes;
  final TextStyle style;

  @override
  State<_Inline> createState() => _InlineState();
}

class _InlineState extends State<_Inline> {
  final _recognizers = <TapGestureRecognizer>[];
  var _used = 0;
  TapGestureRecognizer? _link;

  TextSpan _leaf(String text) =>
      TextSpan(text: text, recognizer: _link, mouseCursor: _link == null ? null : SystemMouseCursors.click);

  @override
  void dispose() {
    for (final r in _recognizers) {
      r.dispose();
    }
    super.dispose();
  }

  TapGestureRecognizer _recognizer(VoidCallback onTap) {
    if (_used == _recognizers.length) _recognizers.add(TapGestureRecognizer());
    return _recognizers[_used++]..onTap = onTap;
  }

  List<InlineSpan> _spans(
    List<md.Node> nodes,
    TextStyle style,
    GlazeThemeData t,
    GlazeProseKind kind,
    ValueChanged<String> onLink,
  ) {
    final out = <InlineSpan>[];
    for (final n in nodes) {
      if (n is md.Text) {
        out.add(_leaf(_fold(n.text)));
        continue;
      }
      final el = n as md.Element;
      final children = el.children ?? const <md.Node>[];
      switch (el.tag) {
        case 'em':
          out.add(
            TextSpan(
              style: const TextStyle(fontStyle: FontStyle.italic),
              children: _spans(children, style, t, kind, onLink),
            ),
          );
        case 'strong':
          out.add(
            TextSpan(
              style: TextStyle(
                fontWeight: GlazeWeight.semibold.fontWeight,
                fontVariations: GlazeWeight.semibold.variations,
              ),
              children: _spans(children, style, t, kind, onLink),
            ),
          );
        case 'del':
          out.add(
            TextSpan(
              style: const TextStyle(decoration: TextDecoration.lineThrough),
              children: _spans(children, style, t, kind, onLink),
            ),
          );
        case 'code':
          final response = kind == GlazeProseKind.response;
          out.add(
            TextSpan(
              text: el.textContent,
              recognizer: _link,
              mouseCursor: _link == null ? null : SystemMouseCursors.click,
              style: t.text.mono.copyWith(
                fontSize: (style.fontSize ?? 14) * 0.9,
                height: (style.height ?? 1) / 0.9,
                color: style.color,
                backgroundColor: response ? t.colors.muted : t.colors.background.withValues(alpha: 0.6),
              ),
            ),
          );
        case 'a':
          final href = el.attributes['href'] ?? '';
          // The recognizer sits on the leaves: a hit finds the innermost span.
          final outer = _link;
          _link = _recognizer(() => onLink(href));
          out.add(
            TextSpan(
              style: const TextStyle(decoration: TextDecoration.underline),
              children: _spans(children, style, t, kind, onLink),
            ),
          );
          _link = outer;
        case 'br':
          out.add(_leaf('\n'));
        case _caretTag:
          final caret = _ProseScope.of(context).caret;
          if (caret != null) out.add(WidgetSpan(alignment: PlaceholderAlignment.middle, child: caret));
        case 'img':
          out.add(_leaf(el.attributes['alt'] ?? ''));
        default:
          out.addAll(_spans(children, style, t, kind, onLink));
      }
    }
    return out;
  }

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final scope = _ProseScope.of(context);
    _used = 0;
    final spans = _spans(widget.nodes, widget.style, t, scope.kind, scope.onLink);
    while (_recognizers.length > _used) {
      _recognizers.removeLast().dispose();
    }
    return Text.rich(TextSpan(style: widget.style, children: spans));
  }
}
