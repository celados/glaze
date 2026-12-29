import { Smoke } from '../smoke'

/** Imports no stylesheet: its styles come only from the entry CSS. */
export default function Home() {
	return (
		<main>
			<Smoke />
			<a href="/prose">Prose</a>
		</main>
	)
}
