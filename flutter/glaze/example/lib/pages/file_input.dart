import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../layout.dart';

/// A pick with no plugin: after a short wait the "chooser" returns these.
Future<List<GlazeFile>?> _fakePick(List<GlazeFile> files) {
  final done = Completer<List<GlazeFile>?>();
  Timer(const Duration(milliseconds: 400), () => done.complete(files));
  return done.future;
}

const _yaml = GlazeFile(name: 'wall-config.yaml', size: 2400, mimeType: 'application/yaml');
const _sub = GlazeFile(name: 'subscription-hk-tokyo-sg.txt', size: 880000, mimeType: 'text/plain');
const _png = GlazeFile(name: 'screenshot.png', size: 3400000, mimeType: 'image/png');
const _big = GlazeFile(name: 'full-backup.zip', size: 48000000, mimeType: 'application/zip');

/// The File input gallery page: every state, then an app's first-launch import.
class FileInputPage extends StatefulWidget {
  const FileInputPage({super.key});
  @override
  State<FileInputPage> createState() => _FileInputPageState();
}

class _FileInputPageState extends State<FileInputPage> {
  final _drag = signal(false, name: 'gallery.fileInput.drag');
  final _withFiles = signal<List<GlazeFile>>([_yaml, _sub, _png], name: 'gallery.fileInput.files');
  final _rejectedFiles = signal<List<GlazeFile>>([], name: 'gallery.fileInput.rejected');
  final _rejectedMessage = signal<String?>(null, name: 'gallery.fileInput.rejectedMessage');
  final _single = signal<List<GlazeFile>>([_yaml], name: 'gallery.fileInput.single');
  final _multi = signal<List<GlazeFile>>([], name: 'gallery.fileInput.multi');
  final _wall = signal<List<GlazeFile>>([], name: 'gallery.fileInput.wall');
  final _wallDrag = signal(false, name: 'gallery.fileInput.wallDrag');
  final _wallError = signal<String?>(null, name: 'gallery.fileInput.wallError');
  final _locked = signal<List<GlazeFile>>([_yaml], name: 'gallery.fileInput.locked');
  final _imported = signal(false, name: 'gallery.fileInput.imported');

  late final _cannotImport = computed(() => _wall.value.isEmpty || _imported.value, name: 'gallery.fileInput.cannot');

  static const _wallRules = GlazeFileRules(accept: ['.yaml', '.yml', '.json', '.txt'], maxSize: 5000000);

  String _why(List<GlazeFileRejection> rejected) {
    final r = rejected.first;
    final name = r.file.name;
    if (r.reasons.contains(GlazeFileRejectReason.fileType)) return '$name is not a YAML, JSON or text file.';
    if (r.reasons.contains(GlazeFileRejectReason.fileTooLarge)) return '$name is over 5 MB.';
    return '$name was not added.';
  }

  @override
  Widget build(BuildContext context) {
    final t = context.glaze;
    final on = Readable.constant(true);
    return GalleryPage(
      intro: 'A drop zone and file picker with a list of chosen files. Drops are simulated here with toggles and fake picks.',
      children: [
        Section('Zone', [
          Case(
            'Empty',
            GlazeFileInput(
              description: '.yaml, .json or .txt, up to 5 MB',
              multiple: true,
              onPick: () => _fakePick([_yaml, _sub]),
            ),
            description: 'Hover the zone; Tab to the button; Enter or Space picks.',
          ),
          Case(
            'Drag-over',
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: 8,
              children: [
                GlazeSwitch(
                  checked: _drag,
                  onCheckedChange: (v, _) => _drag.value = v,
                  label: 'A file is being dragged over',
                ),
                GlazeFileInput(dragging: _drag, description: 'Drop it to import.', multiple: true),
              ],
            ),
            description: 'The toggle drives `dragging`, as a drop plugin would.',
          ),
          Case(
            'With files',
            GlazeFileInput(
              value: _withFiles,
              onValueChange: (v, _) => _withFiles.value = v,
              multiple: true,
              onPick: () => _fakePick([_png]),
            ),
            description: 'Rows: glyph by type, name, size, remove; Up/Down/Delete on a row.',
          ),
        ]),
        Section('Rules', [
          Case(
            'Rejected',
            SizedBox(
              child: GlazeField(
                label: 'Config file',
                description: 'A .yaml or .json file under 5 MB.',
                error: _rejectedMessage,
                control: (context, c) => GlazeFileInput(
                  value: _rejectedFiles,
                  accept: const ['.yaml', '.json'],
                  maxSize: 5000000,
                  invalid: c.invalid,
                  disabled: c.disabled,
                  focusNode: c.focusNode,
                  semanticLabel: c.semanticLabel,
                  semanticHint: c.semanticHint,
                  onPick: () => _fakePick([_png, _big]),
                  onRejected: (r) => _rejectedMessage.value = _why(r),
                  onValueChange: (v, _) {
                    _rejectedFiles.value = v;
                    _rejectedMessage.value = null;
                  },
                ),
              ),
            ),
            description: 'Only .yaml / .json, up to 5 MB; pick to see an error (the app writes it).',
          ),
          Case(
            'Disabled',
            GlazeFileInput(
              disabled: on,
              value: _locked,
              onValueChange: (v, _) => _locked.value = v,
              description: 'Managed by your administrator.',
            ),
          ),
          Case(
            'Single',
            GlazeFileInput(
              value: _single,
              onValueChange: (v, _) => _single.value = v,
              label: 'Drop a file',
              onPick: () => _fakePick([_sub]),
              description: 'One file.',
            ),
            description: 'A new file replaces the current one.',
          ),
          Case(
            'At most 3 files',
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: 6,
              children: [
                GlazeFileInput(
                  value: _multi,
                  onValueChange: (v, _) => _multi.value = v,
                  multiple: true,
                  maxFiles: 3,
                  onPick: () => _fakePick([_yaml, _sub, _png, _big]),
                ),
                Reactive(
                  builder: (context) => Text(
                    '${_multi.value.length} of 3 files',
                    style: t.text.caption.copyWith(color: t.colors.mutedForeground),
                  ),
                ),
              ],
            ),
            description: 'The 4th is rejected.',
          ),
        ]),
        Section('In context', [
          Case(
            'First launch',
            SizedBox(
              child: DecoratedBox(
                decoration: BoxDecoration(
                  color: t.colors.card,
                  border: Border.all(color: t.colors.border),
                  borderRadius: BorderRadius.circular(t.shape.container),
                ),
                child: Padding(
                  padding: EdgeInsets.all(t.spacing.space5),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    spacing: t.spacing.space4,
                    children: [
                      Text('Import your config', style: t.text.title.copyWith(color: t.colors.foreground)),
                      Text(
                        'Drop a Clash config or a subscription file from Finder, or choose one.',
                        style: t.text.body.copyWith(color: t.colors.mutedForeground),
                      ),
                      GlazeField(
                        error: _wallError,
                        control: (context, c) => GlazeFileInput(
                          value: _wall,
                          dragging: _wallDrag,
                          accept: _wallRules.accept,
                          maxSize: _wallRules.maxSize,
                          invalid: c.invalid,
                          disabled: c.disabled,
                          focusNode: c.focusNode,
                          label: 'Drop a config or subscription file',
                          description: '.yaml, .yml, .json or .txt, up to 5 MB',
                          semanticLabel: 'Choose a config file',
                          semanticHint: c.semanticHint,
                          onPick: () => _fakePick([_sub]),
                          onRejected: (r) => _wallError.value = _why(r),
                          onValueChange: (v, _) {
                            _wall.value = v;
                            _wallError.value = null;
                          },
                        ),
                      ),
                      GlazeSwitch(
                        checked: _wallDrag,
                        onCheckedChange: (v, _) => _wallDrag.value = v,
                        label: 'Simulate a Finder drag',
                      ),
                      Row(
                        spacing: 8,
                        mainAxisAlignment: MainAxisAlignment.end,
                        children: [
                          GlazeButton(
                            label: 'Drop a .png',
                            variant: GlazeButtonVariant.ghost,
                            // What a drop plugin's callback does: the same rules, the same source.
                            onPressed: () => GlazeFileInput.add(
                              _wall,
                              const [_png],
                              rules: _wallRules,
                              onRejected: (r) => _wallError.value = _why(r),
                              onValueChange: (v, _) => _wall.value = v,
                            ),
                          ),
                          GlazeButton(
                            label: 'Import',
                            disabled: _cannotImport,
                            onPressed: () => _imported.value = true,
                          ),
                        ],
                      ),
                      Reactive(
                        builder: (context) => _imported.value
                            ? Text(
                                'Imported ${_wall.value.single.name}.',
                                style: t.text.caption.copyWith(color: t.colors.mutedForeground),
                              )
                            : const SizedBox.shrink(),
                      ),
                    ],
                  ),
                ),
              ),
            ),
            description: 'Import a config or subscription; drag-over is simulated by the toggle.',
            bare: true,
          ),
        ]),
      ],
    );
  }
}
