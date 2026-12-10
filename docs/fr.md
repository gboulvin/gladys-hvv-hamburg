# HVV Hamburg

Les prochains départs des bus, trains et ferries du réseau HVV de Hambourg, dans Gladys. Les données viennent du service web HVV Geofox GTI (cloud) : l'intégration a besoin d'une connexion internet et couvre les arrêts de la zone HVV, en Allemagne.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **HVV Hamburg** et cliquez sur **Installer**.
3. Attendez que le conteneur démarre : l'intégration apparaît dans la liste.

## Configuration

Il faut un **compte d'API** (utilisateur et mot de passe) pour le service web HVV GTI, que le HVV accorde sur demande (voir [HVV Geofox GTI](https://www.hvv.de/en/geofox-gti)). Ouvrez ensuite l'onglet **Configuration** :

- **Utilisateur de l'API** et **Mot de passe de l'API** : votre compte GTI. Le mot de passe est stocké comme secret et jamais journalisé.
- **Station** : le nom de votre arrêt, par ex. `Hamburg Hbf`. La meilleure correspondance du HVV est utilisée.
- **Départs à afficher** (1 à 10), **Temps de marche** (les départs plus proches sont ignorés), **Alerte de retard** (minutes de retard qui déclenchent le déclencheur) et **Intervalle de rafraîchissement** (60 s minimum).
- Cliquez sur **Tester la connexion** : le message confirme le compte, la station et les départs lus.

## Appareils

Après l'enregistrement, lancez une recherche : l'intégration propose un appareil, **HVV <station>**, avec trois fonctions en lecture seule : **Next departure** (minutes), **Delay** (minutes) et **Next line** (texte, par ex. `U1 → Norderstedt Mitte`). Ajoutez-le à vos pièces et tableaux de bord comme n'importe quel appareil.

## Scènes et tableaux de bord

**Déclencheurs**

- **Départ retardé** : un départ a au moins le retard configuré. Filtres : ligne, transport (bus, train, ferry). Variables : ligne, direction, transport, minutes, retard, quai.
- **Départ annulé** : un départ est annulé. Mêmes filtres et variables.

**Actions**

- **Obtenir le prochain départ** : le prochain départ assuré, éventuellement d'une ligne. Sorties : trouvé, ligne, direction, minutes, retard.
- **Actualiser les départs** : lit les départs maintenant. Sortie : nombre.

**Widget**

**Prochains départs** : les départs de votre station en liste, avec minutes, retards et annulations, et un bouton d'actualisation.

## Aide

Une question ou un problème ? Posez-la sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-hvv-hamburg/issues).
