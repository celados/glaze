import { Avatar } from '@celados/glaze/avatar'
import { avatarStyle } from '@celados/glaze/stylex/avatar'

const photo = `data:image/svg+xml,${encodeURIComponent(
	'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6B97FF"/><stop offset="1" stop-color="#F59E0B"/></linearGradient></defs><rect width="64" height="64" fill="url(#g)"/></svg>',
)}`

export default function AvatarGroup() {
	return (
		<div role="group" aria-label="Reviewers" {...avatarStyle().group()}>
			<Avatar stacked name="Ada Lovelace" src={photo} />
			<Avatar stacked name="Grace Hopper" />
			<Avatar stacked name="Alan Turing" color="info" />
			<Avatar stacked name="3 more" initials="+3" />
		</div>
	)
}
