import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { BounceToc } from '~/patterns/effects/bounce-toc'

const s = stylex.create({
	toc: { width: 208 },
	list: { width: '100%' },
	item: { fontSize: 16, lineHeight: '24px' },
})

const items = [
	'Overview',
	'Components',
	'Motion',
	'Templates',
	'Changelog',
].map((label) => ({ id: label.toLowerCase(), label }))

export default function BounceTocBasic() {
	const [active, setActive] = createSignal('components')
	return (
		<BounceToc
			items={items}
			value={active()}
			onValueChange={setActive}
			ariaLabel="Contents"
			class={stylex.attrs(s.toc).class}
			listClass={stylex.attrs(s.list).class}
			itemStyles={s.item}
		/>
	)
}
