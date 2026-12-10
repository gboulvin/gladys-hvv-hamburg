# HVV Hamburg

Die nächsten Abfahrten von Bus, Bahn und Fähre im Hamburger HVV-Netz, in Gladys. Die Daten stammen vom HVV-Webdienst Geofox GTI (Cloud): Die Integration braucht eine Internetverbindung und deckt Haltestellen im HVV-Gebiet in Deutschland ab.

## Installation

1. Öffne in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suche **HVV Hamburg** und klicke auf **Installieren**.
3. Warte, bis der Container startet: Die Integration erscheint in der Liste.

## Konfiguration

Du brauchst ein **API-Konto** (Benutzer und Passwort) für den HVV-GTI-Webdienst, das der HVV auf Anfrage vergibt (siehe [HVV Geofox GTI](https://www.hvv.de/en/geofox-gti)). Öffne dann den Tab **Konfiguration**:

- **API-Benutzer** und **API-Passwort**: dein GTI-Konto. Das Passwort wird als Geheimnis gespeichert und nie protokolliert.
- **Haltestelle**: der Name deiner Haltestelle, z. B. `Hamburg Hbf`. Der beste Treffer des HVV wird verwendet.
- **Anzuzeigende Abfahrten** (1 bis 10), **Gehzeit** (frühere Abfahrten werden übersprungen), **Verspätungsalarm** (Minuten Verspätung, die den Auslöser feuern) und **Aktualisierungsintervall** (mindestens 60 s).
- Klicke auf **Verbindung testen**: Die Meldung bestätigt Konto, Haltestelle und gelesene Abfahrten.

## Geräte

Starte nach dem Speichern eine Suche: Die Integration bietet ein Gerät an, **HVV <Haltestelle>**, mit drei schreibgeschützten Merkmalen: **Next departure** (Minuten), **Delay** (Minuten) und **Next line** (Text, z. B. `U1 → Norderstedt Mitte`). Füge es wie jedes Gerät zu Räumen und Dashboards hinzu.

## Szenen und Dashboards

**Auslöser**

- **Abfahrt verspätet**: Eine Abfahrt hat mindestens die eingestellte Verspätung. Filter: Linie, Verkehrsmittel (Bus, Bahn, Fähre). Variablen: Linie, Richtung, Verkehrsmittel, Minuten, Verspätung, Gleis.
- **Abfahrt entfällt**: Eine Abfahrt entfällt. Gleiche Filter und Variablen.

**Aktionen**

- **Nächste Abfahrt abrufen**: die nächste fahrende Abfahrt, optional einer Linie. Ausgaben: gefunden, Linie, Richtung, Minuten, Verspätung.
- **Abfahrten aktualisieren**: liest die Abfahrten sofort. Ausgabe: Anzahl.

**Widget**

**Nächste Abfahrten**: die Abfahrten deiner Haltestelle als Liste mit Minuten, Verspätungen und Ausfällen, plus ein Aktualisieren-Knopf.

## Hilfe

Eine Frage oder ein Problem? Frag im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffne ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-hvv-hamburg/issues).
