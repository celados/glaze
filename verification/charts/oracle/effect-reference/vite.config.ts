import tailwindcss from '@tailwindcss/postcss'
import { defineConfig } from 'vite'

export default defineConfig({
	root: import.meta.dirname,
	css: { postcss: { plugins: [tailwindcss()] } },
	resolve: { dedupe: ['effect', '@effect/ui'] },
	server: {
		host: '127.0.0.1',
		port: Number(process.env.EFFECT_UI_ORACLE_PORT ?? 5210),
		strictPort: true,
		fs: { allow: ['..'] },
	},
})
