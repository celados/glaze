import { Smoke } from '../smoke'

// A lazy route with its own stylesheet: without `cssInjectionTarget` StyleX's
// sheet can land in this route's CSS and every other page ships unstyled
// (tooling/stylex-entry-css.ts).
import '../prose.css'

export default function Prose() {
	return (
		<main class="prose">
			<p data-testid="prose">Rendered from a route that links its own CSS.</p>
			<Smoke />
			<a href="/">Home</a>
		</main>
	)
}
