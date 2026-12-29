import { IconPlus } from '@celados/glaze/icons'
import { InputMessage } from '@celados/glaze/input-message'
import { button, buttonStyle } from '@celados/glaze/stylex/button'

export default function InputMessageLeftSlot() {
	return (
		<div style={{ width: '100%' }}>
			<InputMessage
				leftSlot={
					<button
						type="button"
						aria-label="Attach"
						{...button({ variant: 'ghost', size: 'compact', iconOnly: true })}
					>
						<IconPlus {...buttonStyle().icon()} />
					</button>
				}
			/>
		</div>
	)
}
