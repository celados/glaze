import 'package:flutter/widgets.dart';
import 'package:glaze/glaze.dart';
import 'package:glaze/patterns.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../layout.dart';

/// The desktop shell's kit: the `signage` brand, an inspector drawer beside a
/// list, a demoted page under it, dialogs with a reason and a third answer,
/// free-content dialogs, icon tooltips, a context menu and a collapsible
/// sidebar.
class DesktopPage extends StatelessWidget {
  const DesktopPage({super.key});

  @override
  Widget build(BuildContext context) => const GalleryPage(
    intro:
        'What a desktop window composes: one brand fill per screen, a non-modal inspector, modal answers, '
        'tooltips on glyph buttons, right-click menus and a sidebar that collapses.',
    children: [
      Section('Signage brand', [
        Case(
          'Ink controls, one yellow',
          _Signage(),
          description: 'Switch, radio, tabs and focus are ink; only the labelled primary fill is yellow.',
        ),
      ]),
      Section('Inspector', [
        Case(
          'Rows and a drawer in place',
          _Inspector(),
          description:
              'Press a row: the drawer opens without a scrim and keeps focus on the list; another row swaps '
              'it (cross-fade), the same row closes it. "Wider" springs it to 420. The page\'s primary gives '
              'its yellow up while the drawer is open.',
          bare: true,
        ),
      ]),
      Section('Dialogs', [
        Case('Reason and a third answer', _ReasonDialog(), half: true),
        Case('Free content', _ContentDialog(), half: true),
      ]),
      Section('Tooltips and context menu', [
        Case('Glyph buttons', _Tooltips(), description: 'Rest the pointer or Tab to a button.', half: true),
        Case('Right click', _Context(), description: 'Secondary click the row.', half: true),
      ]),
      Section('Sidebar', [
        Case('Collapsed', _Collapsible(), description: 'The toggle slides the sidebar out.', bare: true),
      ]),
    ],
  );
}

class _Signage extends StatelessWidget {
  const _Signage();

  @override
  Widget build(BuildContext context) {
    final base = context.glaze;
    return GlazeTheme(
      data: base.copyWith(brand: GlazeBrandName.signage),
      child: Builder(
        builder: (context) => ColoredBox(
          color: context.glaze.colors.background,
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Wrap(
              spacing: 24,
              runSpacing: 16,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: [
                const GlazeSwitch(defaultChecked: true, label: 'Launch at login'),
                const GlazeRadioGroup<String>(
                  items: [
                    GlazeRadio(value: 'auto', label: 'Automatic'),
                    GlazeRadio(value: 'manual', label: 'Manual'),
                  ],
                  defaultValue: 'auto',
                ),
                SizedBox(
                  width: 200,
                  child: GlazeTabs<String>(
                    variant: GlazeTabsVariant.underline,
                    defaultValue: 'nodes',
                    items: const [
                      GlazeTab(value: 'now', label: 'Now'),
                      GlazeTab(value: 'nodes', label: 'Nodes'),
                    ],
                    panel: (context, _) => const SizedBox.shrink(),
                  ),
                ),
                GlazeButton(label: 'Approve', onPressed: () {}),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _Inspector extends StatefulWidget {
  const _Inspector();
  @override
  State<_Inspector> createState() => _InspectorState();
}

class _InspectorState extends State<_Inspector> {
  static const _rows = ['Tokyo 03', 'Osaka 01', 'Singapore 02', 'Seoul 05'];
  final _open = signal(false, name: 'gallery.inspector.open');
  final _row = signal(_rows.first, name: 'gallery.inspector.row');
  final _wide = signal(false, name: 'gallery.inspector.wide');
  final _focus = [for (final r in _rows) FocusNode(debugLabel: r)];

  void _press(String row) {
    if (_open.value && _row.value == row) {
      _open.value = false;
    } else {
      _row.value = row;
      _open.value = true;
    }
  }

  @override
  void dispose() {
    for (final f in _focus) {
      f.dispose();
    }
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 360,
      child: Stack(
        children: [
          Positioned.fill(
            child: Reactive(
              builder: (context) => GlazeButtonScope(
                demotePrimary: _open.value,
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    spacing: 8,
                    children: [
                      GlazeButton(label: 'Quick test', onPressed: () {}),
                      for (var i = 0; i < _rows.length; i++)
                        GlazeButton(
                          label: _rows[i],
                          variant: GlazeButtonVariant.ghost,
                          focusNode: _focus[i],
                          onPressed: () => _press(_rows[i]),
                        ),
                    ],
                  ),
                ),
              ),
            ),
          ),
          Positioned.fill(
            child: Reactive(
              builder: (context) {
                final row = _row.value;
                return GlazeDrawer(
                  open: _open,
                  onOpenChange: (v, _) => _open.value = v,
                  side: GlazeDrawerSide.right,
                  modal: false,
                  closeOnOutsidePress: false,
                  initialFocus: SheetInitialFocus.none,
                  returnFocus: _focus[_rows.indexOf(row)],
                  size: _wide.value ? 420 : 320,
                  showClose: true,
                  title: row,
                  description: 'Hong Kong relay · 42 ms',
                  contentKey: row,
                  content: (context) => Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    spacing: 8,
                    children: [
                      Text('Last probed 2 min ago', style: context.glaze.text.control),
                      GlazeButton(
                        label: 'Wider',
                        variant: GlazeButtonVariant.secondary,
                        onPressed: () => _wide.value = !_wide.value,
                      ),
                      const Spacer(),
                      GlazeButton(label: 'Use this node', onPressed: () {}),
                    ],
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}

class _ReasonDialog extends StatefulWidget {
  const _ReasonDialog();
  @override
  State<_ReasonDialog> createState() => _ReasonDialogState();
}

class _ReasonDialogState extends State<_ReasonDialog> {
  final _open = signal(false, name: 'gallery.reason.open');
  final _offline = signal(true, name: 'gallery.reason.offline');
  late final _reason = computed(() => _offline.value ? 'Connect to the internet first' : null);

  @override
  Widget build(BuildContext context) => Row(
    spacing: 12,
    children: [
      GlazeButton(label: 'Sign out…', variant: GlazeButtonVariant.tertiary, onPressed: () => _open.value = true),
      GlazeSwitch(label: 'Offline', checked: _offline, onCheckedChange: (v, _) => _offline.value = v),
      GlazeAlertDialog(
        open: _open,
        onOpenChange: (v, _) => _open.value = v,
        title: 'Sign out?',
        description: '3 changes have not synced and would be lost.',
        confirmLabel: 'Sync first',
        confirmDisabledReason: _reason,
        secondaryAction: GlazeDialogAction(label: 'Sign out anyway', destructive: true, onPressed: () {}),
      ),
    ],
  );
}

class _ContentDialog extends StatefulWidget {
  const _ContentDialog();
  @override
  State<_ContentDialog> createState() => _ContentDialogState();
}

class _ContentDialogState extends State<_ContentDialog> {
  final _open = signal(false, name: 'gallery.content.open');

  @override
  Widget build(BuildContext context) => Row(
    children: [
      GlazeButton(
        label: 'Show recovery key',
        variant: GlazeButtonVariant.tertiary,
        onPressed: () => _open.value = true,
      ),
      GlazeDialog(
        open: _open,
        onOpenChange: (v, _) => _open.value = v,
        title: 'Your recovery key',
        description: 'Shown once. Store it somewhere safe.',
        showClose: true,
        width: 480,
        content: (context) => Text('ABCD-EFGH-IJKL\nMNOP-QRST-UVWX', style: context.glaze.text.control),
        footer: (context) => Row(
          mainAxisSize: MainAxisSize.min,
          spacing: 8,
          children: [
            GlazeButton(label: 'Copy', variant: GlazeButtonVariant.secondary, onPressed: () {}),
            GlazeButton(label: 'I saved it', onPressed: () => GlazeDialog.of(context).close()),
          ],
        ),
      ),
    ],
  );
}

class _Tooltips extends StatelessWidget {
  const _Tooltips();

  @override
  Widget build(BuildContext context) => Row(
    spacing: 4,
    children: [
      GlazeButton.icon(icon: iconPanelLeft, semanticLabel: 'Show sidebar', shortcut: '⌃⌘S', onPressed: () {}),
      GlazeButton.icon(icon: iconSearch, semanticLabel: 'Search', shortcut: '⌘F', onPressed: () {}),
      GlazeButton.icon(icon: iconRefreshCw, semanticLabel: 'Quick test', onPressed: () {}),
      const SizedBox(width: 12),
      const GlazeTooltip(label: 'Probed 2 min ago over the relay', child: Text('42 ms')),
    ],
  );
}

class _Context extends StatefulWidget {
  const _Context();
  @override
  State<_Context> createState() => _ContextState();
}

class _ContextState extends State<_Context> {
  final _last = signal('none yet', name: 'gallery.context.last');

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    spacing: 8,
    children: [
      GlazeContextMenu(
        items: [
          GlazeMenuItem(label: 'Copy address', shortcut: '⌘C', onSelect: () => _last.value = 'Copy address'),
          GlazeMenuItem(label: 'Probe again', onSelect: () => _last.value = 'Probe again'),
          const GlazeMenuSeparator(),
          GlazeMenuItem(label: 'Remove', destructive: true, onSelect: () => _last.value = 'Remove'),
        ],
        child: GlazeButton(label: 'Tokyo 03 · 42 ms', variant: GlazeButtonVariant.tertiary, onPressed: () {}),
      ),
      Reactive(builder: (context) => Text('Last: ${_last.value}')),
    ],
  );
}

class _Collapsible extends StatefulWidget {
  const _Collapsible();
  @override
  State<_Collapsible> createState() => _CollapsibleState();
}

class _CollapsibleState extends State<_Collapsible> {
  final _collapsed = signal(false, name: 'gallery.sidebar.collapsed');

  @override
  Widget build(BuildContext context) => SizedBox(
    height: 220,
    child: GlazeSidebarLayout(
      collapsed: _collapsed,
      width: 200,
      header: const Padding(padding: EdgeInsets.all(12), child: Text('Waytap')),
      body: const Padding(padding: EdgeInsets.all(12), child: Text('Now\nNodes\nHistory')),
      content: Padding(
        padding: const EdgeInsets.all(12),
        child: Align(
          alignment: Alignment.topLeft,
          child: Reactive(
            builder: (context) => GlazeButton.icon(
              icon: iconPanelLeft,
              semanticLabel: _collapsed.value ? 'Show sidebar' : 'Hide sidebar',
              shortcut: '⌃⌘S',
              onPressed: () => _collapsed.value = !_collapsed.value,
            ),
          ),
        ),
      ),
    ),
  );
}
