# StyleX

Glaze carries no dependency patches. StyleX is Celados' own compiler for the
language, `@celados/stylex`, published to `npm.celados.com` and installed through an npm alias,
`"@stylexjs/stylex": "npm:@celados/stylex@<version>"`, in Glaze and in the application, which then
share one runtime. A defect is fixed there, then Glaze bumps the dependency. Never patch it in
Glaze.
