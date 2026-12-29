import 'package:flutter/rendering.dart';
import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../icons/icon.dart';
import '../theme/text.dart';
import '../theme/theme.dart';

/// Where an event stands (the web's `status`: `complete`, `current`,
/// `upcoming`; [failed] is a Glaze extension for History pages).
enum GlazeTimelineStatus {
  /// No status: a plain dot, for a feed of events that already happened.
  none,

  /// Done: a solid accent marker with a tick, and an accent connector.
  complete,

  /// The step in progress: an accent ring, semibold title.
  current,

  /// Not reached yet: a hollow marker, muted title.
  upcoming,

  /// It went wrong: a solid danger marker with a cross.
  failed,
}

/// Builds an event's trailing content (an action such as "Revert").
typedef GlazeTimelineSlotBuilder = Widget Function(BuildContext context);

/// One event of a [GlazeTimeline] (web `TimelineItem`,
/// src/components/timeline.tsx): a marker, the connector to the next event,
/// a title, a time and a description.
@immutable
final class GlazeTimelineItem {
  const GlazeTimelineItem({
    required this.label,
    this.id,
    this.time,
    this.description,
    this.status,
    this.icon,
    this.trailing,
  });

  /// The event's name; it names the list item.
  final String label;

  /// Identifies the event across list changes (keeps its widgets); default its
  /// position.
  final Object? id;

  /// When it happened, as shown ("2:32 PM"); muted, under the title.
  final String? time;

  /// More about the event, muted; it describes the list item.
  final String? description;

  /// Live status (null: [GlazeTimelineStatus.none]). Changing it repaints
  /// the marker, the connector and the title only.
  final Readable<GlazeTimelineStatus>? status;

  /// A glyph in the marker in place of the tick (complete) or cross (failed).
  final GlazeIconData? icon;

  /// An action at the end of the title line (the web withholds free content
  /// from the styled layer; an app's Changes page needs a Revert button). The
  /// line grows to the slot: keep it compact (a small ghost button), and
  /// give it its own semantics.
  final GlazeTimelineSlotBuilder? trailing;
}

/// A vertical list of events, or the steps of a process (web `Timeline`,
/// src/components/timeline.tsx, src/styles/timeline.stylex.ts). Name it with
/// [semanticLabel]. The accent of complete and current events is the
/// region's brand.
///
/// Events are not focus stops: the web's roving arrows are not ported (a
/// timeline has nothing to act on; a [GlazeTimelineItem.trailing] action is
/// focusable itself). The current event is announced as selected.
class GlazeTimeline extends StatelessWidget {
  const GlazeTimeline({super.key, required this.items, this.semanticLabel});

  final List<GlazeTimelineItem> items;
  final String? semanticLabel;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      container: true,
      explicitChildNodes: true,
      role: SemanticsRole.list,
      label: semanticLabel,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        children: [
          for (var i = 0; i < items.length; i++)
            _Event(key: ValueKey(items[i].id ?? i), item: items[i], last: i == items.length - 1),
        ],
      ),
    );
  }
}

const double _marker = 20;
const double _gap = 16;
const double _columnGap = 12;

String _statusName(GlazeTimelineStatus s) => switch (s) {
  GlazeTimelineStatus.none => '',
  GlazeTimelineStatus.complete => 'Complete',
  GlazeTimelineStatus.current => 'Current',
  GlazeTimelineStatus.upcoming => 'Upcoming',
  GlazeTimelineStatus.failed => 'Failed',
};

class _Event extends StatelessWidget {
  const _Event({super.key, required this.item, required this.last});
  final GlazeTimelineItem item;
  final bool last;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final status = item.status ?? _none;

    final title = ConstrainedBox(
      constraints: const BoxConstraints(minHeight: _marker),
      child: Align(
        alignment: AlignmentDirectional.centerStart,
        child: Reactive(
          builder: (context) {
            final s = status.value;
            return Text(
              item.label,
              style: t.text.control
                  .copyWith(color: s == GlazeTimelineStatus.upcoming ? t.colors.mutedForeground : t.colors.foreground)
                  .weight(s == GlazeTimelineStatus.current ? GlazeWeight.semibold : GlazeWeight.normal),
            );
          },
        ),
      ),
    );

    final hasText = item.time != null || item.description != null;
    final details = hasText
        ? ExcludeSemantics(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              spacing: 2,
              children: [
                if (item.time != null)
                  Text(item.time!, style: t.text.caption.copyWith(color: t.colors.mutedForeground)),
                if (item.description != null)
                  Text(item.description!, style: t.text.control.copyWith(color: t.colors.mutedForeground)),
              ],
            ),
          )
        : null;

    // Two columns: the marker with the connector running down to the next
    // event, and the title line over the details (a wrapped title keeps the
    // line beside it).
    final body = IntrinsicHeight(
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: _columnGap,
        children: [
          SizedBox(
            width: _marker,
            child: Column(
              children: [
                _Marker(status: status, theme: t, icon: item.icon),
                Expanded(child: last ? const SizedBox.shrink() : ReactivePaint(painter: _ConnectorPainter(status, t))),
              ],
            ),
          ),
          Expanded(
            child: Padding(
              padding: EdgeInsets.only(bottom: last ? 0 : _gap),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    spacing: _columnGap,
                    children: [
                      Expanded(child: ExcludeSemantics(child: title)),
                      // An action is taller than the title line: it
                      // overflows the line's height instead of growing it,
                      // so the time stays tucked under the title.
                      if (item.trailing != null) _LineHeight(height: _marker, child: item.trailing!(context)),
                    ],
                  ),
                  if (details != null) Padding(padding: const EdgeInsets.only(top: 2), child: details),
                ],
              ),
            ),
          ),
        ],
      ),
    );

    return Reactive(
      builder: (context) {
        final s = status.value;
        final value = [if (item.time != null) item.time!, if (s != GlazeTimelineStatus.none) _statusName(s)].join(', ');
        return Semantics(
          container: true,
          explicitChildNodes: true,
          role: SemanticsRole.listItem,
          label: item.label,
          value: value.isEmpty ? null : value,
          hint: item.description,
          selected: s == GlazeTimelineStatus.current,
          child: body,
        );
      },
    );
  }
}

/// The accent of complete and current events: the brand's control fill (a
/// state mark, not a labelled fill, so it is ink under `signage`).
Color _accent(GlazeThemeData t) => t.brand.controlOn;

class _Marker extends StatelessWidget {
  const _Marker({required this.status, required this.theme, required this.icon});
  final Readable<GlazeTimelineStatus> status;
  final GlazeThemeData theme;
  final GlazeIconData? icon;

  @override
  Widget build(BuildContext context) {
    return SizedBox.square(
      dimension: _marker,
      child: ReactivePaint(
        painter: _MarkerPainter(status, theme),
        child: Center(
          child: Reactive(
            builder: (context) {
              final s = status.value;
              final data = switch (s) {
                GlazeTimelineStatus.complete => icon ?? iconCheck,
                GlazeTimelineStatus.failed => icon ?? iconX,
                _ => icon,
              };
              if (data == null) return const SizedBox.shrink();
              final c = switch (s) {
                GlazeTimelineStatus.complete || GlazeTimelineStatus.failed => theme.colors.background,
                GlazeTimelineStatus.current => _accent(theme),
                _ => theme.colors.mutedForeground,
              };
              return GlazeIcon(data, size: 12, color: c, strokeWidth: 2.5);
            },
          ),
        ),
      ),
    );
  }
}

class _MarkerPainter extends ReactivePainter {
  _MarkerPainter(this.status, this.theme);
  final Readable<GlazeTimelineStatus> status;
  final GlazeThemeData theme;

  @override
  void paint(Canvas canvas, Size size) {
    final s = status.value;
    final c = theme.colors;
    final accent = _accent(theme);
    final (Color border, Color fill, double width) = switch (s) {
      GlazeTimelineStatus.none => (c.borderStrong, c.background, 1.5),
      GlazeTimelineStatus.complete => (accent, accent, 1.5),
      GlazeTimelineStatus.current => (accent, c.background, 2.0),
      GlazeTimelineStatus.upcoming => (c.border, c.background, 1.5),
      GlazeTimelineStatus.failed => (theme.danger.primary, theme.danger.primary, 1.5),
    };
    final center = size.center(Offset.zero);
    final r = size.shortestSide / 2;
    canvas
      ..drawCircle(
        center,
        r,
        Paint()
          ..color = fill
          ..isAntiAlias = true,
      )
      ..drawCircle(
        center,
        r - width / 2,
        Paint()
          ..color = border
          ..style = PaintingStyle.stroke
          ..strokeWidth = width
          ..isAntiAlias = true,
      );
  }
}

/// The line from a marker to the next one: 1.5px, 2px short of each marker,
/// the accent after a complete event, the border color otherwise.
class _ConnectorPainter extends ReactivePainter {
  _ConnectorPainter(this.status, this.theme);
  final Readable<GlazeTimelineStatus> status;
  final GlazeThemeData theme;

  @override
  void paint(Canvas canvas, Size size) {
    final done = status.value == GlazeTimelineStatus.complete;
    final top = 2.0;
    final bottom = size.height - 2;
    if (bottom - top < 8) return;
    final rect = Rect.fromLTRB(size.width / 2 - 0.75, top, size.width / 2 + 0.75, bottom);
    canvas.drawRRect(
      RRect.fromRectAndRadius(rect, const Radius.circular(0.75)),
      Paint()
        ..color = done ? _accent(theme) : theme.colors.border
        ..isAntiAlias = true,
    );
  }
}

/// Sizes to [height] and its child's width, centering a taller child over
/// the line. The part outside the line paints but takes no presses (Flutter
/// hit-tests within each ancestor's bounds): the action's center band does.
class _LineHeight extends SingleChildRenderObjectWidget {
  const _LineHeight({required this.height, required super.child});
  final double height;
  @override
  RenderObject createRenderObject(BuildContext context) => _RenderLineHeight(height);
  @override
  void updateRenderObject(BuildContext context, _RenderLineHeight r) => r.height = height;
}

class _RenderLineHeight extends RenderShiftedBox {
  _RenderLineHeight(this._height) : super(null);
  double _height;
  set height(double v) {
    if (v == _height) return;
    _height = v;
    markNeedsLayout();
  }

  @override
  void performLayout() {
    final c = child;
    if (c == null) {
      size = constraints.constrain(Size(0, _height));
      return;
    }
    c.layout(BoxConstraints(maxWidth: constraints.maxWidth), parentUsesSize: true);
    size = constraints.constrain(Size(c.size.width, _height));
    (c.parentData! as BoxParentData).offset = Offset(0, (size.height - c.size.height) / 2);
  }

  @override
  double computeMinIntrinsicHeight(double width) => _height;
  @override
  double computeMaxIntrinsicHeight(double width) => _height;
}

final Readable<GlazeTimelineStatus> _none = Readable.constant(GlazeTimelineStatus.none, name: 'glaze.timeline.none');
