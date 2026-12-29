import type { Plugin } from 'vite-plus'

export function verifyGraph(): Plugin {
	return {
		name: 'glaze-consumer-boundary',
		apply: 'build',
		generateBundle() {
			const modules = [...this.getModuleIds()]
			const count = (name: string) =>
				new Set(
					modules
						.filter((id) => id.includes(`/node_modules/${name}/`))
						.map((id) => id.split(`/node_modules/${name}/`)[0]),
				).size
			const reactModules = modules.filter((id) =>
				/\/node_modules\/(react|react-dom)\//.test(id),
			)
			const report = {
				solidRuntimeCount: count('solid-js'),
				rendererCount: count('@solidjs/web'),
				reactModules: reactModules.length,
			}
			if (
				report.solidRuntimeCount !== 1 ||
				report.rendererCount !== 1 ||
				reactModules.length
			)
				throw new Error(`Invalid Storybook graph: ${JSON.stringify(report)}`)
		},
	}
}
