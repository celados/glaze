import { Tree } from '../../../../src/components/tree'

export const claim = '[data-slot="tree-item"]'

export function Fixture() {
	return (
		<Tree
			aria-label="Server files"
			defaultExpanded={['src']}
			items={[
				{
					value: 'src',
					label: 'src',
					children: [{ value: 'src/index.ts', label: 'index.ts' }],
				},
				{ value: 'README.md', label: 'README.md' },
			]}
		/>
	)
}
