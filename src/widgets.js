// -----------------------------------------------------------------------------
// Dashboard widget, declared in the manifest `widgets` field. The content is
// declarative (the core renders it): the next departures of the station as a
// list, and a refresh button.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { t } from './texts.js';

const logger = createLogger({ name: 'widgets' });

export const NEXT_DEPARTURES_WIDGET = 'next_departures';
const REFRESH_ACTION = 'refresh';

const TRANSPORT_LABELS = {
  bus: t('Bus', 'Bus', 'Bus', 'Autobús'),
  train: t('Train', 'Train', 'Bahn', 'Tren'),
  ferry: t('Ferry', 'Ferry', 'Fähre', 'Ferry'),
  other: t('Other', 'Autre', 'Sonstige', 'Otro'),
};

const clip = (text, max) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

function departureItem(departure) {
  let badge;
  if (departure.cancelled) {
    badge = {
      text: t('Cancelled', 'Annulé', 'Entfällt', 'Cancelado'),
      color: WIDGET_COLORS.DANGER,
    };
  } else {
    badge = {
      text: `${departure.minutes} min`,
      color: departure.delay > 0 ? WIDGET_COLORS.WARNING : WIDGET_COLORS.SUCCESS,
    };
  }
  const item = {
    title: clip(`${departure.line} → ${departure.direction}`, 60),
    subtitle: TRANSPORT_LABELS[departure.transport],
    badge,
  };
  if (departure.delay > 0 && !departure.cancelled) {
    item.description = t(
      `Delayed by ${departure.delay} min.`,
      `Retard de ${departure.delay} min.`,
      `${departure.delay} Min. Verspätung.`,
      `Retraso de ${departure.delay} min.`,
    );
  }
  return item;
}

export const WIDGETS = {
  [NEXT_DEPARTURES_WIDGET]: {
    async get(service) {
      logger.debug(`onWidgetGet <- ${NEXT_DEPARTURES_WIDGET}`);
      if (!service.isConfigured()) {
        return {
          ttl_seconds: 300,
          components: [
            {
              type: 'text',
              text: t(
                'Enter your HVV account and a station in the integration settings.',
                "Renseignez votre compte HVV et une station dans les réglages de l'intégration.",
                'Trage dein HVV-Konto und eine Haltestelle in den Einstellungen ein.',
                'Indica tu cuenta HVV y una parada en los ajustes de la integración.',
              ),
            },
          ],
        };
      }
      let result;
      try {
        result = await service.departures();
      } catch (err) {
        logger.warn(`Widget: departures unavailable: ${err.message}`);
        return {
          ttl_seconds: 60,
          components: [
            {
              type: 'text',
              text: t(
                'The HVV service is unreachable right now.',
                "Le service HVV est injoignable pour l'instant.",
                'Der HVV-Dienst ist gerade nicht erreichbar.',
                'El servicio HVV no está disponible ahora mismo.',
              ),
            },
          ],
        };
      }
      const { station, departures } = result;
      const components = [{ type: 'text', text: clip(station.name, 40), variant: 'heading' }];
      if (departures.length > 0) {
        components.push({
          type: 'card-list',
          display: 'list',
          items: departures.map(departureItem),
        });
      } else {
        components.push({
          type: 'text',
          text: t(
            'No departure in the next hours.',
            'Aucun départ dans les prochaines heures.',
            'Keine Abfahrt in den nächsten Stunden.',
            'Ninguna salida en las próximas horas.',
          ),
        });
      }
      components.push({
        type: 'button',
        label: t('Refresh', 'Actualiser', 'Aktualisieren', 'Actualizar'),
        icon: 'refresh-cw',
        style: 'secondary',
        action: { key: REFRESH_ACTION },
      });
      return { ttl_seconds: 60, components };
    },

    async action(service, { actionKey }) {
      logger.info(`onWidgetAction <- ${NEXT_DEPARTURES_WIDGET}.${actionKey}`);
      if (actionKey === REFRESH_ACTION) {
        await service.departures({ force: true });
        return t(
          'Departures refreshed.',
          'Départs actualisés.',
          'Abfahrten aktualisiert.',
          'Salidas actualizadas.',
        );
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull the widgets now (after a config change). */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
