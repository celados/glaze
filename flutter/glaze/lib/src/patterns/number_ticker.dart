import 'package:flutter/rendering.dart';
import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../motion/motion.dart';
import '../theme/theme.dart';

/// The web's `NumberTicker` (`patterns/effects/text-motion`, beUI
/// number-ticker): a number whose changed digits roll vertically to their new
/// value, each place on its own column of 0–9.
///
/// - Only the places whose digit changed move; the [prefix], the [suffix] and
///   non-digit characters of the formatted text (`,` `.` `-` a space) stand
///   still.
/// - Digits are tabular (every place one numeral wide), so a change never
///   shifts its neighbors.
/// - The first value shows settled (no count-up from zero); every later change
///   of [value] rolls over [duration] on the web's ease-out
///   (`cubic-bezier(.16, 1, .3, 1)`). A place that appears (999 → 1000)
///   rolls in from 0.
/// - Reduced motion switches at once.
/// - The roll is render-driven: one composited transform per place, no
///   rebuild per frame.
///
/// For numbers that land now and then (a ping's latency, a speed test, a
/// count); telemetry that changes every second should be plain text.
/// Screen readers hear the whole text once, not the columns.
class GlazeNumberTicker extends StatefulWidget {
  const GlazeNumberTicker({
    super.key,
    required this.value,
    this.format,
    this.pad,
    this.prefix = '',
    this.suffix = '',
    this.style,
    this.duration = const Duration(milliseconds: 900),
    this.semanticLabel,
  });

  /// The number (reactive).
  final Readable<num> value;

  /// Text for a value; defaults to the rounded integer. Digits in it roll,
  /// everything else stands still (`(n) => n.toStringAsFixed(1)` rolls the
  /// tenths too).
  final String Function(num value)? format;

  /// Left-pads the formatted number with zeros to this many characters.
  final int? pad;

  /// Text before and after the number (a unit: `' ms'`). Never rolls.
  final String prefix;
  final String suffix;

  /// The text style; defaults to the theme's control text in the ambient
  /// color. Tabular figures are always on.
  final TextStyle? style;

  final Duration duration;

  /// What a screen reader hears instead of the text (`'Latency 42 ms'`).
  final String? semanticLabel;

  @override
  State<GlazeNumberTicker> createState() => _GlazeNumberTickerState();
}

class _GlazeNumberTickerState extends State<GlazeNumberTicker> {
  // Past the first frame: a place that appears from now on rolls in from 0.
  bool _started = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _started = true);
  }

  String _text(num v) {
    final f = widget.format;
    final t = f != null ? f(v) : v.round().toString();
    final p = widget.pad;
    return p == null ? t : t.padLeft(p, '0');
  }

  @override
  Widget build(BuildContext context) {
    final style = widget.style;
    final prefix = widget.prefix;
    final suffix = widget.suffix;
    final t = GlazeTheme.of(context);
    final base = DefaultTextStyle.of(context).style.merge(style ?? t.text.control);
    final textStyle = base.copyWith(fontFeatures: [...?base.fontFeatures, const FontFeature.tabularFigures()]);
    return Reactive(
      builder: (context) {
        final text = _text(widget.value.value);
        final chars = text.characters.toList();
        return Semantics(
          label: widget.semanticLabel ?? '$prefix$text$suffix',
          excludeSemantics: true,
          child: Row(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.baseline,
            textBaseline: TextBaseline.alphabetic,
            children: [
              if (prefix.isNotEmpty) Text(prefix, style: textStyle),
              for (var i = 0; i < chars.length; i++)
                _isDigit(chars[i])
                    // Keyed by place from the right: the ones stay the ones
                    // when the number grows a digit.
                    ? _Place(
                        key: ValueKey(chars.length - 1 - i),
                        digit: int.parse(chars[i]),
                        style: textStyle,
                        duration: widget.duration,
                        rollIn: _started,
                      )
                    : Text(chars[i], style: textStyle),
              if (suffix.isNotEmpty) Text(suffix, style: textStyle),
            ],
          ),
        );
      },
    );
  }
}

bool _isDigit(String c) => c.length == 1 && c.codeUnitAt(0) >= 0x30 && c.codeUnitAt(0) <= 0x39;

/// The web's `easeOut` preset (`patterns/shared/presets.ts`).
const _easeOut = Cubic(0.16, 1, 0.3, 1);

/// One place: a clip one numeral high over a column of 0–9, moved by a
/// composited translate.
class _Place extends StatefulWidget {
  const _Place({super.key, required this.digit, required this.style, required this.duration, required this.rollIn});
  final int digit;
  final bool rollIn;
  final TextStyle style;
  final Duration duration;

  @override
  State<_Place> createState() => _PlaceState();
}

class _PlaceState extends State<_Place> with TickerProviderStateMixin, ReactiveState<_Place> {
  late final WidgetInput<int> _digit = input(widget.digit, name: 'numberTicker.digit');
  // A place present at mount shows its digit; one that appears later (the
  // number grew) rolls in from 0, as on the web.
  late final GlazeMotion<double> _at = motionDouble(
    widget.rollIn ? 0 : widget.digit.toDouble(),
    name: 'numberTicker.at',
  );
  // The numeral's box, from the style alone: known before the first frame.
  late final WidgetInput<_Metrics> _metrics = input(_Metrics.of(widget.style), name: 'numberTicker.metrics');
  late final Computed<Offset> _offset = computed(
    () => Offset(0, -_at.value.value * _metrics.readable.value.height),
    name: 'numberTicker.offset',
  );
  bool _reduced = false;

  @override
  void initState() {
    super.initState();
    // The first apply (after the frame) rolls a place that appeared; later
    // ones follow the digit.
    watch(() => _digit.readable.value, (d, previous, _) {
      if (previous == null && _at.value.peek() == d) return;
      _at.animateTo(d.toDouble(), GlazeTransition.tween(widget.duration, _easeOut), reduced: _reduced);
    });
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _reduced = glazeReducedMotion(context);
  }

  @override
  void didUpdateWidget(_Place old) {
    super.didUpdateWidget(old);
    _digit.sync(widget.digit);
    if (old.style != widget.style) _metrics.sync(_Metrics.of(widget.style));
  }

  @override
  void dispose() {
    _at.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final m = _metrics.readable.peek();
    final h = m.height;
    final w = m.width;
    final baseline = m.baseline;
    return _Baseline(
      baseline: baseline,
      child: SizedBox(
        width: w,
        height: h,
        child: ClipRect(
          child: OverflowBox(
            alignment: Alignment.topCenter,
            minHeight: h * 10,
            maxHeight: h * 10,
            child: ReactiveTransform.translate(
              offset: _offset,
              child: Column(
                children: [
                  for (var d = 0; d < 10; d++)
                    SizedBox(
                      height: h,
                      child: Center(child: Text('$d', style: widget.style)),
                    ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// Reports [baseline] as the box's alphabetic baseline, so a place lines up
/// with the prefix and suffix text in a baseline row.
class _Baseline extends SingleChildRenderObjectWidget {
  const _Baseline({required this.baseline, required super.child});
  final double baseline;

  @override
  RenderObject createRenderObject(BuildContext context) => _RenderBaseline(baseline);

  @override
  void updateRenderObject(BuildContext context, _RenderBaseline r) => r.baseline = baseline;
}

class _RenderBaseline extends RenderProxyBox {
  _RenderBaseline(this._baseline);
  double _baseline;
  set baseline(double v) {
    if (v == _baseline) return;
    _baseline = v;
    markNeedsLayout();
  }

  @override
  double? computeDistanceToActualBaseline(TextBaseline baseline) => _baseline;
}

/// A numeral's box in a style: width, line height and baseline.
final class _Metrics {
  const _Metrics(this.width, this.height, this.baseline);

  factory _Metrics.of(TextStyle style) {
    final painter = TextPainter(
      text: TextSpan(text: '0', style: style),
      textDirection: TextDirection.ltr,
    )..layout();
    final m = _Metrics(painter.width, painter.height, painter.computeDistanceToActualBaseline(TextBaseline.alphabetic));
    painter.dispose();
    return m;
  }

  final double width;
  final double height;
  final double baseline;

  @override
  bool operator ==(Object other) =>
      other is _Metrics && other.width == width && other.height == height && other.baseline == baseline;

  @override
  int get hashCode => Object.hash(width, height, baseline);
}
