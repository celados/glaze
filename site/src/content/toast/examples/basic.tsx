import { button } from '@celados/glaze/stylex/button'
import { toast } from '@celados/glaze/toast'

export default function ToastBasic() {
	let count = 0
	return (
		<button
			type="button"
			{...button({ variant: 'secondary' })}
			onClick={() => {
				count += 1
				toast(`Event ${count} created`, {
					description: 'Friday, June 12 at 10:00 AM',
				})
			}}
		>
			Create event
		</button>
	)
}
