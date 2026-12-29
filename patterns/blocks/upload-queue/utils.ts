export type FileUploadStatus = 'queued' | 'uploading' | 'success' | 'error'
export type FileUploadItem = {
	id: string
	name: string
	size: number
	type?: string
	progress?: number
	status?: FileUploadStatus
	error?: string
	file?: File
}
export function clampUploadProgress(
	value: number | undefined,
	status: FileUploadStatus,
) {
	if (status === 'success') return 100
	if (value === undefined || Number.isNaN(value)) return 0
	return Math.max(0, Math.min(100, value))
}
export function formatUploadBytes(bytes: number) {
	if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
	const units = ['B', 'KB', 'MB', 'GB', 'TB'],
		exponent = Math.min(
			Math.floor(Math.log(bytes) / Math.log(1024)),
			units.length - 1,
		),
		value = bytes / 1024 ** exponent
	return `${value >= 10 || exponent === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[exponent]}`
}
export function uploadFileKind(item: FileUploadItem) {
	const extension = item.name.includes('.')
		? item.name.split('.').pop()
		: undefined
	if (extension) return extension.toUpperCase()
	if (item.type) return item.type.split('/').pop()?.toUpperCase()
	return 'FILE'
}
export function uploadFileIcon(item: FileUploadItem) {
	const extension = item.name.includes('.')
			? item.name.split('.').pop()?.toLowerCase()
			: '',
		type = item.type ?? ''
	if (type.startsWith('image/')) return 'image'
	if (type.startsWith('video/')) return 'video'
	if (type.startsWith('audio/')) return 'audio'
	if (
		type.includes('zip') ||
		type.includes('compressed') ||
		['zip', 'rar', '7z', 'tar', 'gz'].includes(extension ?? '')
	)
		return 'archive'
	if (
		type.includes('spreadsheet') ||
		type.includes('excel') ||
		['csv', 'xls', 'xlsx'].includes(extension ?? '')
	)
		return 'spreadsheet'
	if (
		type.includes('pdf') ||
		type.startsWith('text/') ||
		['pdf', 'doc', 'docx', 'md', 'txt'].includes(extension ?? '')
	)
		return 'text'
	if (
		[
			'css',
			'html',
			'js',
			'jsx',
			'json',
			'mdx',
			'ts',
			'tsx',
			'xml',
			'yaml',
			'yml',
		].includes(extension ?? '')
	)
		return 'code'
	return 'file'
}
