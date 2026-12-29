import releases from 'virtual:glaze-changelog'

import type { DocPageData } from '../types'

// Derived from git at build time, never kept by hand: a release is a push to
// main that raised package.json's version (scripts/changelog.mjs).
const page: DocPageData = {
	intro: `A release is a push to \`main\` that raises the package version;
[Release](https://github.com/celados/glaze/actions/workflows/release.yml)
publishes it to \`npm.celados.com\`, a prerelease under the \`beta\` tag. Each
entry lists what changed in the shipped package since the release before it,
from the commit messages; docs, tests and CI are left out.`,
	sections: releases.map((release) => ({
		title: release.version,
		text: release.markdown,
	})),
}

export default page
