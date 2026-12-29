import 'package:flutter/widgets.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../layout.dart';

// A count in the trailing slot, announced as the row's value.
GlazeListboxSlotBuilder _count(String n) =>
    (context, lit) => Text(n);
final _said = <String, Readable<String?>>{
  for (final n in ['12', '4', '38']) n: signal<String?>(n),
};

/// The Listbox gallery page: an app's grouped group list, selection modes and
/// the states (hover a row, Tab for the keyboard ring).
class ListboxPage extends StatefulWidget {
  const ListboxPage({super.key});
  @override
  State<ListboxPage> createState() => _ListboxPageState();
}

class _ListboxPageState extends State<ListboxPage> {
  final _group = signal<String?>('home', name: 'gallery.listbox.group');
  final _fruits = signal<Set<String>>({'apple', 'banana', 'date'}, name: 'gallery.listbox.fruits');
  final _files = signal<Set<String>>({'readme'}, name: 'gallery.listbox.files');
  final _plain = signal<String?>(null, name: 'gallery.listbox.plain');

  final _fruitItems = <GlazeListboxEntry<String>>[
    const GlazeListboxItem(value: 'apple', label: 'Apple'),
    const GlazeListboxItem(value: 'banana', label: 'Banana'),
    GlazeListboxItem(value: 'cherry', label: 'Cherry', disabled: Readable.constant(true)),
    const GlazeListboxItem(value: 'date', label: 'Date'),
    const GlazeListboxItem(value: 'elder', label: 'Elderberry'),
  ];

  @override
  Widget build(BuildContext context) {
    final groups = <GlazeListboxEntry<String>>[
      GlazeListboxGroup(
        label: 'Manual',
        items: [
          GlazeListboxItem(
            value: 'home',
            label: 'Home',
            icon: iconFolder,
            trailing: _count('12'),
            semanticValue: _said['12'],
          ),
          GlazeListboxItem(
            value: 'work',
            label: 'Work',
            icon: iconFolder,
            trailing: _count('4'),
            semanticValue: _said['4'],
          ),
          GlazeListboxItem(value: 'travel', label: 'Travel', icon: iconFolder, description: 'Subscription · 3 nodes'),
        ],
      ),
      const GlazeListboxSeparator(),
      GlazeListboxGroup(
        label: 'Auto',
        items: [
          GlazeListboxItem(
            value: 'fastest',
            label: 'Fastest',
            icon: iconLayers,
            trailing: _count('38'),
            semanticValue: _said['38'],
          ),
          GlazeListboxItem(value: 'archive', label: 'Archive', icon: iconLayers, disabled: Readable.constant(true)),
          const GlazeListboxItem(value: 'zone', label: 'Zone', icon: iconLayers),
        ],
      ),
    ];
    return GalleryPage(
      intro: 'A list of options to choose from: single or multiple, grouped, scrolling. Hover, arrows, Tab for the ring, type to find.',
      children: [
        Section('Single', [
          Case(
            'Grouped, one chosen',
            GlazeListbox<String>(
              items: groups,
              value: _group,
              onValueChange: (v, _) => _group.value = v,
              semanticLabel: 'Groups',
            ),
            half: true,
            bare: true,
          ),
          Case(
            'Rest, nothing chosen',
            GlazeListbox<String>(
              items: _fruitItems,
              value: _plain,
              onValueChange: (v, _) => _plain.value = v,
              semanticLabel: 'Fruit',
            ),
            half: true,
            bare: true,
          ),
          Case(
            'Max height, scrolls',
            GlazeListbox<String>(items: _fruitItems, maxHeight: _kScrollingListHeight, semanticLabel: 'Scrolling'),
            half: true,
            bare: true,
          ),
          Case(
            'Disabled list',
            GlazeListbox<String>(
              items: _fruitItems.sublist(0, 2),
              disabled: Readable.constant(true),
              semanticLabel: 'Disabled',
            ),
            half: true,
            bare: true,
          ),
        ]),
        Section('Multiple', [
          Case(
            'Press toggles',
            GlazeMultiListbox<String>(
              items: _fruitItems,
              values: _fruits,
              onValuesChange: (v, _) => _fruits.value = v,
              semanticLabel: 'Fruits',
            ),
            description: 'Shift ranges, Cmd+A selects all.',
            half: true,
            bare: true,
          ),
          Case(
            'Selection follows focus',
            GlazeMultiListbox<String>(
              activation: GlazeListboxActivation.automatic,
              values: _files,
              onValuesChange: (v, _) => _files.value = v,
              semanticLabel: 'Files',
              items: const [
                GlazeListboxItem(value: 'readme', label: 'README.md', icon: iconFile),
                GlazeListboxItem(value: 'package', label: 'package.json', icon: iconFile),
                GlazeListboxItem(value: 'index', label: 'index.ts', icon: iconFile),
              ],
            ),
            half: true,
            bare: true,
          ),
          Case(
            'Chosen values',
            Reactive(builder: (context) => Note('${_group.value}  ·  ${_fruits.value.join(', ')}')),
          ),
        ]),
      ],
    );
  }
}

/// A listbox that scrolls needs a height to scroll at.
const double _kScrollingListHeight = 120;
