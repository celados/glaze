import type { PageEntry } from '../content/pages'
import type { ApiPart, DocPageData, PatternSource } from '../content/types'

import { ffHref, sdkHref } from './links'

const cell = (text: string) => text.replaceAll('|', '\\|').replaceAll('\n', ' ')

function apiMarkdown(part: ApiPart): string {
	const lines = [`### ${part.name}`]
	if (part.description) lines.push(part.description)
	if (part.props.length)
		lines.push(
			[
				'| Prop | Type | Default | Description |',
				'| --- | --- | --- | --- |',
				...part.props.map(
					(prop) =>
						`| \`${prop.name}\` | \`${cell(prop.type)}\` | ${prop.default ? `\`${cell(prop.default)}\`` : ''} | ${cell(prop.description)} |`,
				),
			].join('\n'),
		)
	if (part.sdk)
		lines.push(
			`Every other prop is UI SDK's \`${part.name}\`, verbatim: ${sdkHref(part.sdk)}`,
		)
	return lines.join('\n\n')
}

/** A pattern's copy-in source: what it needs, then every file in full. */
async function sourceMarkdown(source: PatternSource): Promise<string[]> {
	const parts = ['## Source', copyInstructions(source)]
	for (const file of source.files) {
		const { default: code } = await file.load()
		const lang = /\.tsx?$/.test(file.path) ? 'tsx' : 'text'
		parts.push(
			`### patterns/${file.path}\n\n\`\`\`${lang}\n${code.source}\n\`\`\``,
		)
	}
	return parts
}

/**
 * Where a pattern's files go and what they import, as Markdown: shown above
 * the files on the page and in its Markdown twin.
 */
export function copyInstructions(source: PatternSource): string {
	const lines = [
		`Copy ${source.files.length === 1 ? 'this file' : `these ${source.files.length} files`} into your app under \`src/patterns/\`, keeping the paths: they import each other relatively. The examples import them as \`~/patterns/…\`.`,
	]
	if (source.modules.length)
		lines.push(
			`Library modules: ${source.modules.map((module) => `\`${module}\``).join(', ')}.`,
		)
	lines.push(
		source.packages.length
			? `Packages: \`bun add ${source.packages.join(' ')}\`.`
			: 'No packages beyond Solid, StyleX and Glaze.',
	)
	return lines.join('\n\n')
}

/** A doc page as Markdown: the agent twin of the HTML page, from the same data. */
export async function pageMarkdown(
	entry: PageEntry,
	page: DocPageData,
): Promise<string> {
	const parts = [`# ${entry.title}`, `> ${entry.description}`]
	const sources = [
		entry.ff && `Design: Fluid Functionalism, ${ffHref(entry.ff)}`,
		entry.sdk && `Behavior: UI SDK, ${sdkHref(entry.sdk)}`,
		entry.upstream &&
			`Derived from ${entry.upstream.name}, ${entry.upstream.href}`,
	].filter(Boolean)
	if (sources.length) parts.push(sources.join('\n'))
	if (page.intro) parts.push(page.intro)
	for (const section of page.sections) {
		parts.push(`## ${section.title}`)
		if (section.text) parts.push(section.text)
		if (section.example) {
			parts.push(`\`\`\`tsx\n${section.example.code.source}\n\`\`\``)
			if (section.example.caption) parts.push(section.example.caption)
		}
		if (section.playground)
			parts.push(
				`\`\`\`tsx\n${section.playground.code(section.playground.initial)}\n\`\`\``,
			)
	}
	if (page.design) parts.push('## Design details', page.design)
	if (page.source) parts.push(...(await sourceMarkdown(page.source)))
	if (page.api?.length)
		parts.push('## API reference', ...page.api.map(apiMarkdown))
	return `${parts.join('\n\n')}\n`
}
