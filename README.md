# Prototype cliquable – application de suivi du travail de rue (phase 1)

PWA React + TypeScript + Vite, **données fictives uniquement**, stockées dans le navigateur (localStorage).
Pas de serveur, pas de chiffrement : ce sont les objets de la phase 2.

## Lancer

```bash
npm install
npm run dev        # développement, accessible sur le réseau local (--host)
npm run build      # build de production dans dist/ (avec service worker hors-ligne)
npm run preview    # servir le build sur http://localhost:4173
```

Pour tester sur téléphone pendant l'atelier : déployer `dist/` sur n'importe quel hébergement statique en HTTPS
(le service worker et l'installation « Ajouter à l'écran d'accueil » exigent HTTPS), ou utiliser `npm run dev`
sur le même Wi-Fi (en HTTP : l'application marche, mais sans installation ni mode hors-ligne).

## Comptes de démonstration

- Samia, Karim, Léa, Tom : éducateurs (accès complet aux fiches de l'équipe).
- Direction : tableau de bord statistique anonyme uniquement.
- PIN : `1234` pour tous ; le bouton « Biométrie » simule Face ID / empreinte.
- Verrouillage automatique après 2 minutes d'inactivité.

## Ce que l'on teste en atelier

| Écran | Point à valider avec l'équipe |
| --- | --- |
| Saisie de maraude | Chronomètre intégré : objectif moins de 30 secondes |
| Fiche | Bandeau de synthèse lisible sans défiler ; actions en une touche |
| Orientations | Boucle fermée proposée → acceptée → aboutie / échec + motif |
| Agenda | RDV en quelques touches, statut en un tap, alerte de doublon sur un secteur |
| Équipe | Transmissions typées avec mentions |
| Tableau de bord | Indicateurs des 7 blocs, masquage sous 5 personnes, export CSV / PDF |
| Atelier | Cocher les blocs retenus en V1 et noter les ajustements, puis copier le résumé |
| Paramètres | Listes modifiables sans code, seuil « perdus de vue » 30 / 60 / 90 jours |

« Paramètres » → « Réinitialiser les données fictives » remet le jeu de démonstration à zéro.

## Structure

- `src/data.ts` : modèle de données (aligné sur le schéma de la proposition technique), jeu fictif, store.
- `src/ui.tsx` : composants tactiles (puces, compteurs, barres).
- `src/screens/` : un fichier par écran.
