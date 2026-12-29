import 'package:flutter/widgets.dart';
import 'package:glaze/glaze.dart';
import 'package:glaze/patterns.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../layout.dart';
import '../sample_avatar.dart';

/// The composed panel's size: a sidebar's width and a height that holds the
/// three zones with a little room between them.
const double _kPanelWidth = 260;
const double _kPanelHeight = 520;

/// The sidebar parts: a composed panel (workspace switcher on top, groups of
/// rows in the middle, the account row pinned at the bottom) and each part on
/// its own.
class SidebarPage extends StatefulWidget {
  const SidebarPage({super.key});
  @override
  State<SidebarPage> createState() => _SidebarPageState();
}

class _SidebarPageState extends State<SidebarPage> {
  final _lastAction = signal('none yet', name: 'gallery.sidebar.lastAction');

  @override
  Widget build(BuildContext context) {
    final t = context.glaze;
    return GalleryPage(
      intro: 'The parts of a sidebar: workspace switcher, group labels, rows in three sizes, and the account row.',
      children: [
        Section('Composed panel', [
          Case(
            'Switcher on top, rows in the middle, account row at the bottom',
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: t.spacing.space4,
              children: [
                _SidebarPanel(onCreateWorkspace: () => _lastAction.value = 'New workspace'),
                Expanded(
                  child: DemoColumn(
                    spacing: t.spacing.space2,
                    children: [
                      const Note('Open the switcher or the account row: their menus are overlays.'),
                      Reactive(builder: (context) => Note('Last action: ${_lastAction.value}')),
                    ],
                  ),
                ),
              ],
            ),
            bare: true,
          ),
        ]),
        Section('Parts', [
          const Case(
            'Workspace switcher',
            WorkspaceSwitcher(),
            description: 'A row trigger; tile-led radio rows with a tick, then a plain action.',
            half: true,
          ),
          const Case(
            'Account row',
            AccountRow(),
            description: 'A lg row with avatar, name, plan and chevrons; its menu opens upward.',
            half: true,
          ),
          Case('Rows', const _SampleRows(), description: 'Group label; sm, md and lg; active; disabled.'),
        ]),
      ],
    );
  }
}

/// A sidebar as a product lays it out, on the sidebar's own surface.
class _SidebarPanel extends StatelessWidget {
  const _SidebarPanel({required this.onCreateWorkspace});
  final VoidCallback onCreateWorkspace;

  @override
  Widget build(BuildContext context) {
    final t = context.glaze;
    final s = t.spacing;
    return SizedBox(
      width: _kPanelWidth,
      height: _kPanelHeight,
      child: DecoratedBox(
        decoration: BoxDecoration(
          color: t.surfaces.surface1,
          border: Border.all(color: t.colors.border),
          borderRadius: BorderRadius.circular(t.shape.container),
        ),
        child: Padding(
          padding: EdgeInsets.all(s.space2),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              WorkspaceSwitcher(onCreate: onCreateWorkspace),
              SizedBox(height: s.space3),
              Expanded(
                child: SingleChildScrollView(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    spacing: s.space3,
                    children: [
                      _group('Workspace', [
                        GlazeSidebarMenuButton(label: 'Inbox', icon: iconInbox, onPressed: () {}),
                        GlazeSidebarMenuButton(
                          label: 'Projects',
                          icon: iconFolder,
                          active: Readable.constant(true),
                          onPressed: () {},
                        ),
                        GlazeSidebarMenuButton(
                          label: 'Billing',
                          icon: iconCreditCard,
                          disabled: Readable.constant(true),
                        ),
                      ]),
                      _group('Library', [
                        GlazeSidebarMenuButton(
                          label: 'Archive',
                          size: GlazeSidebarButtonSize.sm,
                          icon: iconPanelLeft,
                          onPressed: () {},
                        ),
                        GlazeSidebarMenuButton(
                          label: 'Starred',
                          size: GlazeSidebarButtonSize.sm,
                          icon: iconSparkles,
                          onPressed: () {},
                        ),
                      ]),
                      _group('Team', [
                        GlazeSidebarMenuButton(
                          label: 'Design',
                          description: '4 members',
                          size: GlazeSidebarButtonSize.lg,
                          leading: const GlazeAvatar(name: 'Design'),
                          onPressed: () {},
                        ),
                      ]),
                    ],
                  ),
                ),
              ),
              DecoratedBox(
                decoration: BoxDecoration(
                  border: Border(top: BorderSide(color: t.colors.border)),
                ),
                child: Padding(
                  padding: EdgeInsets.only(top: s.space2),
                  child: const AccountRow(),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _group(String label, List<Widget> rows) =>
      Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [GlazeSidebarGroupLabel(label), ...rows]);
}

/// The row anatomy on one list: every size and state.
class _SampleRows extends StatelessWidget {
  const _SampleRows();

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      const GlazeSidebarGroupLabel('Workspace'),
      GlazeSidebarMenuButton(label: 'Inbox (md)', icon: iconInbox, onPressed: () {}),
      GlazeSidebarMenuButton(
        label: 'Projects (md, active)',
        icon: iconFolder,
        active: Readable.constant(true),
        onPressed: () {},
      ),
      GlazeSidebarMenuButton(
        label: 'Archive (sm)',
        size: GlazeSidebarButtonSize.sm,
        icon: iconPanelLeft,
        onPressed: () {},
      ),
      GlazeSidebarMenuButton(label: 'Billing (disabled)', icon: iconCreditCard, disabled: Readable.constant(true)),
      GlazeSidebarMenuButton(
        label: 'Ethan Huo (lg)',
        description: 'with a description',
        size: GlazeSidebarButtonSize.lg,
        leading: const GlazeAvatar(name: 'Ethan Huo'),
        onPressed: () {},
      ),
    ],
  );
}

/// The bottom account row of a sidebar, as an app copies it: a 48px
/// [GlazeSidebarMenuButton] (avatar, name, plan, chevrons up-down) that is the
/// trigger of a [GlazeMenu] opening upward: the account switcher (radio
/// group), subscriptions, actions, a destructive sign out.
class AccountRow extends StatefulWidget {
  const AccountRow({super.key});
  @override
  State<AccountRow> createState() => _AccountRowState();
}

class _AccountRowState extends State<AccountRow> {
  final _account = signal('personal', name: 'gallery.account');

  @override
  Widget build(BuildContext context) => GlazeMenu(
    side: GlazeSide.top,
    sideOffset: 8,
    trigger: (context, t) => GlazeSidebarMenuButton(
      size: GlazeSidebarButtonSize.lg,
      leading: GlazeAvatar(name: 'Ethan Huo', image: sampleAvatar),
      label: 'Ethan Huo',
      description: 'Pro plan',
      trailingIcon: iconChevronsUpDown,
      focusNode: t.focusNode,
      active: t.open,
      expanded: t.open,
      onPressed: t.toggle,
    ),
    items: [
      GlazeMenuRadioGroup<String>(
        label: 'Account',
        value: _account,
        onValueChange: (v, _) => _account.value = v,
        options: const [
          GlazeMenuRadioOption(value: 'personal', label: 'Ethan Huo'),
          GlazeMenuRadioOption(value: 'team', label: 'Acme Inc'),
        ],
      ),
      const GlazeMenuSeparator(),
      const GlazeMenuGroupLabel('Subscriptions'),
      GlazeMenuItem(label: 'Upgrade to Max', icon: iconSparkles, onSelect: () {}),
      GlazeMenuItem(label: 'Billing', icon: iconCreditCard, onSelect: () {}),
      const GlazeMenuSeparator(),
      GlazeMenuItem(label: 'Account settings', icon: iconSettings, onSelect: () {}),
      const GlazeMenuSeparator(),
      GlazeMenuItem(label: 'Sign out', icon: iconX, destructive: true, onSelect: () {}),
    ],
  );
}

/// FF's sidebar workspace switcher: a [GlazeSidebarMenuButton] trigger (tile,
/// name, chevron) over a [GlazeMenu] of workspaces. The radio group's rows lead
/// with a letter tile (`leading`); the current one has the neutral fill and a
/// trailing tick. "New workspace" is a plain action after them (FF draws no
/// separator): it runs [onCreate], closes the menu and leaves the value.
class WorkspaceSwitcher extends StatefulWidget {
  const WorkspaceSwitcher({super.key, this.onCreate});

  /// Runs when "New workspace" is chosen.
  final VoidCallback? onCreate;

  @override
  State<WorkspaceSwitcher> createState() => _WorkspaceSwitcherState();
}

class _WorkspaceSwitcherState extends State<WorkspaceSwitcher> {
  static const _workspaces = {'acme': 'Acme Inc', 'fluid': 'Fluid Labs', 'personal': 'Personal'};
  final _current = signal('acme', name: 'gallery.workspace');

  /// A 20px tile centered on the icon axis, the first workspace's in the
  /// foreground ink, the others' in the muted one.
  Widget _tile(BuildContext context, String key) {
    final t = GlazeTheme.of(context);
    return Container(
      width: 20,
      height: 20,
      alignment: Alignment.center,
      decoration: BoxDecoration(
        color: key == 'acme' ? t.colors.foreground : t.colors.mutedForeground,
        borderRadius: BorderRadius.circular(t.shape.menuItem),
      ),
      child: Text(
        _workspaces[key]![0],
        style: TextStyle(fontSize: 10, fontWeight: FontWeight.w600, color: t.colors.background, height: 1),
      ),
    );
  }

  @override
  Widget build(BuildContext context) => GlazeMenu(
    sideOffset: 4,
    trigger: (context, t) => Reactive(
      builder: (context) => GlazeSidebarMenuButton(
        leading: _tile(context, _current.value),
        label: _workspaces[_current.value]!,
        trailingIcon: iconChevronDown,
        focusNode: t.focusNode,
        active: t.open,
        expanded: t.open,
        onPressed: t.toggle,
      ),
    ),
    items: [
      GlazeMenuRadioGroup<String>(
        value: _current,
        onValueChange: (v, _) => _current.value = v,
        options: [
          for (final k in _workspaces.keys)
            GlazeMenuRadioOption(value: k, label: _workspaces[k]!, leading: (context, lit) => _tile(context, k)),
        ],
      ),
      GlazeMenuItem(label: 'New workspace', icon: iconPlus, onSelect: widget.onCreate ?? () {}),
    ],
  );
}
