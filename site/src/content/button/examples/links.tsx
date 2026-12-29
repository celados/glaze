import { Button } from '@celados/glaze/button'
import { IconArrowRight } from '@celados/glaze/icons'

export default function ButtonLinks() {
	return (
		<>
			<Button
				trailingIcon={IconArrowRight}
				label="Get started"
				render={(p) => <a {...p} href="#get-started" />}
			/>
			<Button
				variant="tertiary"
				label="Read the docs"
				render={(p) => <a {...p} href="#docs" />}
			/>
			<Button
				variant="link"
				label="Edit rules"
				render={(p) => <a {...p} href="#rules" />}
			/>
			<Button
				variant="secondary"
				label="Unavailable"
				disabled
				render={(p) => <a {...p} />}
			/>
		</>
	)
}
