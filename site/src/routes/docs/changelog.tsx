import { ChangelogTimeline } from '../../components/changelog'
import { DocPage } from '../../components/doc-page'
import page from '../../content/changelog/page'

// The releases render on FF's timeline instead of as plain sections; the
// sections stay in the page data for the `.md` twin.
export default function Doc() {
	return (
		<DocPage
			slug="changelog"
			page={{ ...page, sections: [] }}
			after={<ChangelogTimeline />}
		/>
	)
}
