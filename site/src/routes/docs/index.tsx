import { DocPage } from '../../components/doc-page'
import { Installation } from '../../components/installation'
import page from '../../content/introduction/page'

// The page's own Install section is the Markdown twin's: on the HTML page
// FF's Installation (the install prompt, then the commands) takes its place.
const sections = page.sections.filter((section) => section.title !== 'Install')

export default function Introduction() {
	return (
		<DocPage
			slug="introduction"
			page={{ ...page, sections }}
			after={<Installation />}
		/>
	)
}
