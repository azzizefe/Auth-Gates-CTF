# Changelog

All notable changes to the **Auth-Gates** project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.2.0-alpha] - 2026-04-12

### Added
- **Event-Driven Architecture**: Integrated a centralized `EventBus` for decoupling engine telemetry from probers.
- **Repository Pattern**: Implemented a generic persistent storage layer for scans, reports, and targets.
- **Command Pattern**: Encapsulated motor operations (StartScan, GenerateReport) into standalone commands.
- **Modern React Panel**: A complete overhaul of the dashboard UI using a new component library.
- **Black-Op Aesthetic**: Glassmorphism, framer-motion animations, and specialized security telemetry widgets.

### Changed
- Refactored Axum Server to use Inversion of Control (IoC) via `AppState`.
- Standardized data models for `AuditReport` and `ScanRecord`.

## [0.1.0] - 2026-03-14

### Added
- Initial release of the Auth-Gates security engine.
- Basic Rate-Limit detection and WAF fingerprinting.
- CLI interface for running scans.
- Prototype React dashboard.
