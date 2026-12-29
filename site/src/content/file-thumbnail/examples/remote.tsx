import { FileThumbnail } from '@celados/glaze/file-thumbnail'

const photo =
	"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Crect width='160' height='160' fill='%23f5f5f4'/%3E%3Ccircle cx='80' cy='64' r='28' fill='%23a8a29e'/%3E%3Crect x='36' y='104' width='88' height='40' rx='20' fill='%23a8a29e'/%3E%3C/svg%3E"

export default function FileThumbnailRemote() {
	return (
		<>
			<FileThumbnail
				size={80}
				file={{
					url: photo,
					mediaType: 'image/svg+xml',
					filename: 'avatar.svg',
				}}
			/>
			<FileThumbnail
				size={80}
				file={{
					url: 'https://example.com/report.pdf',
					mediaType: 'application/pdf',
					filename: 'report.pdf',
				}}
			/>
		</>
	)
}
