export type AttachmentUploadKind = 'file' | 'link' | 'image' | 'audio'
export type AttachmentRejectReason = 'too-large' | 'max-files'
export type AttachmentUploadStatus =
	| 'idle'
	| 'uploading'
	| 'complete'
	| 'failed'
export type AttachmentUploadItem = {
	id: string
	name: string
	kind: AttachmentUploadKind
	size?: number
	href?: string
	previewUrl?: string
	currentTime?: number
	duration?: number
	status?: AttachmentUploadStatus
	error?: string
	file?: File
}
export const attachmentWaveform = [
	18, 31, 24, 39, 30, 43, 27, 18, 9, 29, 38, 24, 34, 18, 26, 37, 21, 14, 7, 11,
	22, 35, 18, 26, 41, 29, 17, 33,
]
export function formatAttachmentBytes(bytes: number | undefined) {
	if (bytes === undefined || !Number.isFinite(bytes) || bytes <= 0) return null
	const units = ['B', 'KB', 'MB', 'GB'],
		exponent = Math.min(
			Math.floor(Math.log(bytes) / Math.log(1024)),
			units.length - 1,
		),
		value = bytes / 1024 ** exponent
	return `${value >= 10 || exponent === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[exponent]}`
}
export function formatAttachmentDuration(seconds: number | undefined) {
	const safe = Math.max(0, Math.round(seconds ?? 0))
	return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`
}
export function formatAttachmentMaxSize(bytes: number) {
	const mb = bytes / (1024 * 1024)
	return `${Number.isInteger(mb) ? mb : mb.toFixed(1)} MB`
}
export function attachmentKind(file: File): AttachmentUploadKind {
	return file.type.startsWith('image/')
		? 'image'
		: file.type.startsWith('audio/')
			? 'audio'
			: 'file'
}
export const attachmentImageSource = (item: AttachmentUploadItem) =>
	item.kind === 'image' ? (item.previewUrl ?? item.href) : undefined
export function partitionAttachmentFiles(
	files: File[],
	remaining: number,
	maxSize: number,
	multiple: boolean,
) {
	const fitting = files.filter((file) => file.size <= maxSize),
		slots = multiple ? remaining : Math.min(1, remaining)
	return {
		accepted: fitting.slice(0, slots),
		oversized: files.filter((file) => file.size > maxSize),
		excess: fitting.slice(slots),
	}
}
