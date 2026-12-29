import { createSignal } from 'solid-js'

import { KeyCaps, ShortcutPlatform } from '../../../../src/components/kbd'

export const claim = '[data-testid="kbd-caps"] > kbd'

export function Fixture() {
	const [expanded, setExpanded] = createSignal(false)
	const shortcut = () => 'mod+shift+p'
	return (
		<section data-testid="kbd-caps">
			<KeyCaps
				data-testid="kbd-conditional"
				keys={expanded() ? shortcut() : 'mod+k'}
			/>
			<KeyCaps keys="escape" />
			<KeyCaps data-testid="kbd-default" keys="mod+s" />
			<ShortcutPlatform platform="other">
				<KeyCaps data-testid="kbd-other" keys="mod+o" />
			</ShortcutPlatform>
			<button type="button" onClick={() => setExpanded(true)}>
				Expand shortcut
			</button>
		</section>
	)
}
