import { Avatar } from '../../../../src/components/avatar'

// The fallback leaves once the picture loads (UI SDK), so only the roots are claimed.
export const claim = '[data-slot="avatar"]'

const photo = `data:image/svg+xml,${encodeURIComponent(
	'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><rect width="8" height="8" fill="#6B97FF"/></svg>',
)}`

export function Fixture() {
	return (
		<section data-testid="avatars">
			<Avatar name="Avatar picture" src={photo} />
			<Avatar name="Avatar initials" />
		</section>
	)
}
