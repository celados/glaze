import type { DocPageData, PageMeta } from '../types'

// The pattern pages' own metas, read here rather than through `../pages`
// (which loads this page: an import cycle).
const metas = import.meta.glob<PageMeta>('./*/meta.ts', {
	eager: true,
	import: 'default',
})

/** Each kind's patterns as a Markdown list of links, by title. */
const list = (group: string) =>
	Object.entries(metas)
		.filter(([, meta]) => meta.group === group)
		.sort(([, a], [, b]) => a.title.localeCompare(b.title))
		.map(
			([path, meta]) =>
				`- [${meta.title}](/docs/patterns/${path.slice(2, -'/meta.ts'.length)}): ${meta.description}`,
		)
		.join('\n')

const page: DocPageData = {
	intro: `A pattern is source you copy into your app, not a package you import: it is not published, and once copied it is yours to change. To take one, open its page and copy every file its Source section lists into \`src/patterns/\`, keeping the paths, then add the packages it names.

Glaze splits by how an app reuses the code, not by where it came from.

- **The library** (\`@celados/glaze\`) is the atomic components and every layer they are built from: primitives, style functions, motion, tokens and icons. Glaze keeps it consistent and stable; you install it and import it.
- **Patterns** are compositions and one-off pieces you copy and adapt. They are not published, and Glaze promises them no stability: a copied pattern belongs to your app, and you change it as you like.

A pattern reaches the library only through \`@celados/glaze/*\`, so it compiles unchanged once copied. Patterns import each other and the \`shared/\` helpers relatively, which is why the paths are kept. The examples import them as \`~/patterns/…\`; point that at wherever you keep them.`,
	sections: [
		{
			title: 'Agent kit',
			text: `One kit of chat and agent interfaces; its parts share styles and motion, so a page copies the kit's files it needs.\n\n${list('pattern-agents')}`,
		},
		{
			title: 'Blocks',
			text: `Product compositions built from the library's components.\n\n${list('pattern-blocks')}`,
		},
		{
			title: 'Effects',
			text: `Expressive controls and motion effects.\n\n${list('pattern-effects')}`,
		},
		{
			title: 'Screens',
			text: `Whole pages.\n\n${list('pattern-screens')}`,
		},
	],
}

export default page
