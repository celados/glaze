import { button } from '@celados/glaze/stylex/button'
import { createToaster, ToastRegion } from '@celados/glaze/toast'

export default function ToastPosition() {
	const toast = createToaster()
	return (
		<>
			<button
				type="button"
				{...button({ variant: 'secondary' })}
				onClick={() => toast('Link copied')}
			>
				Copy link
			</button>
			<ToastRegion toaster={toast} side="top" align="center" />
		</>
	)
}
