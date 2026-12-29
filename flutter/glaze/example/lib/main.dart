// The Glaze for Flutter gallery: every component in its states, the light
// theme beside the dark one (orange brand). Built from Glaze itself: the page
// list is a GlazeNavMenu in a GlazeSidebarLayout.
import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:glaze/glaze.dart';
import 'package:glaze/patterns.dart';
import 'package:glaze/icons_atlas.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import 'layout.dart';
import 'pages/alert_dialog.dart';
import 'pages/avatar.dart';
import 'pages/sidebar.dart';
import 'pages/drawer.dart';
import 'pages/sheet.dart';
import 'pages/tabs.dart';
import 'pages/switch.dart';
import 'pages/radio.dart';
import 'pages/select.dart';
import 'pages/field.dart';
import 'pages/file_input.dart';
import 'pages/conversation.dart';
import 'pages/agent.dart';
import 'pages/agent_prose.dart';
import 'pages/thinking_steps.dart';
import 'pages/textarea.dart';
import 'pages/input_message.dart';
import 'pages/token_input.dart';
import 'pages/listbox.dart';
import 'pages/otp_input.dart';
import 'pages/popover.dart';
import 'pages/table.dart';
import 'pages/waterfall.dart';
import 'pages/charts.dart';
import 'pages/timeline.dart';
import 'pages/number_ticker.dart';
import 'pages/smooth_scroll.dart';
import 'pages/desktop.dart';

// rill's frame-write guards from the first frame: the root is plain widgets, so
// no reactive element installs them before the first build.
void main() {
  WidgetsFlutterBinding.ensureInitialized();
  debugInstallRillGuards(WidgetsBinding.instance.buildOwner!);
  runApp(const Gallery());
}

final Signal<String?> _page = signal('button', name: 'gallery.page');

final _pages = <String, (String, Widget Function())>{
  'button': ('Button', () => const ButtonPage()),
  'desktop': ('Desktop kit', () => const DesktopPage()),
  'segmented': ('Segmented control', () => const SegmentedPage()),
  'badge': ('Badge', () => const BadgePage()),
  'status': ('Status glyph', () => const StatusGlyphPage()),
  'card': ('Card', () => const CardPage()),
  'menu': ('Menu', () => const MenuPage()),
  'toast': ('Toast', () => const ToastPage()),
  'nav': ('Nav menu', () => const NavPage()),
  'avatar': ('Avatar', () => const AvatarPage()),
  'sidebar': ('Sidebar parts', () => const SidebarPage()),
  'listbox': ('Listbox', () => const ListboxPage()),
  'table': ('Table', () => const TablePage()),
  'waterfall': ('Waterfall', () => const WaterfallPage()),
  'charts': ('Charts', () => const ChartsPage()),
  'popover': ('Popover', () => const PopoverPage()),
  'timeline': ('Timeline', () => const TimelinePage()),
  'alert_dialog': ('Alert dialog', () => const AlertDialogPage()),
  'drawer': ('Drawer', () => const DrawerPage()),
  'sheet': ('Sheet (snap points)', () => const SheetPage()),
  'tabs': ('Tabs', () => const TabsPage()),
  'switch': ('Switch', () => const SwitchPage()),
  'radio': ('Radio', () => const RadioPage()),
  'select': ('Select', () => const SelectPage()),
  'field': ('Field', () => const FieldPage()),
  'conversation': ('Conversation', () => const ConversationPage()),
  'agent': ('Agent', () => const AgentPage()),
  'agent_prose': ('Agent prose', () => const AgentProsePage()),
  'thinking_steps': ('Thinking steps', () => const ThinkingStepsPage()),
  'textarea': ('Textarea', () => const TextareaPage()),
  'input_message': ('Input message', () => const InputMessagePage()),
  'token_input': ('Token input', () => const TokenInputPage()),
  'otp_input': ('OTP input', () => const OtpInputPage()),
  'file_input': ('File input', () => const FileInputPage()),
  'number_ticker': ('Number ticker', () => const NumberTickerPage()),
  'smooth_scroll': ('Smooth scroll', () => const SmoothScrollPage()),
  'spinner': ('Spinner', () => const SpinnerPage()),
  'icons': ('Icons', () => const IconsPage()),
};

/// The sidebar's width: the page list.
const double _kSidebarWidth = 220;

class Gallery extends StatelessWidget {
  const Gallery({super.key});

  @override
  Widget build(BuildContext context) => WidgetsApp(
    title: 'Glaze gallery',
    color: const Color(0xFFF76B15),
    debugShowCheckedModeBanner: false,
    pageRouteBuilder: <T>(settings, builder) =>
        PageRouteBuilder<T>(settings: settings, pageBuilder: (context, _, _) => builder(context)),
    home: GlazeTheme(
      data: GlazeThemeData(monoFamily: kGalleryMono),
      child: GlazeSidebarLayout(
        width: _kSidebarWidth,
        header: Builder(
          builder: (context) {
            final s = context.glaze.spacing;
            return Padding(
              padding: EdgeInsets.fromLTRB(s.space3, s.space6, s.space3, s.space3),
              child: Text('Glaze for Flutter', style: context.glaze.text.body.weight(GlazeWeight.semibold)),
            );
          },
        ),
        body: GlazeNavMenu<String>(
          items: [for (final e in _pages.entries) GlazeNavItem(value: e.key, label: e.value.$1)],
          value: _page,
          onValueChange: (v, _) => _page.value = v,
          semanticLabel: 'Components',
        ),
        content: Reactive(
          builder: (context) {
            final slug = _page.value;
            final page = _pages[slug]!;
            return Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                for (final data in [
                  GlazeThemeData(monoFamily: kGalleryMono),
                  GlazeThemeData(mode: GlazeMode.dark, monoFamily: kGalleryMono),
                ])
                  Expanded(
                    child: GlazeTheme(
                      data: data,
                      child: _PageColumn(
                        title: page.$1,
                        dark: data.isDark,
                        child: KeyedSubtree(key: ValueKey(slug), child: page.$2()),
                      ),
                    ),
                  ),
              ],
            );
          },
        ),
      ),
    ),
  );
}

/// One theme's column: the page title with the theme's name, then the page.
class _PageColumn extends StatelessWidget {
  const _PageColumn({required this.title, required this.dark, required this.child});
  final String title;
  final bool dark;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final t = context.glaze;
    final s = t.spacing;
    return ColoredBox(
      color: t.colors.background,
      child: SingleChildScrollView(
        padding: EdgeInsets.fromLTRB(s.space6, s.space6, s.space6, s.space8),
        child: Align(
          alignment: Alignment.topLeft,
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: kPageMaxWidth),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              spacing: s.space5,
              children: [
                DecoratedBox(
                  decoration: BoxDecoration(
                    border: Border(bottom: BorderSide(color: t.colors.border)),
                  ),
                  child: Padding(
                    padding: EdgeInsets.only(bottom: s.space3),
                    child: Row(
                      children: [
                        Expanded(child: Text(title, style: t.text.heading.weight(GlazeWeight.semibold))),
                        GlazeBadge(label: dark ? 'Dark' : 'Light', variant: GlazeBadgeVariant.dot),
                      ],
                    ),
                  ),
                ),
                child,
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class ButtonPage extends StatefulWidget {
  const ButtonPage({super.key});
  @override
  State<ButtonPage> createState() => _ButtonPageState();
}

class _ButtonPageState extends State<ButtonPage> {
  final _loading = signal(false);
  @override
  Widget build(BuildContext context) => GalleryPage(
    intro: 'Four variants, with glyphs, loading and active states. Hover, press, and Tab for focus.',
    children: [
      Section('Variants', [
        Case(
          'Enabled',
          Cluster(
            children: [
              for (final v in GlazeButtonVariant.values) GlazeButton(label: v.name, variant: v, onPressed: () {}),
            ],
          ),
        ),
        Case(
          'Disabled',
          Cluster(
            children: [
              for (final v in GlazeButtonVariant.values)
                GlazeButton(label: v.name, variant: v, disabled: Readable.constant(true)),
            ],
          ),
        ),
      ]),
      Section('Glyphs and states', [
        Case(
          'Glyphs',
          Cluster(
            children: [
              GlazeButton(label: 'Leading', leadingIcon: iconCheck, onPressed: () {}),
              GlazeButton(label: 'Trailing', trailingIcon: iconChevronDown, variant: GlazeButtonVariant.tertiary),
              const GlazeButton.icon(icon: iconSettings, semanticLabel: 'Settings'),
              const GlazeButton.icon(icon: iconX, semanticLabel: 'Close', variant: GlazeButtonVariant.secondary),
            ],
          ),
        ),
        Case(
          'Loading',
          GlazeButton(
            label: 'Save',
            loading: _loading,
            onPressed: () {
              _loading.value = true;
              Timer(const Duration(seconds: 2), () => _loading.value = false);
            },
          ),
          description: 'Click Save to see its label beside the spinner for two seconds.',
          half: true,
        ),
        Case(
          'Active',
          GlazeButton(label: 'Profiles', variant: GlazeButtonVariant.secondary, active: Readable.constant(true)),
          description: 'The look while its menu is open.',
          half: true,
        ),
      ]),
    ],
  );
}

class SegmentedPage extends StatelessWidget {
  const SegmentedPage({super.key});
  @override
  Widget build(BuildContext context) => GalleryPage(
    intro: 'A pill of mutually exclusive segments, with text or icons, in two sizes.',
    children: [
      Section('Content', [
        const Case(
          'Text',
          GlazeSegmentedControl<String>(
            defaultValue: 'wall',
            segments: [
              GlazeSegment(value: 'wall', label: '墙'),
              GlazeSegment(value: 'list', label: '列表'),
            ],
          ),
          half: true,
        ),
        const Case(
          'Icons',
          GlazeSegmentedControl<String>(
            defaultValue: 'topology',
            segments: [
              GlazeSegment(value: 'topology', label: '拓扑', icon: iconWorkflow),
              GlazeSegment(value: 'list', label: '列表', icon: iconTable),
            ],
          ),
          half: true,
        ),
        Case(
          'Muted surface',
          ColoredBox(
            color: context.glaze.colors.muted,
            child: const Padding(
              padding: EdgeInsets.all(12),
              child: GlazeSegmentedControl<String>(
                defaultValue: 'day',
                segments: [
                  GlazeSegment(value: 'day', label: 'Day'),
                  GlazeSegment(value: 'week', label: 'Week'),
                ],
              ),
            ),
          ),
        ),
        const Case(
          'Four, one disabled',
          GlazeSegmentedControl<String>(
            defaultValue: 'week',
            segments: [
              GlazeSegment(value: 'day', label: 'Day'),
              GlazeSegment(value: 'week', label: 'Week'),
              GlazeSegment(value: 'month', label: 'Month', disabled: true),
              GlazeSegment(value: 'year', label: 'Year'),
            ],
          ),
        ),
      ]),
      Section('Size and state', [
        const Case(
          'Compact',
          GlazeSegmentedControl<String>(
            defaultValue: 'today',
            size: GlazeSizeName.compact,
            segments: [
              GlazeSegment(value: 'today', label: '今天'),
              GlazeSegment(value: 'month', label: '本月'),
            ],
          ),
          half: true,
        ),
        Case(
          'Disabled',
          GlazeSegmentedControl<String>(
            defaultValue: 'a',
            disabled: Readable.constant(true),
            segments: [
              GlazeSegment(value: 'a', label: '拓扑'),
              GlazeSegment(value: 'b', label: '列表'),
            ],
          ),
          half: true,
        ),
      ]),
    ],
  );
}

class BadgePage extends StatelessWidget {
  const BadgePage({super.key});
  @override
  Widget build(BuildContext context) => GalleryPage(
    intro: 'Status labels in solid, dot and high-contrast looks.',
    children: [
      Section('Looks', [
        const Case(
          'Solid',
          Cluster(
            children: [
              GlazeBadge(label: 'roadmap'),
              GlazeBadge(label: '等你批准', status: GlazeStatus.warning),
              GlazeBadge(label: '已生效', status: GlazeStatus.success),
              GlazeBadge(label: '需要账号', status: GlazeStatus.info),
              GlazeBadge(label: '失效', status: GlazeStatus.danger),
            ],
          ),
        ),
        const Case(
          'Dot',
          Cluster(
            children: [
              GlazeBadge(label: 'Neutral', variant: GlazeBadgeVariant.dot),
              GlazeBadge(label: 'Online', variant: GlazeBadgeVariant.dot, status: GlazeStatus.success),
              GlazeBadge(label: 'Degraded', variant: GlazeBadgeVariant.dot, status: GlazeStatus.warning),
            ],
          ),
        ),
        const Case(
          'High contrast',
          Cluster(
            children: [
              GlazeBadge(label: 'Danger', status: GlazeStatus.danger, highContrast: true),
              GlazeBadge(label: 'Success', status: GlazeStatus.success, highContrast: true),
            ],
          ),
          half: true,
        ),
        Case(
          'Compact',
          GlazeTheme(
            data: context.glaze.copyWith(size: GlazeSizeName.compact),
            child: const GlazeBadge(label: 'compact', status: GlazeStatus.info),
          ),
          half: true,
        ),
      ]),
    ],
  );
}

class StatusGlyphPage extends StatelessWidget {
  const StatusGlyphPage({super.key});
  @override
  Widget build(BuildContext context) => GalleryPage(
    intro: 'One glyph per status, at the two sizes the product uses.',
    children: [
      Section('Sizes', [
        for (final size in [16.0, 32.0])
          Case(
            '${size.toInt()}px',
            Cluster(
              spacing: context.glaze.spacing.space3,
              children: [for (final s in GlazeStatusGlyphStatus.values) GlazeStatusGlyph(status: s, size: size)],
            ),
            half: true,
          ),
      ]),
    ],
  );
}

class CardPage extends StatefulWidget {
  const CardPage({super.key});
  @override
  State<CardPage> createState() => _CardPageState();
}

class _CardPageState extends State<CardPage> {
  final _selected = signal(1);
  late final _selectedReads = [for (var i = 0; i < 3; i++) computed(() => _selected.value == i)];

  @override
  Widget build(BuildContext context) => GalleryPage(
    intro: 'Cards stand alone or in a group; they can be pressed, selected and dismissed.',
    children: [
      Section('Group', [
        Case(
          'Inline, outlined, pressable',
          SizedBox(
            width: _kCardWidth,
            child: GlazeCardGroup(
              orientation: GlazeCardOrientation.inline,
              border: GlazeCardBorder.outlined,
              children: [
                for (final (i, (title, body)) in [
                  ('Account', 'Profile, email and sign-in methods'),
                  ('Appearance', 'Theme, density and motion'),
                  ('Privacy', 'Permissions and data export'),
                ].indexed)
                  GlazeCard(
                    selected: _selectedReads[i],
                    onPressed: () => _selected.value = i,
                    children: [
                      GlazeCardHeader(
                        children: [
                          const GlazeCardMedia(icon: iconUser),
                          GlazeCardTitle(title),
                          GlazeCardDescription(body),
                        ],
                      ),
                    ],
                  ),
              ],
            ),
          ),
          description: 'Click a card to select it.',
          bare: true,
        ),
      ]),
      Section('Standalone', [
        Case(
          'Dismissible',
          SizedBox(
            width: _kCardWidth,
            child: GlazeCard(
              dismissible: true,
              onDismiss: () {},
              children: [
                const GlazeCardHeader(children: [GlazeCardEyebrow('NEW'), GlazeCardTitle('Fluid Functionalism')]),
                const GlazeCardContent(
                  children: [
                    GlazeCardFeature(title: 'Magnetic hover', description: 'One highlight per list', icon: iconCheck),
                    GlazeCardFeature(title: 'Springs', icon: iconCircle),
                  ],
                ),
                GlazeCardFooter(
                  children: [
                    GlazeCardButton(label: 'Get started', variant: GlazeCardButtonVariant.primary, onPressed: () {}),
                    GlazeCardButton(label: 'Docs', icon: iconChevronDown, iconAtEnd: true, onPressed: () {}),
                  ],
                ),
              ],
            ),
          ),
          bare: true,
        ),
      ]),
    ],
  );
}

/// A card's demo width: the width a card is designed for, narrower than a page.
const double _kCardWidth = 360;

class MenuPage extends StatefulWidget {
  const MenuPage({super.key});
  @override
  State<MenuPage> createState() => _MenuPageState();
}

class _MenuPageState extends State<MenuPage> {
  final _section = signal(1);
  final _profile = signal('home');
  final _notify = signal(true);

  @override
  Widget build(BuildContext context) => GalleryPage(
    intro: 'Menus open as overlays from a trigger: radio and check items, shortcuts, submenus, destructive rows.',
    children: [
      Section('Triggers', [
        Case(
          'Radio group, check item, actions',
          GlazeMenu(
            trigger: (context, t) => GlazeButton(
              label: 'Profiles',
              trailingIcon: iconChevronDown,
              variant: GlazeButtonVariant.secondary,
              focusNode: t.focusNode,
              active: t.open,
              onPressed: t.toggle,
            ),
            items: [
              GlazeMenuRadioGroup<String>(
                label: 'Profiles',
                value: _profile,
                onValueChange: (v, _) => _profile.value = v,
                options: [
                  const GlazeMenuRadioOption(value: 'home', label: 'Home', description: 'Subscription · 12 nodes'),
                  const GlazeMenuRadioOption(value: 'work', label: 'Work'),
                  GlazeMenuRadioOption(value: 'account', label: 'Account', disabled: Readable.constant(true)),
                ],
              ),
              const GlazeMenuSeparator(),
              GlazeMenuCheckboxItem(
                label: 'Notifications',
                checked: _notify,
                onCheckedChange: (v, _) => _notify.value = v,
              ),
              GlazeMenuItem(label: 'Settings', icon: iconSettings, shortcut: '⌘,', onSelect: () {}),
              GlazeMenuItem(label: 'Sign out', icon: iconX, destructive: true, onSelect: () {}),
            ],
          ),
          half: true,
        ),
        Case(
          'Icon trigger, submenu',
          GlazeMenu(
            trigger: (context, t) => GlazeButton.icon(
              icon: iconMoreHorizontal,
              semanticLabel: 'More',
              focusNode: t.focusNode,
              active: t.open,
              onPressed: t.toggle,
            ),
            items: [
              GlazeMenuItem(label: 'Rename', icon: iconPencil, onSelect: () {}),
              GlazeMenuItem(label: 'Duplicate', icon: iconCopy, onSelect: () {}),
              GlazeMenuSubmenu(
                label: 'Share',
                icon: iconShare2,
                items: [
                  GlazeMenuItem(label: 'Copy link', onSelect: () {}),
                  GlazeMenuItem(label: 'Email', onSelect: () {}),
                  GlazeMenuItem(label: 'Message', onSelect: () {}),
                ],
              ),
              GlazeMenuItem(label: 'Archive', icon: iconArchive, disabled: Readable.constant(true)),
              GlazeMenuItem(label: 'Delete', icon: iconTrash, destructive: true, onSelect: () {}),
            ],
          ),
          half: true,
        ),
        Case(
          'Long menu in the available space',
          GlazeMenu(
            trigger: (context, t) =>
                GlazeButton(label: 'Sections', focusNode: t.focusNode, active: t.open, onPressed: t.toggle),
            items: [
              GlazeMenuRadioGroup<int>(
                value: _section,
                onValueChange: (v, _) => _section.value = v,
                options: [for (var i = 1; i <= 16; i++) GlazeMenuRadioOption(value: i, label: 'Section $i')],
              ),
            ],
          ),
        ),
      ]),
    ],
  );
}

/// The toast demo's stage: the region is bounded here (toasts stack at its
/// bottom edge) rather than over the window.
const double _kToastStageHeight = 280;

class ToastPage extends StatefulWidget {
  const ToastPage({super.key});
  @override
  State<ToastPage> createState() => _ToastPageState();
}

class _ToastPageState extends State<ToastPage> {
  final _toaster = GlazeToaster();
  var _n = 0;

  @override
  Widget build(BuildContext context) => GalleryPage(
    intro: 'A toaster per region: triggers below push toasts onto the stage.',
    children: [
      Section('Stage', [
        Case(
          'Triggers',
          SizedBox(
            height: _kToastStageHeight,
            child: GlazeToastRegion(
              toaster: _toaster,
              child: Cluster(
                children: [
                  GlazeButton(
                    label: 'Undo bar',
                    onPressed: () => _toaster.success(
                      '已放行 3000/tcp',
                      action: GlazeToastAction(label: '撤销', onAction: () {}),
                    ),
                  ),
                  GlazeButton(
                    label: 'Notice',
                    variant: GlazeButtonVariant.secondary,
                    onPressed: () => _toaster.show('Event ${++_n} created', description: 'Friday, June 12 at 10:00 AM'),
                  ),
                  for (final type in GlazeToastType.values)
                    GlazeButton(
                      label: type.name,
                      variant: GlazeButtonVariant.tertiary,
                      onPressed: () => _toaster.show('Changes ${type.name}', type: type),
                    ),
                  GlazeButton(
                    label: 'Promise',
                    variant: GlazeButtonVariant.ghost,
                    onPressed: () => _toaster.promise<void>(
                      Future<void>.delayed(const Duration(seconds: 2)),
                      loading: 'Syncing…',
                      success: (_) => 'Synced',
                      error: (_) => 'Sync failed',
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ]),
    ],
  );
}

class NavPage extends StatelessWidget {
  const NavPage({super.key});
  @override
  Widget build(BuildContext context) => const GalleryPage(
    intro: 'The primary navigation list, with icons and a "new" marker. The gallery sidebar is one too.',
    children: [
      Section('Primary', [
        Case(
          'Icons, selected row, new marker',
          GlazeNavMenu<String>(
            defaultValue: 'nodes',
            semanticLabel: 'Primary',
            items: [
              GlazeNavItem(value: 'now', label: '现在', icon: iconGauge),
              GlazeNavItem(value: 'nodes', label: '节点', icon: iconEarth),
              GlazeNavItem(value: 'devices', label: '设备', icon: iconMonitor),
              GlazeNavItem(value: 'history', label: '历史', icon: iconClock),
              GlazeNavItem(value: 'changes', label: '变更', icon: iconGitBranch, isNew: true),
            ],
          ),
          half: true,
        ),
      ]),
    ],
  );
}

class SpinnerPage extends StatelessWidget {
  const SpinnerPage({super.key});
  @override
  Widget build(BuildContext context) => GalleryPage(
    intro: 'An indeterminate spinner that follows the ink color.',
    children: [
      Section('Sizes', [
        Case(
          'Default, 20, 48 with a thin stroke',
          Cluster(
            spacing: context.glaze.spacing.space4,
            children: const [GlazeSpinner(), GlazeSpinner(size: 20), GlazeSpinner(size: 48, strokeWidth: 1.5)],
          ),
        ),
      ]),
    ],
  );
}

/// The icon atlas' viewport: it scrolls inside, so it needs a bounded height.
const double _kAtlasHeight = 560;

class IconsPage extends StatelessWidget {
  const IconsPage({super.key});
  @override
  Widget build(BuildContext context) => const GalleryPage(
    intro: 'Every generated Sigil icon; search the atlas or scroll it.',
    children: [
      Section('Atlas', [Case('All icons', SizedBox(height: _kAtlasHeight, child: SigilIconAtlas()), bare: true)]),
    ],
  );
}
