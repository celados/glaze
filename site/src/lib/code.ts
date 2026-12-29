/**
 * An example's highlighted HTML (`Code.href`, a static asset the build wrote):
 * fetched the first time its Code tab or source row opens. A deploy replaces
 * the assets, so a tab opened before it fails here until a reload.
 */
export async function fetchCode(href: string): Promise<string> {
	const response = await fetch(href)
	if (!response.ok)
		throw new Error(`${href}: ${response.status}, reload the page`)
	return response.text()
}
