import { IconRotateCw } from '@celados/glaze/icons'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import {
	brand,
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { Button } from '@ui-sdk/solid/button'
import { cropImage } from '@ui-sdk/solid/image'
import {
	ImageCropper,
	ImageCropperImage,
	ImageCropperRotate,
	ImageCropperSelection,
	ImageCropperViewport,
	ImageCropperZoom,
	type ImageCrop,
} from '@ui-sdk/solid/image-cropper'
import { createSignal, onSettled, Show } from 'solid-js'

const portrait = `data:image/svg+xml,${encodeURIComponent(
	`<svg xmlns="http://www.w3.org/2000/svg" width="720" height="480"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb38a"/><stop offset=".6" stop-color="#ff7a59"/><stop offset="1" stop-color="#c2410c"/></linearGradient><linearGradient id="h" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3b2a20"/><stop offset="1" stop-color="#1c130e"/></linearGradient></defs><rect width="720" height="480" fill="url(#s)"/><circle cx="560" cy="120" r="48" fill="#fff4e6" opacity=".85"/><path d="M0 360 140 280l120 70 140-110 160 120 160-80v220H0z" fill="#9a3412" opacity=".55"/><path d="M250 480c10-90 60-140 110-150h0c50 10 100 60 110 150z" fill="#1e3a8a"/><rect x="335" y="270" width="50" height="70" rx="20" fill="#e8a27c"/><ellipse cx="360" cy="220" rx="62" ry="74" fill="#f2b591"/><path d="M296 214c-4-60 30-98 68-98 44 0 72 34 66 96-10-30-28-46-50-52-30 16-60 24-84 54z" fill="url(#h)"/><circle cx="338" cy="226" r="5" fill="#2a1a12"/><circle cx="384" cy="226" r="5" fill="#2a1a12"/><path d="M344 258q16 12 32 0" stroke="#9a4a2e" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`,
)}`

const s = stylex.create({
	cropper: {
		display: 'flex',
		alignItems: 'center',
		gap: 22,
		width: '100%',
		maxWidth: 520,
	},
	viewport: {
		flex: 'none',
		width: 'min(176px, 46%)',
		aspectRatio: '1',
		padding: 12,
		borderRadius: shape.panel,
		backgroundColor: colors.background,
		boxShadow: `inset 0 0 0 1px ${colors.border}`,
	},
	image: {
		display: 'block',
		width: '100%',
		height: '100%',
		objectFit: 'contain',
	},
	selection: {
		borderRadius: shape.round,
		outlineWidth: { default: 2, ':focus-visible': 3 },
		outlineStyle: 'solid',
		outlineColor: {
			default: 'rgb(255 255 255 / 0.9)',
			':focus-visible': brand.focusRing,
		},
		boxShadow: `0 0 0 100vmax ${colors.scrim}`,
	},
	side: {
		display: 'flex',
		flexDirection: 'column',
		gap: 16,
		flex: 1,
		minWidth: 0,
	},
	profile: { display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 },
	avatar: {
		display: 'grid',
		placeItems: 'center',
		flex: 'none',
		width: 44,
		height: 44,
		borderRadius: shape.round,
		boxShadow: `0 0 0 2px ${colors.card}, 0 0 0 3px ${colors.border}`,
	},
	pop: {
		animationName: stylex.keyframes({ from: { scale: 0.8, opacity: 0 } }),
		animationDuration: motion.slowDuration,
	},
	empty: {
		backgroundColor: colors.muted,
		color: colors.mutedForeground,
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
	},
	text: { minWidth: 0 },
	line: {
		margin: 0,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
	name: {
		fontSize: typography.fontSize5,
		fontVariationSettings: font.semibold,
	},
	meta: { fontSize: typography.fontSize3, color: colors.mutedForeground },
	zoom: { display: 'flex', flexDirection: 'column', gap: 6 },
	zoomLabel: { fontSize: typography.fontSize3, color: colors.mutedForeground },
	range: { width: '100%', margin: 0, accentColor: brand.accent },
	actions: { display: 'flex', gap: 8 },
	save: { flex: 1, minWidth: 0 },
})

/** Frame mode: the round selection stays put, the image pans and zooms under it. */
export default function AvatarCrop() {
	const [crop, setCrop] = createSignal<ImageCrop>()
	const [avatar, setAvatar] = createSignal<string>()
	onSettled(() => () => {
		const current = avatar()
		if (current) URL.revokeObjectURL(current)
	})
	const save = async () => {
		const current = crop()
		if (!current) return
		const file = await cropImage(portrait, current, {
			width: 160,
			shape: 'circle',
		})
		const previous = avatar()
		if (previous) URL.revokeObjectURL(previous)
		setAvatar(URL.createObjectURL(file))
	}
	return (
		<ImageCropper
			{...stylex.props(s.cropper)}
			aria-label="Profile photo"
			src={portrait}
			mode="frame"
			aspectRatio={1}
			shape="circle"
			maxZoom={4}
			crop={crop()}
			onCropChange={setCrop}
		>
			<ImageCropperViewport {...stylex.props(s.viewport)}>
				<ImageCropperImage
					{...stylex.props(s.image)}
					alt="Portrait at sunset"
				/>
				<ImageCropperSelection {...stylex.props(s.selection)} />
			</ImageCropperViewport>
			<div {...stylex.props(s.side)}>
				<div {...stylex.props(s.profile)}>
					<Show
						when={avatar()}
						fallback={<span {...stylex.props(s.avatar, s.empty)}>MO</span>}
					>
						{(src) => (
							<img
								{...stylex.props(s.avatar, s.pop)}
								src={src()}
								alt="Your new avatar"
							/>
						)}
					</Show>
					<div {...stylex.props(s.text)}>
						<p {...stylex.props(s.line, s.name)}>Maya Okafor</p>
						<p {...stylex.props(s.line, s.meta)}>
							{avatar() ? 'Photo updated' : 'No photo yet'}
						</p>
					</div>
				</div>
				<label {...stylex.props(s.zoom)}>
					<span {...stylex.props(s.zoomLabel)}>Zoom</span>
					<ImageCropperZoom {...stylex.props(s.range)} />
				</label>
				<div {...stylex.props(s.actions)}>
					<ImageCropperRotate
						{...button({ variant: 'secondary', iconOnly: true })}
						aria-label="Rotate"
					>
						<IconRotateCw aria-hidden="true" {...buttonStyle().icon()} />
					</ImageCropperRotate>
					<Button {...button({}, s.save)} disabled={!crop()} onClick={save}>
						Save photo
					</Button>
				</div>
			</div>
		</ImageCropper>
	)
}
