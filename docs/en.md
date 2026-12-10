# HVV Hamburg

Next departures of buses, trains and ferries on Hamburg's HVV network, in Gladys. The data comes from the HVV Geofox GTI web service (cloud): the integration needs an internet connection and works for stops of the HVV area, in Germany.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **HVV Hamburg** and click **Install**.
3. Wait for the container to start: the integration appears in the list.

## Configuration

You need an **API account** (user and password) for the HVV GTI web service, which the HVV grants on request (see [HVV Geofox GTI](https://www.hvv.de/en/geofox-gti)). Then open the **Configuration** tab:

- **API user** and **API password**: your GTI account. The password is stored as a secret and never logged.
- **Station**: the name of your stop, e.g. `Hamburg Hbf`. The best match of the HVV is used.
- **Departures to show** (1 to 10), **Walking time** (departures sooner than this are skipped), **Delay alert** (minutes of delay that fire the trigger) and **Refresh interval** (60 s minimum).
- Click **Test the connection**: the message confirms the account, the station and the departures read.

## Devices

After saving, run a scan: the integration proposes one device, **HVV <station>**, with three read-only features: **Next departure** (minutes), **Delay** (minutes) and **Next line** (text, e.g. `U1 → Norderstedt Mitte`). Add it to your rooms and dashboards like any device.

## Scenes and dashboards

**Triggers**

- **Departure delayed**: a departure is late by at least the configured delay. Filters: line, transport (bus, train, ferry). Variables: line, direction, transport, minutes, delay, platform.
- **Departure cancelled**: a departure is cancelled. Same filters and variables.

**Actions**

- **Get the next departure**: the next running departure, optionally of one line. Outputs: found, line, direction, minutes, delay.
- **Refresh the departures**: reads the departures now. Output: count.

**Widget**

**Next departures**: the departures of your station as a list with minutes, delays and cancellations, plus a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-hvv-hamburg/issues).
