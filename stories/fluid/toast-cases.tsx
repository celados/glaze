import * as stylex from '@stylexjs/stylex'
import { createSignal, onCleanup } from 'solid-js'

import { createToaster, ToastRegion } from '../../src/components/toast'
import { button } from '../../src/stylex/button'
import { Readout } from './input-story'

// Review states of the UI SDK Toast (docs/ui-sdk-migration/components/toast.md).
// Each story keeps a queue of its own (`createToaster()`), so their toasts
// never mix. The e2e is tests/storybook/toast.spec.ts and
// tests/conformance/toast.contract.ts.

const styles = stylex.create({
	stage: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
})

const secondary = () => button({ variant: 'secondary' })

function useToaster() {
	const toast = createToaster()
	onCleanup(() => toast.dismiss())
	return toast
}

/** `toast(title, { description })`: the stack in the bottom-right corner. */
export function ToastDefault() {
	const toast = useToaster()
	let count = 0
	return (
		<div {...stylex.attrs(styles.stage)}>
			<button
				type="button"
				{...secondary()}
				onClick={() => {
					count += 1
					toast(`Event ${count} created`, {
						description: 'Friday, June 12 at 10:00 AM',
					})
				}}
			>
				Create event
			</button>
			<ToastRegion toaster={toast} />
		</div>
	)
}

/** `toast.success`, `.info`, `.warning`, `.error`, `.loading`: a glyph each. */
export function ToastTypes() {
	const toast = useToaster()
	return (
		<div {...stylex.attrs(styles.stage)}>
			<button
				type="button"
				{...secondary()}
				onClick={() => toast.success('Changes saved')}
			>
				Success
			</button>
			<button
				type="button"
				{...secondary()}
				onClick={() => toast.info('A new version is out')}
			>
				Info
			</button>
			<button
				type="button"
				{...secondary()}
				onClick={() => toast.warning('Storage almost full')}
			>
				Warning
			</button>
			<button
				type="button"
				{...secondary()}
				onClick={() => toast.error('Upload failed')}
			>
				Error
			</button>
			<button
				type="button"
				{...secondary()}
				onClick={() => toast.loading('Uploading…')}
			>
				Loading
			</button>
			<ToastRegion toaster={toast} />
		</div>
	)
}

/** An `action` (Undo) and a `cancel`; both run their callbacks and dismiss. */
export function ToastActions() {
	const toast = useToaster()
	const [log, setLog] = createSignal('none')
	return (
		<div {...stylex.attrs(styles.stage)}>
			<button
				type="button"
				{...secondary()}
				onClick={() =>
					toast('Message archived', {
						duration: Number.POSITIVE_INFINITY,
						action: { label: 'Undo', onAction: () => setLog('undone') },
						cancel: { label: 'Dismiss', onCancel: () => setLog('dismissed') },
					})
				}
			>
				Archive
			</button>
			<Readout name="log">{log()}</Readout>
			<ToastRegion toaster={toast} />
		</div>
	)
}

/** `toast.promise`: loading, then success or error, in place. */
export function ToastPromise() {
	const toast = useToaster()
	let settle: ((ok: boolean) => void) | undefined
	return (
		<div {...stylex.attrs(styles.stage)}>
			<button
				type="button"
				{...secondary()}
				onClick={() =>
					toast.promise(
						new Promise<void>((resolve, reject) => {
							settle = (ok) => (ok ? resolve() : reject(new Error('offline')))
						}),
						{ loading: 'Saving…', success: 'Saved', error: 'Could not save' },
					)
				}
			>
				Save
			</button>
			<button
				type="button"
				data-testid="resolve"
				{...secondary()}
				onClick={() => settle?.(true)}
			>
				Resolve
			</button>
			<button
				type="button"
				data-testid="reject"
				{...secondary()}
				onClick={() => settle?.(false)}
			>
				Reject
			</button>
			<ToastRegion toaster={toast} />
		</div>
	)
}

export type Side = 'top' | 'bottom'
export type Align = 'start' | 'center' | 'end'

/** `side` and `align`: the region's corner or edge. */
export function ToastPosition(props: { side: Side; align: Align }) {
	const toast = useToaster()
	return (
		<div {...stylex.attrs(styles.stage)}>
			<button
				type="button"
				{...secondary()}
				onClick={() => toast(`On the ${props.side} ${props.align}`)}
			>
				Show
			</button>
			<ToastRegion toaster={toast} side={props.side} align={props.align} />
		</div>
	)
}

/** `closeLabel`: an × on every toast, named in the page's language. */
export function ToastCloseButton() {
	const toast = useToaster()
	return (
		<div {...stylex.attrs(styles.stage)}>
			<button
				type="button"
				{...secondary()}
				onClick={() =>
					toast('Invite sent', { duration: Number.POSITIVE_INFINITY })
				}
			>
				Invite
			</button>
			<ToastRegion toaster={toast} closeLabel="Dismiss" />
		</div>
	)
}

/** `expanded`: the stack stays fanned out. */
export function ToastExpanded() {
	const toast = useToaster()
	return (
		<div {...stylex.attrs(styles.stage)}>
			<button
				type="button"
				{...secondary()}
				onClick={() => {
					toast('Photos uploaded', { duration: Number.POSITIVE_INFINITY })
					toast('Invoice sent', {
						description: 'Inès Moreau · $240.00',
						duration: Number.POSITIVE_INFINITY,
					})
					toast('Changes saved', { duration: Number.POSITIVE_INFINITY })
				}}
			>
				Show three
			</button>
			<ToastRegion toaster={toast} expanded />
		</div>
	)
}
