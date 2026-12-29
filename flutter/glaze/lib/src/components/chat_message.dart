import 'package:flutter/foundation.dart' show TargetPlatform, defaultTargetPlatform;
import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../motion/motion.dart';
import '../motion/spring.dart';
import '../theme/theme.dart';
import '../tokens/tokens.g.dart';

/// Who sent a [GlazeChatMessage].
enum GlazeChatRole {
  /// A right-aligned accent bubble.
  user,

  /// Left-aligned plain text; the body is the app's (rich text, tool output).
  assistant,
}

/// The Fluid Functionalism ChatMessage (web `ChatMessage`,
/// src/components/chat-message.tsx, src/styles/chat-message.stylex.ts,
/// src/motion/fluid/chat-message.ts): one transcript entry.
///
/// - [GlazeChatRole.user] is a right-aligned bubble (accent mixed 55/45 into
///   the background, `shape.bg` radius); [GlazeChatRole.assistant] is flush-left
///   plain text. Both cap at [maxWidthFactor] of the width they are given.
/// - The body is free content (the web's children): [body] or [bodyBuilder],
///   in the `subtitle` text style and the foreground color. Content that grows
///   (a streamed reply) reads its own Readable; the message lays out around it.
///   Omitted, the bubble is dropped (attachment-only).
/// - The meta row (a user message's [time], then [actions]) is always laid out,
///   so it reserves its height, and fades in over 150ms while the message is
///   hovered or holds focus. On a touch platform it is always shown.
/// - The entrance (rise 8px, scale .96 → 1 about the bottom corner, fade, on the
///   `moderate` spring) plays once, when the message first mounts and
///   [entrance] is true. Pass `false` for messages already in the transcript at
///   first render. Reduced motion keeps only the fade.
///
/// Inside a [GlazeMessageScroller] a message stays mounted while it is
/// scrolled out of view, so scrolling back never replays the entrance.
///
/// Deliberately left out: the web's `files` thumbnails (give [attachments]
/// your own widgets) and layout motion for earlier messages gliding on append
/// (the scroller pins the view instead).
class GlazeChatMessage extends StatefulWidget {
  const GlazeChatMessage({
    super.key,
    required this.role,
    this.body,
    this.bodyBuilder,
    this.attachments = const [],
    this.time,
    this.actions = const [],
    this.entrance = true,
    this.author,
    this.maxWidthFactor = 0.8,
  }) : assert(body == null || bodyBuilder == null, 'Give a body or a bodyBuilder, not both.');

  final GlazeChatRole role;

  /// The message content, a widget.
  final Widget? body;

  /// The message content, built where it is laid out.
  final WidgetBuilder? bodyBuilder;

  /// Attachment widgets (thumbnails, file chips), above the bubble in a
  /// wrapping row.
  final List<Widget> attachments;

  /// The timestamp in the meta row, before the actions. User messages only;
  /// pre-format it ("Wednesday 6:08 PM").
  final String? time;

  /// Icon-only action buttons (copy, edit, regenerate) in the meta row.
  final List<Widget> actions;

  /// Whether the message plays its entrance. Read at mount.
  final bool entrance;

  /// The accessible author ("You" / "Assistant" by default).
  final String? author;

  /// The share of the available width the message may take.
  final double maxWidthFactor;

  @override
  State<GlazeChatMessage> createState() => _GlazeChatMessageState();
}

class _GlazeChatMessageState extends State<GlazeChatMessage>
    with TickerProviderStateMixin, ReactiveState<GlazeChatMessage>, AutomaticKeepAliveClientMixin {
  // Entrance progress 0 → 1; a message that skips the entrance starts at 1.
  late final GlazeMotion<double> _enter = motionDouble(widget.entrance ? 0 : 1, name: 'chat.enter');
  late final GlazeMotion<double> _meta = motionDouble(_touch ? 1 : 0, name: 'chat.meta');
  final Signal<bool> _hover = signal(false, name: 'chat.hover');
  final Signal<bool> _focus = signal(false, name: 'chat.focus');
  late final void Function() _stop;
  bool _reduced = false;

  static bool get _touch =>
      defaultTargetPlatform == TargetPlatform.iOS || defaultTargetPlatform == TargetPlatform.android;

  @override
  bool get wantKeepAlive => true;

  @override
  void initState() {
    super.initState();
    // Not a dependency: the entrance is decided once, at mount.
    _reduced = context.getInheritedWidgetOfExactType<MediaQuery>()?.data.disableAnimations ?? false;
    if (widget.entrance) _enter.animateTo(1, const GlazeTransition.spring(GlazeMotionTokens.moderate));
    _stop = watch(() => _hover.value || _focus.value, (shown, _, _) {
      if (!_touch) {
        _meta.animateTo(shown ? 1 : 0, GlazeTransition.tween(const Duration(milliseconds: 150), glazeTailwindEase));
      }
    });
  }

  @override
  void dispose() {
    _stop();
    _enter.dispose();
    _meta.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    super.build(context);
    final t = GlazeTheme.of(context);
    final w = widget;
    final user = w.role == GlazeChatRole.user;
    final hasBody = w.body != null || w.bodyBuilder != null;
    final hasMeta = (user && w.time != null) || w.actions.isNotEmpty;
    final cross = user ? CrossAxisAlignment.end : CrossAxisAlignment.start;
    final author = w.author ?? (user ? 'You' : 'Assistant');

    Widget body() {
      final content = w.body ?? w.bodyBuilder!(context);
      return DefaultTextStyle(
        style: t.text.subtitle.copyWith(color: t.colors.foreground),
        textWidthBasis: user ? TextWidthBasis.longestLine : TextWidthBasis.parent,
        child: user
            ? DecoratedBox(
                decoration: BoxDecoration(
                  // color-mix(in oklab, accent, background 45%).
                  color: Color.lerp(t.colors.accent, t.colors.background, 0.45),
                  borderRadius: BorderRadius.circular(t.shape.bg),
                ),
                child: Padding(
                  padding: EdgeInsets.symmetric(horizontal: t.size.px + 2, vertical: t.size.itemPx),
                  child: content,
                ),
              )
            : Padding(
                padding: EdgeInsets.symmetric(vertical: t.size.itemPx),
                child: content,
              ),
      );
    }

    final column = Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: cross,
      spacing: 6,
      children: [
        if (w.attachments.isNotEmpty)
          Wrap(
            spacing: 6,
            runSpacing: 6,
            alignment: user ? WrapAlignment.end : WrapAlignment.start,
            children: w.attachments,
          ),
        if (hasBody) body(),
        if (hasMeta)
          Reactive(
            builder: (context) {
              final o = _meta.value.value;
              return IgnorePointer(
                ignoring: o == 0,
                child: Opacity(
                  opacity: o,
                  child: _MetaRow(time: user ? w.time : null, actions: w.actions),
                ),
              );
            },
          ),
      ],
    );

    final origin = user ? Alignment.bottomRight : Alignment.bottomLeft;
    final entering = Reactive(
      builder: (context) {
        final p = _enter.value.value;
        return Opacity(
          opacity: p.clamp(0, 1),
          child: Transform(
            alignment: origin,
            transform: _reduced
                ? Matrix4.identity()
                : (Matrix4.translationValues(0, 8 * (1 - p), 0)..scaleByDouble(0.96 + 0.04 * p, 0.96 + 0.04 * p, 1, 1)),
            child: column,
          ),
        );
      },
    );

    return Semantics(
      container: true,
      explicitChildNodes: true,
      label: author,
      child: MouseRegion(
        onEnter: (_) => _hover.value = true,
        onExit: (_) => _hover.value = false,
        child: Focus(
          canRequestFocus: false,
          skipTraversal: true,
          onFocusChange: (f) => _focus.value = f,
          child: LayoutBuilder(
            builder: (context, constraints) => Align(
              alignment: user ? AlignmentDirectional.centerEnd : AlignmentDirectional.centerStart,
              child: ConstrainedBox(
                constraints: BoxConstraints(
                  maxWidth: constraints.maxWidth.isFinite ? constraints.maxWidth * w.maxWidthFactor : double.infinity,
                ),
                child: entering,
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _MetaRow extends StatelessWidget {
  const _MetaRow({required this.time, required this.actions});
  final String? time;
  final List<Widget> actions;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final style = t.text.caption.copyWith(
      color: t.colors.mutedForeground,
      fontFeatures: const [FontFeature.tabularFigures()],
    );
    return ConstrainedBox(
      constraints: BoxConstraints(minHeight: t.size.caption * t.size.captionLine),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 4),
        child: DefaultTextStyle(
          style: style,
          child: Row(
            mainAxisSize: MainAxisSize.min,
            spacing: 8,
            children: [
              if (time != null) Text(time!),
              if (actions.isNotEmpty) Row(mainAxisSize: MainAxisSize.min, spacing: 2, children: actions),
            ],
          ),
        ),
      ),
    );
  }
}
