import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';

import '../foundation/surface.dart';
import '../theme/text.dart';
import '../theme/theme.dart';
import 'hover.dart';

/// One datum row inside [GlazeChartTooltip].
typedef GlazeChartTooltipRow = ({String? label, String value, Color? color});

/// Glaze-themed floating chart tooltip surface (`--chart-tooltip-*`,
/// `shape.item`, elevation shadow 3).
class GlazeChartTooltip extends StatelessWidget {
  const GlazeChartTooltip({super.key, required this.title, required this.rows});

  final String title;
  final List<GlazeChartTooltipRow> rows;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final titleStyle = t.text.footnote.copyWith(color: t.charts.tooltipMuted);
    final labelStyle = t.text.caption.copyWith(color: t.charts.tooltipMuted);
    final valueStyle = t.text.caption
        .weight(GlazeWeight.semibold)
        .copyWith(color: t.charts.tooltipForeground, fontFeatures: const [FontFeature.tabularFigures()]);
    return GlazeSurface(
      color: t.charts.tooltipBackground,
      shadow: 3,
      radius: t.shape.item,
      padding: EdgeInsets.symmetric(horizontal: t.spacing.space2, vertical: t.spacing.space1 + 2),
      child: IntrinsicWidth(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          spacing: 2,
          children: [
            Text(title, maxLines: 1, overflow: TextOverflow.clip, style: titleStyle),
            for (final row in rows)
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                spacing: 10,
                children: [
                  if (row.color != null || row.label != null)
                    Row(
                      mainAxisSize: MainAxisSize.min,
                      spacing: 6,
                      children: [
                        if (row.color != null)
                          DecoratedBox(
                            decoration: BoxDecoration(color: row.color, shape: BoxShape.circle),
                            child: const SizedBox.square(dimension: 6),
                          ),
                        if (row.label != null)
                          Text(row.label!, maxLines: 1, overflow: TextOverflow.clip, style: labelStyle),
                      ],
                    ),
                  Text(row.value, maxLines: 1, overflow: TextOverflow.clip, style: valueStyle),
                ],
              ),
          ],
        ),
      ),
    );
  }
}

/// Positions a floating chart tooltip with [placeTooltip] driven by spring controllers.
class ChartTooltipLayout extends SingleChildLayoutDelegate {
  ChartTooltipLayout(this.x, this.y, Listenable motion) : super(relayout: motion);

  final ValueListenable<double> x;
  final ValueListenable<double> y;

  @override
  BoxConstraints getConstraintsForChild(BoxConstraints constraints) => constraints.loosen();

  @override
  Offset getPositionForChild(Size size, Size childSize) => placeTooltip(Offset(x.value, y.value), childSize, size);

  @override
  bool shouldRelayout(ChartTooltipLayout oldDelegate) => x != oldDelegate.x || y != oldDelegate.y;
}
