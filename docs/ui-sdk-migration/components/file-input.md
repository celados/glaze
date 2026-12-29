# File Input on UI SDK

Batch `next-batch/forms` (form controls, twin Field + control frame), UI SDK 0.1.0-beta.2 through
the repack. The old build's File Upload (Ark `FileUpload`) is UI SDK's File Input.

| Field        | Value                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------- |
| UI SDK entry | `@ui-sdk/solid/file-input`                                                               |
| Docs page    | `node_modules/@ui-sdk/solid/docs/components/file-input.md`                               |
| Files        | `src/{primitives,stylex,components}/file-input.ts(x)`, `src/styles/file-input.stylex.ts` |

## Shape

```tsx
<FileInput
	multiple
	accept="image/*"
	maxSize={1_000_000}
	hint="Up to 1 MB"
	onReject={report}
/>
```

- One export: UI SDK's root props verbatim, `children` withheld. Glaze renders the zone (FF
  InputMessage's composer box: glyph, `heading`, `hint`, the browse button) and a row per file
  (a glyph for its type, the name truncated, `formatFileSize`, a quiet remove button). The list
  hides while empty.
- The zone's edge reads UI SDK's `data-drag-accept` (the focus blue) and `data-drag-reject` (the
  danger border). The row is the list's focusable item; its focus ring is an outline, and nothing
  on it clips.
- UI SDK's `FileInputItem` logs `STRICT_READ_UNTRACKED` in Solid dev builds (behaviour right):
  [#579](https://github.com/vercel-labs/ui/issues/579), a backlog row and a diagnostics allowlist
  entry (`tests/diagnostics/allowlist.ts`, read by the sweep and this spec). The hydration
  case stops at the file chooser, before a row renders (its fixture's diagnostics have no
  allowlist). No workaround in Glaze.

## Scenarios

| Inherited scenario                                                     | Now                                                                                    |
| ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Default, Empty, List, Disabled, RootProvider, RejectedFiles            | stories Default, WithFiles, Disabled, Controller, Limits                               |
| the picker adds files; the hidden input carries them                   | spec (picker, rows), spec (form)                                                       |
| dragging files over the dropzone marks it                              | spec (accept and reject edges); the heading does not swap (no state children in Solid) |
| list layout: name, size and a remove button per row                    | spec                                                                                   |
| disabled: dimmed, out of the tab order, no picker                      | spec, contract                                                                         |
| FileUploadItemGroup type="rejected" lists the files accept turned away | spec (Limits: `onReject` with the reasons)                                             |
| keyboard: Enter on the dropzone opens the picker                       | dropped: the zone is not a button in UI SDK; the browse button is                      |
| FileUploadDropzone disableClick                                        | dropped: the zone never opens the picker                                               |
| file upload: tiles, a hover-revealed remove badge                      | dropped from the styled layer: rows; tiles with previews compose the primitive         |
| unmount releases object URLs and motion                                | spec (unmount); Glaze makes no object URLs                                             |
| touch states (hover reveal, 44px hit areas)                            | dropped: no hover-revealed control                                                     |

## Gaps

- No image previews in the pre-bound rows (UI SDK's recipe creates object URLs; compose it).
- The drag tests dispatch synthetic drag events; a real OS drag is not run.
