import { createToaster, ToastRegion } from '../../../../src/components/toast'

export const claim = '[data-slot]'

const toaster = createToaster()

export function Fixture() {
	return (
		<>
			<button
				type="button"
				onClick={() =>
					toaster('Fixture toast', { description: 'After hydration' })
				}
			>
				Show fixture toast
			</button>
			<ToastRegion toaster={toaster} aria-label="Fixture notifications" />
		</>
	)
}
