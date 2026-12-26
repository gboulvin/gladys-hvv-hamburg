# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.2] - 2026-12-26

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

### Fixed

- Memory growth: date formatters are now built once and reused instead of at every call.

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-10

### Added

- First version of the HVV Hamburg integration, created from the Gladys JavaScript template.
- Next departures of buses, trains and ferries of an HVV station, read from the Geofox GTI web service (cloud, Germany): a read-only station device with the minutes to the next departure, its delay and its line.
- Configuration: API account (user and secret password), station, number of departures, walking time, delay alert and refresh interval, with a "Test the connection" button.
- Scene triggers "Departure delayed" and "Departure cancelled", scene actions "Get the next departure" and "Refresh the departures", and a "Next departures" dashboard widget.
- Manifest texts, documentation and messages in English, French, German and Spanish; a new cover image.

### Changed

- The SDK `@gladysassistant/integration-sdk` is at its latest version (0.16.1, no upgrade needed).

### Removed

- The demonstration devices, weather provider, scene entries and widget of the template.

[Unreleased]: https://github.com/gboulvin/gladys-hvv-hamburg/compare/v1.1.2...HEAD
[1.1.2]: https://github.com/gboulvin/gladys-hvv-hamburg/compare/v1.1.1...v1.1.2
[1.1.1]: https://github.com/gboulvin/gladys-hvv-hamburg/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-hvv-hamburg/releases/tag/v1.1.0
