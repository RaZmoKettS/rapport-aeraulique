# Générateur de rapports AAI — organisation des fichiers

Ouvrir `index.html` (ou le publier tel quel avec tout le dossier). Pour publier une mise à jour : modifier un fichier, puis changer le numéro de version dans `sw.js` (`aai-rapport-v15` -> `v16`).

| Fichier | Rôle |
|---|---|
| `index.html` | Squelette de la page (en-tête, zones, liste des scripts). Ne contient plus de code. |
| `css/styles.css` | Styles de base (écran, mobile, pages A4, animations). |
| `css/theme-pro.css` | **Habillage visuel de l'appli** (couleurs, cartes, transitions). Ne touche ni aux pages A4 ni au .docx. Retirer son `<link>` dans `index.html` pour revenir à l'ancien style. |
| `js/donnees/ressources.js` | Logo, bandeau, modèle Word en base64. Ne pas toucher. |
| `js/donnees/rapport-mesure.js` | Rapport de mesure (arrêté 1987) : parties, types de contrôle, état du rapport. |
| `js/donnees/rapport-intervention.js` | **Rapport d'intervention** : modèles de vérification (`PRE`), les 3 cas (`CAS`, `ITV_CAS`, `itvSecs`), périodicité (`PER`), calculs de débit, tableaux, page de garde. |
| `js/apercu/outils-pagination.js` | Découpage en pages A4, cadre de page. |
| `js/apercu/rapport.js` | Transforme les parties en pages (sommaire, tableaux, signatures). |
| `js/editeur/formulaire.js` | Formulaire de gauche (cartes de saisie, clics). |
| `js/editeur/photos-legendes.js` | Photos et légendes fléchées. |
| `js/editeur/intervention.js` | Saisie du rapport d'intervention, sélecteur type/cas, annuler/rétablir. |
| `js/export/word-base.js` | Bouton d'export, briques XML Word, assemblage du .docx. |
| `js/export/word-import.js` | Bouton « Importer » : rouvre dans l'appli un .docx exporté par l'appli (données invisibles ajoutées à l'export). |
| `js/export/word-rapport.js` | Conversion des parties en XML Word. |
| `js/app/ambiance-mode.js` | Apparence seulement : couleur et animation propres à chaque type de rapport, barre de sections. Aucun lien avec l'export Word. |
| `js/app/accueil.js` | **Page d'accueil** et une page par type (`#mesure`, `#intervention`). Chaque type a son propre brouillon. |
| `css/accueil.css` | Apparence de l'accueil et du bandeau « Type de rapport ». |
| `img/peugeot-expert.png`, `img/roue-av.png`, `img/roue-ar.png` | Photo du Peugeot Expert (fond transparent) et ses deux roues, découpées pour tourner utilisée dans l'animation d'export (`index.html`, bloc `<svg class="vsvg">`). |
| `js/app/sauvegarde-demarrage.js` | Sauvegarde automatique, démarrage, écran d'accueil. |
| `js/vendor/jszip.min.js` | Bibliothèque externe (création du .docx). |

L'ordre des `<script>` dans `index.html` compte : ne pas le changer.

## Ajouter un cas ou un modèle de vérification
- Nouveau modèle : ajouter une ligne dans `PRE` (`rapport-intervention.js`).
- Nouveau cas : l'ajouter dans `CAS` et `ITV_CAS` (ordre et parties actives), puis ses blocs dans `itvSecs`.
