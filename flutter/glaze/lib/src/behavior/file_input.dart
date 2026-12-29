import 'dart:typed_data' show Uint8List;

import 'package:rill/rill.dart';

import 'agent.dart';
import 'change.dart';

/// A file the user chose or dropped: plain data, no `dart:io`. The app builds
/// one from whatever its picker or drop plugin hands it (a `file_selector`
/// `XFile`, a dropped path).
class GlazeFile {
  const GlazeFile({required this.name, required this.size, this.mimeType, this.path, this.bytes});

  /// The file name with its extension.
  final String name;

  /// Size in bytes.
  final int size;

  /// The MIME type when the platform knows it; a `type/*` accept pattern only
  /// matches a file that has one.
  final String? mimeType;

  /// Where the file lives, for the app's use; the component never reads it.
  final String? path;

  /// The content when the app already holds it.
  final Uint8List? bytes;

  /// The lowercase extension with its dot (`.json`), or an empty string.
  String get extension {
    final i = name.lastIndexOf('.');
    return i <= 0 ? '' : name.substring(i).toLowerCase();
  }
}

/// Why a file was left out (UI SDK `FileRejectionReason`).
enum GlazeFileRejectReason { fileType, fileTooLarge, fileTooSmall, tooManyFiles }

/// A file the rules refused, with every reason that applied.
class GlazeFileRejection {
  const GlazeFileRejection(this.file, this.reasons);
  final GlazeFile file;
  final List<GlazeFileRejectReason> reasons;

  @override
  String toString() => 'GlazeFileRejection(${file.name}, $reasons)';
}

/// What adding files to a list did: the new list and what was left out.
class GlazeFileAdd {
  const GlazeFileAdd({required this.files, required this.accepted, required this.rejected});

  /// The list after the add. The same instance as the input when nothing
  /// changed.
  final List<GlazeFile> files;

  /// The incoming files that joined.
  final List<GlazeFile> accepted;

  /// The incoming files that did not, with why.
  final List<GlazeFileRejection> rejected;
}

/// The checks a [GlazeFileInput] applies to files arriving by the picker or by a
/// drop (UI SDK's `accept`, `multiple`, `maxFiles`, `maxSize`, `minSize`).
///
/// Build one with the same values you give the widget and use it for drops:
/// [apply] is the whole rule set, and `GlazeFileInput.add` writes its result to
/// the signal.
class GlazeFileRules {
  const GlazeFileRules({this.accept, this.multiple = false, this.maxSize, this.minSize, this.maxFiles});

  /// Extensions (`.json`, matched against the file name) and MIME types
  /// (`image/png`, `image/*`), case-insensitively. Null or empty accepts
  /// anything.
  final List<String>? accept;

  /// Without it a new file replaces the current one and a batch keeps only its
  /// first accepted file.
  final bool multiple;

  /// Largest size in bytes; a bigger file is rejected `fileTooLarge`.
  final int? maxSize;

  /// Smallest size in bytes; a smaller file is rejected `fileTooSmall`.
  final int? minSize;

  /// The most files in the list; arrivals past it are rejected `tooManyFiles`.
  final int? maxFiles;

  @override
  bool operator ==(Object other) {
    if (other is! GlazeFileRules ||
        other.multiple != multiple ||
        other.maxSize != maxSize ||
        other.minSize != minSize ||
        other.maxFiles != maxFiles) {
      return false;
    }
    final a = accept, b = other.accept;
    if (a == null || b == null) return a == b;
    if (a.length != b.length) return false;
    for (var i = 0; i < a.length; i++) {
      if (a[i] != b[i]) return false;
    }
    return true;
  }

  @override
  int get hashCode => Object.hash(Object.hashAll(accept ?? const []), multiple, maxSize, minSize, maxFiles);

  bool _accepts(GlazeFile f) {
    final tokens = [for (final t in accept ?? const <String>[]) t.trim().toLowerCase()].where((t) => t.isNotEmpty);
    if (tokens.isEmpty) return true;
    final name = f.name.toLowerCase();
    final type = (f.mimeType ?? '').split(';').first.trim().toLowerCase();
    return tokens.any((t) {
      if (t == '*' || t == '*/*') return true;
      if (t.startsWith('.')) return name.endsWith(t);
      if (type.isEmpty) return false;
      return t.endsWith('/*') ? type.startsWith(t.substring(0, t.length - 1)) : type == t;
    });
  }

  /// Checks [incoming] against the rules and the [current] list. Rejected
  /// files never join. Single mode: the first accepted file replaces the
  /// current one (a rejection leaves it); multiple: accepted files append
  /// until [maxFiles].
  GlazeFileAdd apply(List<GlazeFile> current, List<GlazeFile> incoming) {
    final capacity = multiple ? (maxFiles == null ? null : maxFiles! - current.length) : (maxFiles == 0 ? 0 : 1);
    final accepted = <GlazeFile>[];
    final rejected = <GlazeFileRejection>[];
    for (final f in incoming) {
      final reasons = <GlazeFileRejectReason>[
        if (!_accepts(f)) GlazeFileRejectReason.fileType,
        if (maxSize != null && f.size > maxSize!) GlazeFileRejectReason.fileTooLarge,
        if (minSize != null && f.size < minSize!) GlazeFileRejectReason.fileTooSmall,
      ];
      if (reasons.isEmpty && capacity != null && accepted.length >= capacity) {
        reasons.add(GlazeFileRejectReason.tooManyFiles);
      }
      if (reasons.isEmpty) {
        accepted.add(f);
      } else {
        rejected.add(GlazeFileRejection(f, List.unmodifiable(reasons)));
      }
    }
    if (accepted.isEmpty) return GlazeFileAdd(files: current, accepted: const [], rejected: rejected);
    final next = List<GlazeFile>.unmodifiable(multiple ? [...current, ...accepted] : [accepted.first]);
    return GlazeFileAdd(files: next, accepted: accepted, rejected: rejected);
  }
}

/// Why the files changed (UI SDK `FileInputValueChangeReason`, the part
/// Glaze implements; reset is not built).
enum FileInputChangeReason implements ChangeReason {
  /// Files chosen in the app's picker (a press on the zone or the button).
  picker('picker'),

  /// Files dropped on the zone.
  drop('drop'),

  /// Files pasted from the clipboard (the app reads them).
  paste('paste'),

  /// A press on a row's remove button, or Delete / Backspace on a row.
  removePress('remove-press'),

  /// A controller call from code or an agent.
  imperative('imperative');

  const FileInputChangeReason(this.vocabulary);
  @override
  final String vocabulary;
  @override
  bool get isDismissal => false;
}

/// What a file input is configured with; a widget owns it as a rill
/// `WidgetInput`.
final class FileInputInputs {
  const FileInputInputs({
    this.value,
    this.onValueChange,
    this.rules = const GlazeFileRules(),
    this.onRejected,
    this.disabled,
  });

  /// The controlled list (read, never written), or null: the controller owns it.
  final Readable<List<GlazeFile>>? value;
  final GlazeChangeCallback<List<GlazeFile>, FileInputChangeReason>? onValueChange;

  /// Checked on every arrival before it is asked for.
  final GlazeFileRules rules;

  /// Files the rules refused.
  final void Function(List<GlazeFileRejection> rejected)? onRejected;
  final Readable<bool>? disabled;

  @override
  bool operator ==(Object other) =>
      other is FileInputInputs &&
      identical(other.value, value) &&
      other.onValueChange == onValueChange &&
      other.rules == rules &&
      other.onRejected == onRejected &&
      identical(other.disabled, disabled);

  @override
  int get hashCode => Object.hash(value, onValueChange, rules, onRejected, disabled);
}

bool _sameFiles(List<GlazeFile> a, List<GlazeFile> b) {
  if (identical(a, b)) return true;
  if (a.length != b.length) return false;
  for (var i = 0; i < a.length; i++) {
    if (!identical(a[i], b[i]) && a[i] != b[i]) return false;
  }
  return true;
}

/// A file input's behavior (UI SDK File input): the file list through the
/// change funnel (pick, drop, remove), with the rules checked before anything
/// is asked for: a rejected file never reaches the callback or the signal
/// and is reported to `onRejected`; a batch with nothing accepted asks for
/// nothing. A write to the app's own source (the controlled `value`) is followed
/// and never calls the callback; the controller never writes it.
///
/// Opening the picker is the app's (Glaze has no platform plugins), so it is
/// not an agent action: an agent removes files, and a pick is something a
/// person does.
final class FileInputController {
  FileInputController({required this._inputs, List<GlazeFile> initial = const []})
    : _own = signal(initial, name: 'fileInput.files') {
    files;
    disabled;
  }

  final Readable<FileInputInputs> _inputs;
  final Signal<List<GlazeFile>> _own;
  late final ChangeFunnel<List<GlazeFile>, FileInputChangeReason> _funnel = ChangeFunnel(_own, equals: _sameFiles);

  /// What an agent may do with a file input (behavior-layer.md §9): `remove`
  /// a file by its name, `clear` the list.
  static final agentActions = <AgentAction<FileInputController>>[
    AgentAction(
      id: 'remove',
      label: 'Remove',
      arguments: const [AgentArgument('name', description: "The file's name.")],
      enabled: (c) => !c.disabled.peek() && c.files.peek().isNotEmpty,
      invoke: (c, call) => c.removeNamed(call.arg<String>('name'), source: call.source),
    ),
    AgentAction(
      id: 'clear',
      label: 'Clear',
      enabled: (c) => !c.disabled.peek() && c.files.peek().isNotEmpty,
      invoke: (c, call) => c.requestFiles(const [], source: call.source),
    ),
  ];

  /// The files (reactive).
  late final Computed<List<GlazeFile>> files = computed(
    () => (_inputs.value.value ?? _own).value,
    name: 'fileInput.filesState',
    equals: _sameFiles,
  );

  /// Whether the input is disabled (reactive).
  late final Computed<bool> disabled = computed(() => _inputs.value.disabled?.value ?? false, name: 'fileInput.off');

  /// The rules in force now.
  GlazeFileRules get rules => _inputs.peek().rules;

  ChangeOutcome _request(List<GlazeFile> next, FileInputChangeReason reason, ChangeSource source) {
    final inputs = _inputs.peek();
    _funnel
      ..controlled = inputs.value
      ..onChange = inputs.onValueChange;
    return _funnel.request(next, reason: reason, source: source);
  }

  /// Asks to replace the whole list (the rules do not apply: it is the app's
  /// list). A disabled input writes nothing.
  ChangeOutcome requestFiles(
    List<GlazeFile> next, {
    FileInputChangeReason reason = FileInputChangeReason.imperative,
    ChangeSource source = ChangeSource.programmatic,
  }) {
    if (disabled.peek()) return ChangeOutcome.canceled;
    return _request(List.unmodifiable(next), reason, source);
  }

  /// Checks [incoming] against the rules and the current list, reports the
  /// refused files to `onRejected`, and asks for the new list when anything
  /// was accepted (a `picker` or `drop`). Returns what the rules made of the
  /// batch; whether the change then stood is the callback's (read [files]).
  /// A disabled input accepts nothing.
  GlazeFileAdd requestAdd(
    List<GlazeFile> incoming, {
    required FileInputChangeReason reason,
    ChangeSource source = ChangeSource.mouse,
  }) {
    final current = files.peek();
    if (disabled.peek()) return GlazeFileAdd(files: current, accepted: const [], rejected: const []);
    final result = rules.apply(current, incoming);
    if (result.accepted.isNotEmpty) _request(result.files, reason, source);
    if (result.rejected.isNotEmpty) _inputs.peek().onRejected?.call(result.rejected);
    return result;
  }

  /// Removes the file at [index].
  ChangeOutcome removeAt(
    int index, {
    FileInputChangeReason reason = FileInputChangeReason.removePress,
    ChangeSource source = ChangeSource.mouse,
  }) {
    if (disabled.peek()) return ChangeOutcome.canceled;
    final current = files.peek();
    if (index < 0 || index >= current.length) return ChangeOutcome.canceled;
    return _request(List.unmodifiable([...current]..removeAt(index)), reason, source);
  }

  /// Removes the first file called [name] (an agent's `remove`).
  ChangeOutcome removeNamed(String name, {ChangeSource source = ChangeSource.agent}) {
    final current = files.peek();
    for (var i = 0; i < current.length; i++) {
      if (current[i].name == name) return removeAt(i, reason: FileInputChangeReason.imperative, source: source);
    }
    throw AgentCallError('no file "$name" in [${[for (final f in current) f.name].join(', ')}]');
  }
}
