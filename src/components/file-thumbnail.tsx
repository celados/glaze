import type { JSX } from '@solidjs/web'

import { createEffect, createSignal, omit, onSettled, Show } from 'solid-js'

import type { StyleArg } from '../stylex/compose'

import { mergeStyle } from '../stylex/compose'
import { fileThumbnailStyle } from '../stylex/file-thumbnail'

// Imports pdfjs-dist on first PDF, caches the module, and points the worker at
// the matching CDN build, so consumers need no bundler-side worker config.
// pdfjs-dist is an optional peer: the module shape is typed locally (never
// `typeof import('pdfjs-dist')`) so consumers without it still type-check.
// Sites whose CSP blocks jsDelivr call `setPdfWorkerSrc` with a worker they host
// themselves (copy `pdfjs-dist/build/pdf.worker.min.mjs` to `public/`).
type PdfjsModule = {
	version: string
	GlobalWorkerOptions: { workerSrc: string }
	getDocument(source: { data: ArrayBuffer }): {
		promise: Promise<{
			getPage(n: number): Promise<{
				getViewport(options: { scale: number }): {
					width: number
					height: number
				}
				render(options: {
					canvas: HTMLCanvasElement
					viewport: { width: number; height: number }
				}): { promise: Promise<void> }
			}>
		}>
	}
}
let pdfjsPromise: Promise<PdfjsModule> | null = null
let pdfWorkerSrc: string | null = null

/**
 * Points PDF rendering at a worker the site hosts itself, in place of the
 * jsDelivr build. Already loaded: the next PDF uses the new worker.
 */
export function setPdfWorkerSrc(src: string) {
	pdfWorkerSrc = src
	void pdfjsPromise?.then((mod) => {
		mod.GlobalWorkerOptions.workerSrc = src
	})
}

export async function loadPdfjs(): Promise<PdfjsModule> {
	if (!pdfjsPromise)
		// @ts-ignore -- optional peer: unresolved (TS2307) when not installed
		pdfjsPromise = (import('pdfjs-dist') as Promise<PdfjsModule>).then(
			(mod) => {
				if (pdfWorkerSrc) mod.GlobalWorkerOptions.workerSrc = pdfWorkerSrc
				else if (!mod.GlobalWorkerOptions.workerSrc)
					mod.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${mod.version}/build/pdf.worker.min.mjs`
				return mod
			},
		)
	return pdfjsPromise
}

export async function renderPdfFirstPage(
	file: File,
	targetWidth: number,
): Promise<string> {
	const pdfjs = await loadPdfjs()
	const buffer = await file.arrayBuffer()
	const pdf = await pdfjs.getDocument({ data: buffer }).promise
	const page = await pdf.getPage(1)
	const base = page.getViewport({ scale: 1 })
	const scale = (targetWidth * 2) / base.width // 2x for retina
	const viewport = page.getViewport({ scale })
	const canvas = document.createElement('canvas')
	canvas.width = viewport.width
	canvas.height = viewport.height
	await page.render({ canvas, viewport }).promise
	return canvas.toDataURL('image/png')
}

/**
 * A file that lives at a URL: an attachment loaded back from a saved
 * conversation, or one the assistant produced. The shape of the AI SDK's file
 * part, so those pass straight in.
 */
export type RemoteFile = {
	url: string
	mediaType: string
	filename?: string
}

type FileThumbnailOwn = {
	/**
	 * A `File` from an input, or a `{ url, mediaType }` file that lives at a URL.
	 * Remote images show (and fall back to the document glyph when they fail to
	 * load); other remote types get the document glyph, never a spinner.
	 */
	file: File | RemoteFile
	/** Side length of the square thumbnail in pixels. */
	size: number
	/**
	 * Explicit corner radius for a known nested inset. Defaults to the active
	 * shape's regular image/control radius.
	 */
	radius?: number
	class?: string
	/** StyleX overrides on the root, composed after Glaze's. */
	styles?: StyleArg
}

/** Native attributes and handlers land on the root `<div>`. */
export type FileThumbnailProps = Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	keyof FileThumbnailOwn | 'children' | 'ref'
> &
	FileThumbnailOwn

function isRemote(file: File | RemoteFile): file is RemoteFile {
	return 'url' in file
}

/**
 * Fluid Functionalism FileThumbnail: a read-only square preview of a File or a
 * remote file.
 * Images fill it (object-fit cover); a PDF renders its first page through
 * pdfjs-dist, an optional peer; while either resolves a spinner shows, and a
 * file with no renderable preview gets a document glyph.
 */
export function FileThumbnail(props: FileThumbnailProps) {
	const native = omit(
		props,
		'file',
		'size',
		'radius',
		'class',
		'styles',
		'style',
	)
	// Only a local File can be read: object URLs and the PDF render need its bytes.
	const local = () => (isRemote(props.file) ? null : props.file)
	const remote = () => {
		const file = props.file
		return isRemote(file) ? file : null
	}
	const type = () => local()?.type ?? remote()!.mediaType
	const name = () => local()?.name ?? remote()!.filename ?? 'Attachment'
	// A remote media type may be the bare top-level segment ("image").
	const isImage = () => type() === 'image' || type().startsWith('image/')
	const isPdf = () => local() !== null && type() === 'application/pdf'

	// The blob URL is created and revoked in one effect, so a re-run (a new file)
	// never leaves a stale revoked URL behind.
	const [imageUrl, setImageUrl] = createSignal<string | null>(null)
	createEffect(
		() => ({ image: isImage(), file: local() }),
		({ image, file }) => {
			if (!image || !file) {
				// A file that swaps type on the same mount must not keep a revoked URL.
				setImageUrl(null)
				return
			}
			const url = URL.createObjectURL(file)
			setImageUrl(url)
			return () => URL.revokeObjectURL(url)
		},
	)

	// Rendering a PDF is async: a loading state is unavoidable, and a file pdf.js
	// cannot open (corrupt, encrypted, worker blocked) falls back to the glyph.
	const [pdfUrl, setPdfUrl] = createSignal<string | null>(null)
	const [pdfError, setPdfError] = createSignal(false)
	createEffect(
		() => ({ pdf: isPdf(), file: local(), size: props.size }),
		({ pdf, file, size }) => {
			setPdfError(false)
			if (!pdf || !file) {
				setPdfUrl(null)
				return
			}
			let cancelled = false
			renderPdfFirstPage(file, size)
				.then((url) => {
					if (!cancelled) setPdfUrl(url)
				})
				.catch(() => {
					if (!cancelled) setPdfError(true)
				})
			return () => {
				cancelled = true
			}
		},
	)

	// A remote image can fail to load (an expired signed URL in a saved
	// conversation); a local object URL cannot. The URL that failed is
	// remembered, and the document glyph shows in its place.
	const [failedUrl, setFailedUrl] = createSignal<string | null>(null)
	const remoteUrl = () => {
		const file = remote()
		return file && isImage() ? file.url : null
	}
	const shownImageUrl = () => {
		const file = remote()
		if (!file) return imageUrl()
		const url = remoteUrl()
		return url !== null && url !== failedUrl() ? url : null
	}

	const previewUrl = () => shownImageUrl() ?? pdfUrl()
	// The spinner shows only while a local preview is genuinely pending; remote
	// files and anything that cannot produce a preview get the generic glyph.
	const pending = () =>
		(isImage() && local() !== null && !imageUrl()) ||
		(isPdf() && !pdfUrl() && !pdfError())
	const glyph = () => Math.max(16, props.size * 0.35)
	const parts = () =>
		fileThumbnailStyle({ size: props.size, radius: props.radius })
	const attrs = () => parts().root(props.styles)
	return (
		<div
			{...native}
			{...attrs()}
			class={[attrs().class, props.class].filter(Boolean).join(' ')}
			style={mergeStyle(attrs().style, props.style)}
		>
			<Show
				when={previewUrl()}
				fallback={
					<Show
						when={pending()}
						fallback={
							<div role="img" aria-label={name()} {...parts().glyph()}>
								<svg
									width={glyph()}
									height={glyph()}
									viewBox="0 0 24 24"
									fill="none"
									stroke="currentColor"
									stroke-width="1.5"
									stroke-linecap="round"
									stroke-linejoin="round"
									aria-hidden="true"
									{...parts().svg()}
								>
									<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
									<path d="M14 3v5h5" />
								</svg>
							</div>
						}
					>
						<div {...parts().center()}>
							<div
								role="status"
								aria-label="Loading preview"
								{...parts().spinner()}
							/>
						</div>
					</Show>
				}
			>
				{(url) => (
					<PreviewImage
						src={url()}
						alt={name()}
						onFail={() => {
							const failed = remoteUrl()
							if (failed) setFailedUrl(failed)
						}}
						{...parts().image()}
					/>
				)}
			</Show>
		</div>
	)
}

/**
 * The preview `<img>`. A server-rendered image starts loading before the page
 * hydrates, so its `error` event can fire before `onError` is attached: at
 * mount, an image that already finished without pixels counts as failed.
 */
function PreviewImage(props: {
	src: string
	alt: string
	onFail: () => void
	class?: string
	style?: JSX.CSSProperties | string
}) {
	let image: HTMLImageElement | undefined
	onSettled(() => {
		if (!image?.complete || image.naturalWidth > 0) return
		// `decode()` rejects only for an image that is broken (an SVG without an
		// intrinsic size also reports a natural width of 0).
		image.decode().catch(() => props.onFail())
	})
	return (
		<img
			ref={(element: HTMLImageElement) => {
				image = element
			}}
			src={props.src}
			alt={props.alt}
			onError={() => props.onFail()}
			class={props.class}
			style={props.style}
		/>
	)
}
