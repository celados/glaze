import { button } from '@celados/glaze/stylex/button'
import { Button } from '@ui-sdk/solid/button'

const wait = (ms: number) =>
	new Promise<void>((resolve) => setTimeout(resolve, ms))

export default function SpinnerButton() {
	return (
		<Button {...button()} onClick={() => wait(1500)}>
			Save changes
		</Button>
	)
}
