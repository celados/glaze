import { button } from '@celados/glaze/stylex/button'
import { toast } from '@celados/glaze/toast'

export default function ToastActions() {
	return (
		<button
			type="button"
			{...button({ variant: 'secondary' })}
			onClick={() =>
				toast('Message archived', {
					action: {
						label: 'Undo',
						onAction: () => toast('Message restored'),
					},
					cancel: { label: 'Dismiss' },
				})
			}
		>
			Archive
		</button>
	)
}
