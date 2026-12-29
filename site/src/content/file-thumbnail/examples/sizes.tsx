import { FileThumbnail } from '@celados/glaze/file-thumbnail'

const file = {
	url: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cdefs%3E%3ClinearGradient id='a' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%23c7d2fe'/%3E%3Cstop offset='1' stop-color='%23fbcfe8'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='160' height='160' fill='url(%23a)'/%3E%3C/svg%3E",
	mediaType: 'image/svg+xml',
}

export default function FileThumbnailSizes() {
	return (
		<>
			<FileThumbnail file={file} size={40} />
			<FileThumbnail file={file} size={64} />
			<FileThumbnail file={file} size={96} />
			<FileThumbnail file={file} size={96} radius={48} />
		</>
	)
}
