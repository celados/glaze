import { IconChevronDown } from '@celados/glaze/icons'
import { InputMessage } from '@celados/glaze/input-message'
import { button, buttonStyle } from '@celados/glaze/stylex/button'

export default function InputMessageRightSlot() {
	return (
		<div style={{ width: '100%' }}>
			<InputMessage
				rightSlot={
					<button
						type="button"
						{...button({
							variant: 'ghost',
							size: 'compact',
							trailingIcon: true,
						})}
					>
						Sonnet 4.6
						<IconChevronDown {...buttonStyle().icon()} />
					</button>
				}
			/>
		</div>
	)
}
