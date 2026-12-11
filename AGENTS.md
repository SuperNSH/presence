# AGENTS.md

Hard rules for humans and coding agents in this repo.

- Never build, test, or run emulators or simulators on a developer's machine. GitHub Actions compiles and tests everything. Commit, push to `master`, and read the results with `gh run`.
- Zero code comments. The only exceptions are `// SAFETY:`, shebangs, and one `// why:` line for a fact about an outside tool.
- Docs read like a competent human wrote them: direct, concrete, no marketing filler, no em dashes.
- The Rust component and its TSX face are one implementation. A behavior change lands with a test in `tests/presence.rs` and, when it is visible in TSX, in `examples/tsx-app/tests/app.test.tsx`.
- Dead code is deleted. No speculative abstractions.
- The main branch is `master`.
- `CHANGELOG.md` keeps only `## [Unreleased]` until a release is decided. A numbered heading publishes to crates.io for good, so it is never added by hand.
- Keep the guard in `.github/workflows/changelog-release.yml`.
