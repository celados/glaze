# Solid: `FileInputItem` reads its file outside a tracking scope (`STRICT_READ_UNTRACKED` in dev)

> Status (2026-11-17, `@celados/ui-sdk-*` 0.1.0-beta.7-celados.1): Closed upstream before 0.1.0-beta.7 (fixed).

Filed: https://github.com/vercel-labs/ui/issues/579

## What happens

In a development build with Solid 2, every rendered `FileInputItem` logs a
`STRICT_READ_UNTRACKED` warning:

```
[STRICT_READ_UNTRACKED] Reactive value "merge" read directly in <FileContext> will not update.
  … › <FileInputList> › <For> › <FileContext> › <FileInputItem> › <FileContext>
  at @ui-sdk/solid/dist/solid/file-input.jsx:151
```

Line 151 is `<FileContext value={file()}>` in `FileInputItem`: the item's file
is read in the component body, so the context value would not follow a change.
Behaviour is right today (each item is keyed by its file), but the console
fills with one warning per file in development.

## Reproduction

```tsx
import { FileInput, FileInputItem, FileInputList } from "@ui-sdk/solid/file-input"

const file = new File(["hi"], "a.txt", { type: "text/plain" })

<FileInput multiple defaultValue={[file]}>
  <FileInputList aria-label="Files">
    <FileInputItem>{({ file }) => file.name}</FileInputItem>
  </FileInputList>
</FileInput>
```

Run it in a Vite dev server with `solid-js` 2.0.0-rc.21 and open the console.

## Expected

No warning: pass the accessor (`value={file}`) or read it inside a memo.

## Versions

`@ui-sdk/solid` 0.1.0-beta.2, `solid-js` 2.0.0-rc.21.
