import { Avatar } from '@celados/glaze/avatar'

export default function AvatarColor() {
	return (
		<>
			<Avatar name="Gray Tile" />
			<Avatar name="Info Tile" color="info" />
			<Avatar name="Success Tile" color="success" />
			<Avatar name="Danger Tile" color="danger" />
		</>
	)
}
