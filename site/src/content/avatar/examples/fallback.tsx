import { Avatar } from '@celados/glaze/avatar'

export default function AvatarFallback() {
	return (
		<>
			<Avatar name="Margaret Hamilton" />
			<Avatar name="Broken Image" src="data:image/png;base64,broken" />
			<Avatar name="Custom" initials="C" />
		</>
	)
}
