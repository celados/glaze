// Flutter's generated tokens (flutter/glaze/lib/src/tokens/tokens.g.dart) follow
// the web tokens. A web token change must regenerate them in the same change, or
// the Flutter workflow fails after the push. Runs the generator's own check when
// `dart` is on PATH; without it, says so and leaves the check to flutter.yml.
import { execFileSync } from 'node:child_process'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
let dart = true
try {
	execFileSync('dart', ['--version'], { stdio: 'ignore' })
} catch {
	dart = false
}
if (!dart) {
	console.log(
		'Flutter tokens: skipped (no dart on PATH; flutter.yml checks them)',
	)
} else {
	try {
		execFileSync('dart', ['run', 'tool/generate_tokens.dart', '--check'], {
			cwd: path.join(root, 'flutter/glaze'),
			stdio: 'inherit',
		})
	} catch {
		console.error(
			'Flutter tokens are stale: run `dart run tool/generate_tokens.dart` in flutter/glaze, then `flutter test --update-goldens` for any golden the change moves.',
		)
		process.exitCode = 1
	}
}
