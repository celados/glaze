import { createSignal } from 'solid-js'

import {
	StatusGlyph,
	type StatusGlyphStatus,
} from '../../../../src/components/status-glyph'

export const claim = '[data-testid="status-glyphs"] svg'

export function Fixture() {
	const [warn, setWarn] = createSignal(false)
	const nextStatus = (): StatusGlyphStatus => 'warning'
	return (
		<section data-testid="status-glyphs">
			<StatusGlyph
				data-testid="status-glyph-conditional"
				status={warn() ? nextStatus() : 'success'}
			/>
			<StatusGlyph status="info" />
			<StatusGlyph status="warning" />
			<StatusGlyph status="error" />
			<button type="button" onClick={() => setWarn(true)}>
				Switch glyph status
			</button>
		</section>
	)
}
