# HVV Hamburg

Next departures of buses, trains and ferries on Hamburg's HVV network

_Intégration HVV Hamburg pour Gladys Assistant._

An external integration for [Gladys Assistant](https://gladysassistant.com), built with the official SDK [`@gladysassistant/integration-sdk`](https://github.com/GladysAssistant/integration-sdk-js) (`^0.16.1`), from the [official JavaScript template](https://github.com/GladysAssistant/integration-template-js).

**HVV Hamburg** shows the next departures of buses, trains and ferries of Hamburg's HVV network (Geofox GTI web service, HVV API account required). See [docs/en.md](docs/en.md).

> Status: in development. Follow the progress in the [issues](https://github.com/gboulvin/gladys-hvv-hamburg/issues).

## Install

From Gladys: **Integrations** → external integrations store → **HVV Hamburg** → **Install**.

User documentation: [English](docs/en.md) · [Français](docs/fr.md) · [Deutsch](docs/de.md) · [Español](docs/es.md).

## Develop

```bash
npm install
npm test
npm run lint
npm run format:check
```

Edit in the browser: https://github.dev/gboulvin/gladys-hvv-hamburg · Open in a codespace: https://codespaces.new/gboulvin/gladys-hvv-hamburg

The Docker image is published by the **Release** workflow as `ghcr.io/gboulvin/gladys-hvv-hamburg:1.0.0`. SDK reference: [SDK README](https://github.com/GladysAssistant/integration-sdk-js#readme). Manifest and release process: [template README](https://github.com/GladysAssistant/integration-template-js#readme).

## License

[Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0)
