import { FileThumbnail } from '../../../../src/components/file-thumbnail'

// The thumbnail's box; the broken image inside it is replaced by the glyph.
export const claim = '[data-testid="broken-thumbnail"]'

export function Fixture() {
	return (
		<FileThumbnail
			data-testid="broken-thumbnail"
			size={48}
			file={{
				// Served (a module of this suite), but no image: it fails to decode,
				// without the console error a 404 would log on every spec's page.
				url: '/tests/ssr/hydration/fixture.ts',
				mediaType: 'image/png',
				filename: 'Expired upload',
			}}
		/>
	)
}
