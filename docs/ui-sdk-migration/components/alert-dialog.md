# AlertDialog on UI SDK

> Task 4, popup batch (2026-11-15). Its own component: UI SDK documents AlertDialog on its own
> page with its own parts, `alertdialog` role, `confirm()` and controller. The look is
> Dialog's (`@celados/glaze/stylex/dialog`); `src/styles/dialog.stylex.ts` is shared.

| Field            | Value                                                        |
| ---------------- | ------------------------------------------------------------ |
| UI SDK entry     | `@ui-sdk/solid/alert-dialog` (0.1.0-beta.2)                  |
| UI SDK docs page | `node_modules/@ui-sdk/solid/docs/components/alert-dialog.md` |
| Twin             | Dialog                                                       |
| Styled file      | `src/components/alert-dialog.tsx`                            |
| Style file       | `src/styles/dialog.stylex.ts` (shared)                       |
| Seam             | `src/primitives/alert-dialog.ts`                             |
| Exempt           | `ssr`                                                        |

## Shape

```tsx
<AlertDialog>
	<AlertDialogTrigger render={(trigger) => <button {...trigger}>Delete project</button>} />
	<AlertDialogBackdrop />
	<AlertDialogContent>
		<AlertDialogTitle>Delete this project?</AlertDialogTitle>
		<AlertDialogDescription>…</AlertDialogDescription>
		<AlertDialogClose render={(close) => <button {...close}>Cancel</button>} />
		<AlertDialogClose value="confirm" action={remove} render={…} />
	</AlertDialogContent>
</AlertDialog>
```

`confirm(options)` / `createConfirm()` are re-exported as UI SDK ships them.

## Scenarios

The old Dialog had no alert variant; these are UI SDK's and APG's:

| Scenario                                                       | Test                            |
| -------------------------------------------------------------- | ------------------------------- |
| Modal `alertdialog`, named, described; Cancel takes focus      | spec + contract (`alertdialog`) |
| An outside press is ignored; Escape cancels                    | spec + contract                 |
| A Close `action` returning a Promise keeps it open and pending | spec: Pending                   |
| `confirm()` resolves true / false for each row                 | spec: Confirm                   |
| Composed from the layers                                       | spec                            |

## Gaps

- UI SDK types `AlertDialogContent`'s children state with Dialog's state; the styled component
  reads it through a local `ContentState` alias. Type only, no backlog line.
