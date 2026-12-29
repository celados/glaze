import { button } from '@celados/glaze/stylex/button'
import { toast } from '@celados/glaze/toast'

// Stands in for a request: it succeeds or fails after a second.
const save = (ok: boolean) =>
	new Promise<void>((resolve, reject) =>
		setTimeout(() => (ok ? resolve() : reject(new Error('offline'))), 1200),
	)

export default function ToastPromise() {
	const run = (ok: boolean) =>
		toast.promise(save(ok), {
			loading: 'Saving…',
			success: 'Saved',
			error: 'Could not save',
		})
	return (
		<>
			<button
				type="button"
				{...button({ variant: 'secondary' })}
				onClick={() => run(true)}
			>
				Save
			</button>
			<button
				type="button"
				{...button({ variant: 'secondary' })}
				onClick={() => run(false)}
			>
				Save offline
			</button>
		</>
	)
}
