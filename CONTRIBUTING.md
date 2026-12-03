# Contributing to Borbor

Thank you for helping improve Borbor. Because this repository is open source and public, all contributions follow a strict fork-and-pull-request review workflow.

## Workflow

1. **Fork & Branch:** Fork `gadrielgargard7/Borbor` to your own GitHub account and create a topic branch from `main`.
2. **Run Local Checks:** Before opening a pull request, ensure all Rust and frontend checks pass cleanly:
   ```bash
   cargo fmt --all --check
   cargo clippy --workspace --all-targets -- -D warnings
   cargo test --workspace
   npm run build:wasm
   npm --prefix web run typecheck
   npm --prefix web run lint
   npm --prefix web run build
   node scripts/check-assets.mjs
   ```
3. **Open a Pull Request:** Target `main` and fill out the pull request checklist.
4. **Automated Gate & Manual Review:**
   - GitHub Actions automatically runs the `hygiene`, `rust`, and `web` CI checks on every pull request with read-only permissions.
   - No code is merged to `main` until all automated checks pass and the repository owner (`@gadrielgargard7`) completes a manual review and approves the pull request.

## Licensing & Attribution

By submitting a pull request, you agree that your contributions are licensed under the **Apache License, Version 2.0** ([LICENSE](LICENSE)), and you agree to preserve the attribution notice in [NOTICE](NOTICE) crediting **Gadriel Borbor Gargard**.
