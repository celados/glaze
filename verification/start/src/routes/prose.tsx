import { Smoke } from '../smoke'

// A lazy route with its own stylesheet: StyleX's sheet stays the document's,
// and never lands in this route's CSS.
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
