# Release Checklist

Follow this checklist before tagging a new stable release for **Auth-Gates**.

## 1. Code Quality & Testing
- [ ] Run `cargo test` in `src/engine` and ensure all tests pass.
- [ ] Run `npm run lint` in `src/panel` and fix any issues.
- [ ] Verify that the engine builds for all target architectures (x86_64, arm64).
- [ ] Perform a manual 5-minute smoke test of the main Dashboard.

## 2. Documentation Sync
- [ ] Update `CHANGELOG.md` with all changes since the last version.
- [ ] Ensure `ROADMAP.md` reflects current completion status.
- [ ] Verify that all new configuration settings are documented in `README.md`.
- [ ] Check `/docs` for any outdated architecture diagrams or guides.

## 3. Security & Dependencies
- [ ] Run `cargo audit` to check for vulnerable dependencies.
- [ ] Update dependency lockfiles (`Cargo.lock`, `package-lock.json`).
- [ ] Verify that no secrets or API keys are accidentally committed.

## 4. Final Packaging
- [ ] Bump version in `Cargo.toml` and `package.json`.
- [ ] Build production Docker images and test local deployment.
- [ ] Tag the version in Git: `git tag -a vX.Y.Z -m "Release vX.Y.Z"`.
- [ ] Push tags to remote.
