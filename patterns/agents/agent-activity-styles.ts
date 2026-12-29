import {
	brand,
	colors,
	font,
	media,
	motion,
	shape,
	size,
} from '@celados/glaze/tokens.stylex'
import { danger, success } from '@celados/glaze/tokens/status.stylex'
import * as stylex from '@stylexjs/stylex'

const canHover = '@media (hover: hover) and (pointer: fine)'

// Derived from beUI agent-activity/activity-row.tsx and index.tsx; see docs/provenance.md.
const pulse = stylex.keyframes({
	'0%, 100%': { opacity: 0.35 },
	'50%': { opacity: 0.8 },
})
export const activityStyles = stylex.create({
	root: { width: '100%', fontSize: size.subtitle, lineHeight: '20px' },
	status: {
		display: 'flex',
		height: 28,
		minWidth: 0,
		alignItems: 'center',
		color: colors.mutedForeground,
	},
	// ThinkingIndicator in the status row: the row owns the padding.
	workingIndicator: { paddingBlock: 0, paddingInline: 0 },
	trigger: {
		padding: 0,
		display: 'flex',
		height: 28,
		minWidth: 0,
		alignItems: 'center',
		gap: 6,
		borderRadius: shape.small,
		textAlign: 'left',
		fontVariationSettings: font.normal,
		color: {
			default: colors.mutedForeground,
			':hover': { default: null, [canHover]: colors.foreground },
		},
		outlineStyle: 'none',
		transitionProperty: 'color',
		transitionDuration: motion.colorFade,
		boxShadow: {
			default: 'none',
			':focus-visible': `0 0 0 2px ${colors.background}, 0 0 0 4px ${brand.focusRing}`,
		},
	},
	truncate: {
		minWidth: 0,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
	chevron: {
		display: 'inline-flex',
		flexShrink: 0,
		color: `color-mix(in oklab, ${colors.mutedForeground} 70%, transparent)`,
	},
	// The list's ScrollArea viewport. While the run works the stream glides up
	// by a transform inside a clipped box; once complete it scrolls (and gets a
	// ScrollArea scrollbar). Its height eases between the working cap and the
	// content when the run completes.
	viewport: {
		paddingRight: 4,
		transitionProperty: 'height',
		transitionDuration: { default: '220ms', [media.reduced]: '0ms' },
		transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
	},
	clipped: { overflow: 'hidden' },
	viewportSized: (height: string, mask: string | null) => ({
		height,
		maskImage: mask,
		WebkitMaskImage: mask,
	}),
	content: {
		position: 'relative',
		display: 'flex',
		flexDirection: 'column',
		gap: 2,
		paddingBlock: 8,
	},
	group: { display: 'flex', flexDirection: 'column', gap: 2 },
	row: {
		display: 'flex',
		minHeight: 28,
		alignItems: 'flex-start',
		gap: 10,
		borderRadius: shape.small,
		paddingInline: 6,
		paddingBlock: 4,
	},
	icon: {
		display: 'grid',
		width: 16,
		height: 16,
		flexShrink: 0,
		placeItems: 'center',
		color: `color-mix(in oklab, ${colors.mutedForeground} 70%, transparent)`,
	},
	stepIcon: { marginTop: 2 },
	label: {
		minWidth: 0,
		flex: 1,
		lineHeight: '20px',
		color: `color-mix(in oklab, ${colors.foreground} 90%, transparent)`,
	},
	pending: {
		color: `color-mix(in oklab, ${colors.mutedForeground} 55%, transparent)`,
	},
	meta: {
		flexShrink: 0,
		lineHeight: '20px',
		color: `color-mix(in oklab, ${colors.mutedForeground} 55%, transparent)`,
	},
	active: {
		position: 'relative',
		display: 'grid',
		width: 12,
		height: 12,
		placeItems: 'center',
	},
	activeHalo: {
		position: 'absolute',
		inset: 0,
		borderRadius: '50%',
		backgroundColor: `color-mix(in oklab, ${colors.foreground} 10%, transparent)`,
		animationName: { default: pulse, [media.reduced]: 'none' },
		animationDuration: '1.5s',
		animationIterationCount: 'infinite',
	},
	activeDot: {
		width: 6,
		height: 6,
		borderRadius: '50%',
		backgroundColor: `color-mix(in oklab, ${colors.foreground} 60%, transparent)`,
	},
	text: {
		borderRadius: shape.small,
		paddingInline: 6,
		paddingBlock: 4,
		lineHeight: '20px',
		color: colors.mutedForeground,
	},
	search: { alignItems: 'center', color: colors.mutedForeground },
	// Keep the presence owner alive after the last result leaves without adding a gap.
	emptyResults: { marginTop: -2 },
	results: {
		position: 'relative',
		display: 'flex',
		flexDirection: 'column',
		gap: 2,
		paddingLeft: 16,
	},
	result: {
		display: 'flex',
		minHeight: 28,
		alignItems: 'center',
		gap: 8,
		borderRadius: shape.small,
		paddingInline: 6,
		paddingBlock: 4,
		textAlign: 'left',
		// oxlint-disable-next-line glaze-stylex/focus-outline -- link variant composes resultLink :focus-visible ring; div variant not focusable
		outlineStyle: 'none',
		textDecoration: 'none',
		transitionProperty: 'color',
		transitionDuration: motion.colorFade,
	},
	resultLink: {
		boxShadow: {
			default: 'none',
			':focus-visible': `0 0 0 2px ${brand.focusRing}`,
		},
	},
	resultIcon: {
		display: 'grid',
		width: 20,
		height: 20,
		flexShrink: 0,
		placeItems: 'center',
		color: colors.mutedForeground,
	},
	resultTitle: {
		fontVariationSettings: font.semibold,
		color: `color-mix(in oklab, ${colors.foreground} 90%, transparent)`,
	},
	more: {
		paddingBlock: 4,
		paddingRight: 6,
		paddingLeft: 16,
		color: `color-mix(in oklab, ${colors.mutedForeground} 55%, transparent)`,
	},
	tool: {
		minHeight: 32,
		minWidth: 0,
		alignItems: 'center',
		paddingBlock: 2,
		lineHeight: '20px',
	},
	action: {
		flexShrink: 0,
		fontVariationSettings: font.normal,
		color: `color-mix(in oklab, ${colors.foreground} 90%, transparent)`,
	},
	target: {
		minWidth: 0,
		flex: 1,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
		borderRadius: shape.item,
		backgroundColor: `color-mix(in oklab, ${colors.muted} 80%, transparent)`,
		paddingInline: 10,
		paddingBlock: 4,
		fontFamily: font.mono,
		fontSize: size.caption,
		lineHeight: '16px',
		color: `color-mix(in oklab, ${colors.mutedForeground} 70%, transparent)`,
	},
	changes: {
		display: 'flex',
		flexShrink: 0,
		alignItems: 'center',
		gap: 8,
		fontFamily: font.mono,
		fontVariantNumeric: 'tabular-nums',
	},
	added: { color: success.text },
	removed: { color: danger.text },
	trace: {
		display: 'grid',
		minHeight: 32,
		gridTemplateColumns: '1rem auto minmax(0, 1fr)',
		alignItems: 'center',
		gap: 10,
		borderRadius: shape.small,
		paddingInline: 6,
		paddingBlock: 2,
	},
	numeric: { fontVariantNumeric: 'tabular-nums' },
})
