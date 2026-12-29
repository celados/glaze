import type { Meta } from 'storybook-solidjs-vite'

import * as stylex from '@stylexjs/stylex'

import { ProjectFolder } from '../../../patterns/blocks/project-folder'
import { colors } from '../../../src/styles/tokens.stylex'
import { previewStory } from '../../previews/preview-story'

const s = stylex.create({
	folder: {
		display: 'flex',
		minHeight: 320,
		width: '100%',
		alignItems: 'center',
		justifyContent: 'center',
		paddingInline: 24,
		paddingBlock: 40,
	},
	paper: {
		position: 'relative',
		display: 'block',
		height: '100%',
		width: '100%',
	},
	moss: { backgroundColor: 'oklch(90.5% 0.093 164.15)' },
	clay: { backgroundColor: 'oklch(90.1% 0.076 70.697)' },
	sky: { backgroundColor: 'oklch(90.1% 0.058 230.902)' },
	lilac: { backgroundColor: 'oklch(89.4% 0.057 293.283)' },
	sand: { backgroundColor: 'oklch(96.2% 0.059 95.617)' },
	markBar: {
		position: 'absolute',
		left: 12,
		top: 12,
		height: 8,
		width: 32,
		borderRadius: 999,
		backgroundColor: 'rgb(0 0 0 / .15)',
	},
	paperLine: {
		position: 'absolute',
		left: 12,
		right: 12,
		height: 1,
		backgroundColor: 'rgb(0 0 0 / .1)',
	},
	lineOne: { top: 32 },
	lineTwo: { top: 44 },
	mark: {
		position: 'absolute',
		bottom: 12,
		right: 12,
		fontSize: 14,
		lineHeight: '20px',
		fontWeight: 500,
		color: colors.mutedForeground,
	},
})

function ProjectFolderPreview() {
	return (
		<div {...stylex.attrs(s.folder)}>
			<ProjectFolder
				title="Brand direction"
				description="Updated recently"
				count={5}
				previews={['moss', 'clay', 'sky', 'lilac', 'sand'].map((id, index) => ({
					id,
					content: (
						<span
							{...stylex.attrs(
								s.paper,
								id === 'moss'
									? s.moss
									: id === 'clay'
										? s.clay
										: id === 'sky'
											? s.sky
											: id === 'lilac'
												? s.lilac
												: s.sand,
							)}
						>
							<span {...stylex.attrs(s.markBar)} />
							<span {...stylex.attrs(s.paperLine, s.lineOne)} />
							<span {...stylex.attrs(s.paperLine, s.lineTwo)} />
							<span {...stylex.attrs(s.mark)}>
								{String.fromCharCode(65 + index)}
							</span>
						</span>
					),
				}))}
				onClick={() => {}}
			/>
		</div>
	)
}

const meta = { title: 'Patterns/Blocks/Project Folder' } satisfies Meta

export default meta

/** A file fan opens into a shared-position folder overlay. */
export const Default = previewStory(() => <ProjectFolderPreview />)
