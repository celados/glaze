// reset.css is imported by every consumer, extensions included, whose bundlers
// inline any url() it carries (a content script once shipped Inter as 1.15 MB of
// base64). Glaze ships no font at all; the reset stays asset-free.
import { readFileSync } from 'node:fs'

const file = new URL('../src/reset.css', import.meta.url)
const css = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
const violations = [
	[/@font-face/i, '@font-face'],
	[/url\s*\(/i, 'url()'],
	[/@import/i, '@import'],
	[/\.(woff2?|ttf|otf|eot)\b/i, 'a font file'],
]
	.filter(([pattern]) => pattern.test(css))
	.map(([, label]) => label)
if (violations.length) {
	console.error(
		`src/reset.css must stay font- and asset-free (found ${violations.join(', ')}); Glaze ships no font files`,
	)
	process.exit(1)
}
