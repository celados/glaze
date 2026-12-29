import { Markdown } from '@celados/glaze/markdown'

const text = `The export button turns grey when your role or plan does not allow it. If the badge next to your avatar says **Viewer**, you can browse but not export.

1. Open **Share → Members** and ask the owner to make you an \`Editor\`
2. The free plan exports up to 200 frames; upgrade in \`Settings → Plan\`
3. If the browser blocked the download, allow it from the address bar

The file lands in your [downloads folder](https://example.com/help).`

export default function MarkdownFinished() {
	return (
		<div style={{ width: '100%' }}>
			<Markdown text={text} />
		</div>
	)
}
