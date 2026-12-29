import 'package:flutter/widgets.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../layout.dart';

const _long =
    'The search returned nine files. Two matter: the pressable, which owns focus, hover and the keys, and the theme, '
    'whose size ladder every row reads. The rest are tests and generated tokens, which this change does not touch, '
    'so they are left out of the summary.';

/// The ThinkingSteps gallery page: every status, collapsed and expanded, a
/// long detail, and a live run that adds steps and advances them.
class ThinkingStepsPage extends StatefulWidget {
  const ThinkingStepsPage({super.key});
  @override
  State<ThinkingStepsPage> createState() => _ThinkingStepsPageState();
}

class _ThinkingStepsPageState extends State<ThinkingStepsPage> with ReactiveState<ThinkingStepsPage> {
  // Static: one of each status.
  final _statuses = Readable.constant([
    GlazeThinkingStep(id: 'complete', label: 'Read the request', description: 'Two files and a question.'),
    GlazeThinkingStep(
      id: 'active',
      label: 'Searching the codebase',
      status: Readable.constant(GlazeThinkingStatus.active),
    ),
    GlazeThinkingStep(
      id: 'pending',
      label: 'Write the summary',
      status: Readable.constant(GlazeThinkingStatus.pending),
    ),
  ]);

  final _collapsedOpen = signal(false, name: 'gallery.thinking.collapsed');
  final _expandedOpen = signal(true, name: 'gallery.thinking.expanded');

  final _detail = Readable.constant([
    GlazeThinkingStep(
      id: 'read',
      label: 'Read the request',
      description: 'Two files and a question.',
      icon: iconSearch,
      details: const GlazeThinkingDetails(
        summary: 'Looked at 3 files',
        lines: ['lib/src/foundation/interaction.dart', 'lib/src/theme/theme.dart', 'lib/src/components/switch.dart'],
      ),
    ),
    GlazeThinkingStep(id: 'long', label: 'Searched the codebase', description: _long, icon: iconSearch),
  ]);

  // The live run: one tick every 900ms adds a step or finishes one.
  final _tick = Pulse.every(const Duration(milliseconds: 900));
  final _live = signal<List<GlazeThinkingStep>>([], name: 'gallery.thinking.live');
  final _liveOpen = signal(true, name: 'gallery.thinking.liveOpen');
  final _liveLabel = signal('Thinking', name: 'gallery.thinking.liveLabel');
  final _running = signal(true, name: 'gallery.thinking.running');
  final _liveStatus = <Signal<GlazeThinkingStatus>>[];

  static const _script = [
    ('Reading the request', null),
    ('Searching the codebase', 'Looking for the pressable and the theme.'),
    ('Reading the matches', 'Nine files; two matter.'),
    ('Drafting the change', null),
    ('Running the tests', 'flutter test, 42 passing.'),
  ];

  @override
  void initState() {
    super.initState();
    watch(() => (_tick.value, _running.value), (v, _, _) {
      if (!mounted || !v.$2) return;
      _advance();
    });
  }

  void _advance() {
    final n = _liveStatus.length;
    // Finish the current step, then start the next; after the last, collapse.
    if (n > 0 && _liveStatus[n - 1].peek() == GlazeThinkingStatus.active) {
      _liveStatus[n - 1].value = GlazeThinkingStatus.complete;
    }
    if (n < _script.length) {
      final s = signal(GlazeThinkingStatus.active, name: 'gallery.thinking.status$n');
      _liveStatus.add(s);
      final (label, description) = _script[n];
      _live.value = [
        ..._live.peek(),
        GlazeThinkingStep(id: 'live$n', label: label, description: description, status: s),
      ];
    } else if (_liveOpen.peek()) {
      _liveLabel.value = 'Thought for ${_script.length * 2} seconds';
      _liveOpen.value = false;
      _running.value = false;
    }
  }

  void _restart() {
    _liveStatus.clear();
    _live.value = [];
    _liveLabel.value = 'Thinking';
    _liveOpen.value = true;
    _running.value = true;
  }

  @override
  Widget build(BuildContext context) => GalleryPage(
    intro: 'The agent\'s reasoning as a list of steps that collapses into a one-line summary.',
    children: [
      Section('Statuses', [
        Case(
          'Every status',
          GlazeThinkingSteps(steps: _statuses, semanticLabel: 'Statuses'),
          description: 'Complete, active (shimmering), pending (not drawn yet).',
        ),
        Case(
          'Collapsed',
          GlazeThinkingSteps(
            steps: _statuses,
            open: _collapsedOpen,
            onOpenChange: (v, _) => _collapsedOpen.value = v,
            label: Readable.constant('Thought for 12 seconds'),
          ),
          description: 'The summary line; click or Space/Enter on the header.',
        ),
        Case(
          'Expanded',
          GlazeThinkingSteps(steps: _statuses, open: _expandedOpen, onOpenChange: (v, _) => _expandedOpen.value = v),
        ),
        Case(
          'Icons and detail',
          GlazeThinkingSteps(steps: _detail),
          description: 'A nested disclosure and a long description.',
        ),
      ]),
      Section('Live', [
        Case(
          'Streaming run',
          DemoColumn(
            spacing: context.glaze.spacing.space2,
            children: [
              GlazeThinkingSteps(
                steps: _live,
                open: _liveOpen,
                onOpenChange: (v, _) => _liveOpen.value = v,
                label: _liveLabel,
                semanticLabel: 'Agent reasoning',
              ),
              GlazeButton(label: 'Restart', variant: GlazeButtonVariant.ghost, onPressed: _restart),
            ],
          ),
          description: 'Steps arrive, the current one shimmers, the run collapses into a summary.',
        ),
      ]),
    ],
  );
}
