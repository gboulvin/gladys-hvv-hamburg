// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration: SDK wiring only. The HVV
// logic lives in src/ (client, station device, scenes, widget). Handlers are
// registered BEFORE connect(); the SDK reads GLADYS_HOST_API_URL,
// GLADYS_INTEGRATION_TOKEN and GLADYS_INTEGRATION_SELECTOR by itself.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { createService } from './src/devices/index.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { t } from './src/texts.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
const service = createService(gladys);

const NOT_CONFIGURED = t(
  'Enter your HVV account and a station.',
  'Renseignez votre compte HVV et une station.',
  'Trage dein HVV-Konto und eine Haltestelle ein.',
  'Indica tu cuenta HVV y una parada.',
);

// Publish the station device and report the connection status shown in the
// Configuration screen.
async function publishStation() {
  if (!service.isConfigured()) {
    await gladys.setConnectionStatus(false, NOT_CONFIGURED);
    return;
  }
  try {
    await gladys.publishDiscoveredDevices(await service.scan());
    await gladys.setConnectionStatus(true);
  } catch (err) {
    logger.error(`Station lookup failed: ${err.message}`);
    await gladys.setConnectionStatus(
      false,
      t(
        'The HVV service refused the request: check the account and the station.',
        'Le service HVV a refusé la requête : vérifiez le compte et la station.',
        'Der HVV-Dienst hat die Anfrage abgelehnt: Konto und Haltestelle prüfen.',
        'El servicio HVV rechazó la solicitud: revisa la cuenta y la parada.',
      ),
    );
  }
}

gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing the station');
  await publishStation();
});

// Gladys polls the station once a minute; the service applies the user's interval.
gladys.onPoll(async (device) => {
  if (!(await service.poll(device))) {
    logger.debug(`onPoll skipped for ${device.external_id}`);
  }
});

// Manifest action: the button of the Configuration screen.
gladys.onAction('test_connection', () => service.testConnection());

for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(service, { fields }));
}

for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, () => widget.get(service));
  gladys.onWidgetAction(widgetKey, (actionKey, params) =>
    widget.action(service, { actionKey, params }),
  );
}

gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  service.setConfig(newConfig);
  await publishStation();
  refreshWidgets(gladys);
});

gladys.on('connected', async () => {
  try {
    service.setConfig(await gladys.getConfig());
    await publishStation();
    refreshWidgets(gladys);
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
  }
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the HVV Hamburg integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
