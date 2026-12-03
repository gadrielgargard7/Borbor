## Summary
<!-- Briefly describe what this pull request changes and why. -->

## Type of Change
- [ ] Bug fix
- [ ] Feature / scientific module enhancement
- [ ] Documentation / CI maintenance

## Local Verification
- [ ] `cargo fmt --all --check`
- [ ] `cargo clippy --workspace --all-targets -- -D warnings`
- [ ] `cargo test --workspace`
- [ ] `npm run build:wasm`
- [ ] `npm --prefix web run typecheck && npm --prefix web run lint && npm --prefix web run build`
- [ ] `node scripts/check-assets.mjs`

## Attribution & Governance
- [ ] Changes target `main` via pull request from a fork/branch (no direct pushes to `main`).
- [ ] Existing copyright headers and attribution in `LICENSE` / `NOTICE` (Gadriel Borbor Gargard) remain intact.
- [ ] No local-only files (`docs/`, `*.tsbuildinfo`) are committed.
