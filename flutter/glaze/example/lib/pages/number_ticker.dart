import 'package:flutter/widgets.dart';
import 'package:glaze/glaze.dart';
import 'package:glaze/patterns.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../layout.dart';

/// The number ticker gallery page: a latency readout and a speed-test result
/// whose changed digits roll; the units stand still.
class NumberTickerPage extends StatefulWidget {
  const NumberTickerPage({super.key});

  @override
  State<NumberTickerPage> createState() => _NumberTickerPageState();
}

class _NumberTickerPageState extends State<NumberTickerPage> with ReactiveState<NumberTickerPage> {
  late final Signal<num> _ping = signal<num>(42, name: 'gallery.ping');
  late final Signal<num> _speed = signal<num>(87.4, name: 'gallery.speed');
  var _i = 0;

  static const _pings = [42, 47, 38, 112, 9, 1024, 41];
  static const _speeds = [87.4, 92.1, 412.8, 6.3, 88.0];

  @override
  Widget build(BuildContext context) {
    final big = context.glaze.text.title.copyWith(fontSize: 32);
    return GalleryPage(
      intro:
          'Only the digits that changed roll; the unit, the decimal point and the places that stay stand still. '
          'The first value shows settled; reduced motion switches at once.',
      children: [
        Section('Readouts', [
          Case('Latency', GlazeNumberTicker(value: _ping, suffix: ' ms'), half: true),
          Case(
            'Speed test, one decimal',
            GlazeNumberTicker(value: _speed, format: (n) => n.toStringAsFixed(1), suffix: ' Mbps', style: big),
            half: true,
          ),
          Case(
            'Next value',
            GlazeButton(
              label: 'Next',
              onPressed: () {
                _i++;
                _ping.value = _pings[_i % _pings.length];
                _speed.value = _speeds[_i % _speeds.length];
              },
            ),
            description: 'Steps both readouts to their next sample.',
          ),
        ]),
      ],
    );
  }
}
