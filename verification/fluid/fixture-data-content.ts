// Scenario data of the content components (badge, banner, card) of the Fluid fixture, imported by the Glaze fixtures so every
// render has identical text and states. Keep it framework-free.

export const contentCases = [
	'fluid-badge',
	'fluid-banner',
	'fluid-card',
] as const
export type ContentCase = (typeof contentCases)[number]

export const badgeColorNames = [
	'gray',
	'red',
	'orange',
	'amber',
	'yellow',
	'lime',
	'green',
	'emerald',
	'teal',
	'cyan',
	'blue',
	'indigo',
	'violet',
	'purple',
	'fuchsia',
	'pink',
	'rose',
] as const
export type BadgeColorName = (typeof badgeColorNames)[number]

export const badgeLabel = (color: string) =>
	color.charAt(0).toUpperCase() + color.slice(1)

// Lucide glyphs the content cases pass as `icon` props (stroke attributes stay
// on the <svg>, as in fixture-data.ts).
export type ContentIconShape =
	| { tag: 'path'; d: string }
	| { tag: 'circle'; cx: number; cy: number; r: number }
	| {
			tag: 'rect'
			x: number
			y: number
			width: number
			height: number
			rx: number
	  }

export const contentIcons = {
	user: [
		{ tag: 'path', d: 'M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2' },
		{ tag: 'circle', cx: 12, cy: 7, r: 4 },
	],
	mail: [
		{ tag: 'path', d: 'm22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7' },
		{ tag: 'rect', x: 2, y: 4, width: 20, height: 16, rx: 2 },
	],
	search: [
		{ tag: 'path', d: 'm21 21-4.34-4.34' },
		{ tag: 'circle', cx: 11, cy: 11, r: 8 },
	],
	bell: [
		{ tag: 'path', d: 'M10.268 21a2 2 0 0 0 3.464 0' },
		{
			tag: 'path',
			d: 'M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326',
		},
	],
	folder: [
		{
			tag: 'path',
			d: 'M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z',
		},
	],
	plus: [
		{ tag: 'path', d: 'M5 12h14' },
		{ tag: 'path', d: 'M12 5v14' },
	],
} satisfies Record<string, ContentIconShape[]>
export type ContentIconName = keyof typeof contentIcons

// Card modes: one case, several layouts (`?mode=`).
export const cardModes = [
	'list',
	'grid',
	'separated',
	'inline',
	'media',
	'inline-image',
	'standalone',
] as const
export type CardMode = (typeof cardModes)[number]

const svg = (body: string, width: number, height: number) =>
	`data:image/svg+xml,${encodeURIComponent(
		`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`,
	)}`

/** A deterministic 16:9 picture: the same data URI renders on both sides. */
export const cardImage = svg(
	'<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6B97FF"/><stop offset="1" stop-color="#C4B5FD"/></linearGradient></defs><rect width="640" height="360" fill="url(#g)"/><circle cx="470" cy="110" r="64" fill="#fff" fill-opacity=".4"/><path d="M0 360 160 200l110 110 90-70 280 120z" fill="#171717" fill-opacity=".25"/>',
	640,
	360,
)
export const cardLogos: [string, string] = [
	svg(
		'<rect width="44" height="44" rx="10" fill="#171717"/><circle cx="22" cy="22" r="10" fill="#fff"/>',
		44,
		44,
	),
	svg(
		'<rect width="44" height="44" rx="10" fill="#6B97FF"/><path d="M12 30 22 12l10 18z" fill="#fff"/>',
		44,
		44,
	),
]

export type CardRow = {
	key: string
	eyebrow?: string
	title: string
	description: string
	icon: ContentIconName
	/** Footer button label. */
	action: string
}

export const cardRows: CardRow[] = [
	{
		key: 'notifications',
		eyebrow: 'Settings',
		title: 'Notifications',
		description: 'Choose what reaches your inbox.',
		icon: 'bell',
		action: 'Manage',
	},
	{
		key: 'profile',
		title: 'Profile',
		description: 'Name, photo and public details.',
		icon: 'user',
		action: 'Edit',
	},
	{
		key: 'billing',
		eyebrow: 'Account',
		title: 'Billing',
		description: 'Plans, invoices and payment methods.',
		icon: 'folder',
		action: 'Open',
	},
	{
		key: 'search',
		title: 'Search',
		description: 'Indexing, filters and saved queries.',
		icon: 'search',
		action: 'Configure',
	},
]
export const cardSelectedInitial = 1

export const cardFeatures = [
	{
		icon: 'mail',
		title: 'Email digests',
		description: 'A summary every Monday.',
	},
	{ icon: 'bell', title: 'Push alerts', description: 'Only for mentions.' },
] as const satisfies readonly {
	icon: ContentIconName
	title: string
	description: string
}[]

export const bannerStatuses = [
	'default',
	'info',
	'success',
	'warning',
	'error',
] as const
export const bannerContrasts = ['low', 'high'] as const

// Banner modes: `default` is the status matrix, `detail` the text and action
// layouts, `fixed` a full-bleed bar, `motion` / `fixed-motion` a toggled banner
// above content (appear and dismiss).
export const bannerModes = [
	'default',
	'detail',
	'fixed',
	'motion',
	'fixed-motion',
] as const
export type BannerMode = (typeof bannerModes)[number]

export const bannerCopy = {
	title: (status: string, contrast: string) =>
		`${status.charAt(0).toUpperCase()}${status.slice(1)} ${contrast}`,
	detailTitle: 'Scheduled maintenance',
	detailDescription:
		'The dashboard will be read-only on Saturday from 02:00 to 04:00 UTC while we migrate the database.',
	shortTitle: 'Your trial ends in 3 days',
	narrowTitle: 'A new version is available',
	motionTitle: 'Changes saved',
	motionDescription: 'Everyone with access sees the update right away.',
	content: 'Content below the banner moves up as it closes.',
	toggle: 'Toggle banner',
} as const
