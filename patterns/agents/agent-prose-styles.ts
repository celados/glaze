import { colors, font, shape } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
/**
 * Descendant recipes from pinned message-bubble.tsx:158 and
 * streaming-response.tsx:170.
 */
export const agentProseStyles = stylex.create({
	ghost: { paddingInline: 0, paddingBlock: 0 },
	link: {
		fontVariationSettings: font.normal,
		textDecorationLine: 'underline',
		textUnderlineOffset: 4,
	},
	code: {
		borderRadius: shape.mark,
		paddingInline: 4,
		paddingBlock: 2,
		fontFamily: font.mono,
		fontSize: '.9em',
	},
	bubbleCode: {
		backgroundColor: `color-mix(in oklab, ${colors.background} 60%, transparent)`,
	},
	responseCode: { backgroundColor: colors.muted },
	unordered: { listStyleType: 'disc', paddingLeft: 20 },
	ordered: { listStyleType: 'decimal', paddingLeft: 20 },
	bubbleList: { marginBlock: 8 },
	responseList: { marginBlock: 12 },
	responseListRow: { marginBlockStart: 0, marginBlockEnd: 4 },
	bubbleParagraph: { marginTop: 8 },
	responseParagraph: { marginTop: 12 },
	// FF scrolls the `<pre>` natively (overflow-x-auto). This recipe restyles
	// another renderer's HTML, with no Solid parts to compose a ScrollArea
	// into, so long lines wrap instead (Glaze shows no native scrollbar).
	// Markdown rendered by Glaze's `Markdown` scrolls code in ScrollArea.
	pre: {
		whiteSpace: 'pre-wrap',
		overflowWrap: 'anywhere',
		borderRadius: shape.container,
		padding: 12,
	},
	bubblePre: {
		marginBlock: 8,
		backgroundColor: `color-mix(in oklab, ${colors.background} 60%, transparent)`,
	},
	responsePre: {
		marginBlock: 12,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		backgroundColor: `color-mix(in oklab, ${colors.muted} 45%, transparent)`,
	},
	responsePreCode: {
		backgroundColor: 'transparent',
		paddingInline: 0,
		paddingBlock: 0,
	},
})
