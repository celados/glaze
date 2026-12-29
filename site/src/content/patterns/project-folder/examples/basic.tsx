import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import { ProjectFolder } from '~/patterns/blocks/project-folder'

const c = stylex.create({
	preview: {
		display: 'flex',
		minHeight: 320,
		width: '100%',
		alignItems: 'center',
		justifyContent: 'center',
		paddingBlock: 40,
	},
	paper: {
		position: 'relative',
		display: 'block',
		height: '100%',
		width: '100%',
	},
	bar: {
		position: 'absolute',
		left: 12,
		top: 12,
		height: 8,
		width: 32,
		borderRadius: 999,
		backgroundColor: 'rgb(0 0 0 / .15)',
	},
	line: {
		position: 'absolute',
		left: 12,
		right: 12,
		height: 1,
		backgroundColor: 'rgb(0 0 0 / .1)',
	},
	mark: {
		position: 'absolute',
		bottom: 12,
		right: 12,
		fontSize: 14,
		fontWeight: 500,
		color: 'rgb(0 0 0 / .55)',
	},
	tint: (color: string) => ({ backgroundColor: color }),
	at: (top: number) => ({ top }),
})

const papers = [
	['moss', 'oklch(90.5% 0.093 164.15)'],
	['clay', 'oklch(90.1% 0.076 70.697)'],
	['sky', 'oklch(90.1% 0.058 230.902)'],
	['lilac', 'oklch(89.4% 0.057 293.283)'],
	['sand', 'oklch(96.2% 0.059 95.617)'],
] as const

export default function ProjectFolderBasic() {
	return (
		<div {...stylex.props(c.preview)}>
			<ProjectFolder
				title="Brand direction"
				description="Updated recently"
				previews={papers.map(([id, color], index) => ({
					id,
					content: (
						<span {...stylex.props(c.paper, c.tint(color))}>
							<span {...stylex.props(c.bar)} />
							<For each={[32, 44]}>
								{(top) => <span {...stylex.props(c.line, c.at(top))} />}
							</For>
							<span {...stylex.props(c.mark)}>
								{String.fromCharCode(65 + index)}
							</span>
						</span>
					),
				}))}
			/>
		</div>
	)
}
