import { Button } from '@celados/glaze/button'
import { IconLoader } from '@celados/glaze/icons'

const wait = (ms: number) =>
	new Promise<void>((resolve) => setTimeout(resolve, ms))

export default function ButtonLoading() {
	return (
		<>
			<Button label="Click me" onClick={() => wait(2000)} />
			<Button
				variant="secondary"
				leadingIcon={IconLoader}
				label="Saving"
				loading
			/>
			<Button label="Disabled" disabled />
		</>
	)
}
