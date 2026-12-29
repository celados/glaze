# StyleX

Glaze carries no dependency patches. StyleX defects are fixed in Celados' build of it,
`@celados/stylex` (upstream 0.19.1 plus patches, each reported upstream), published to
`npm.celados.com` and installed through an npm alias,
`"@stylexjs/stylex": "npm:@celados/stylex@<version>"`, in Glaze and in the application, which then
share one runtime. A new defect is fixed there, then Glaze bumps the dependency. Never patch it in
Glaze.
