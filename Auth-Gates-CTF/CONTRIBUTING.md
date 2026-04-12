# Contributing to Auth-Gates CTF

Thank you for your interest in contributing! This project maintains high standards for security, quality, and documentation.

## Development Standards

### Rust (Backend)
- **Safe Error Handling**: Never use `.unwrap()` or `.expect()` in non-test code. Use `?` with `EngineError`.
- **Linting**: Run `cargo clippy -- -D warnings` before submitting.
- **Formatting**: Run `cargo fmt` to match the project style.
- **Documentation**: All public functions must have doc comments (`///`).

### TypeScript / React (Frontend)
- **Strict Typing**: All components and functions must have explicit return types. `any` is strictly forbidden.
- **Hooks**: Follow the Rules of Hooks. Use `useMemo` and `useCallback` for performance-critical components.
- **Styling**: Use the existing TailwindCSS design system. Avoid ad-hoc CSS.
- **Linting**: Run `npm run lint` in `src/panel`.

## Git Workflow

### Commit Messages
We follow [Conventional Commits](https://www.conventionalcommits.org/):
- `feat: ...` for new features
- `fix: ...` for bug fixes
- `docs: ...` for documentation updates
- `refactor: ...` for code cleanup without behavior change

### Pull Requests
1. Fork the repository.
2. Create a feature branch (`feat/your-feature`).
3. Ensure all tests pass (`make test`).
4. Submit a PR against the `main` branch.

## Security Policy
If you find a security vulnerability, please do NOT open a public issue. Use the contact information in [SECURITY.md](SECURITY.md).
