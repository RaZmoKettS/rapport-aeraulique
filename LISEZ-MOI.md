# Générateur de rapports AAI — organisation des fichiers

Ouvrir `index.html` (ou le publier tel quel avec tout le dossier). Pour publier une mise à jour : modifier un fichier, puis augmenter le numéro de version dans `sw.js` (`aai-rapport-v33` -> `v34`).

📘 **Pour apprendre le code :** lire `GUIDE-DU-CODE.md`.

| Fichier | Rôle |
|---|---|
| `index.html` | Squelette de la page (en-tête, zones, liste des scripts). Ne contient plus de code. |
| `css/styles.css` | Styles de base (écran, mobile, pages A4, animations). |
| `css/theme-pro.css` | **Habillage visuel de l'appli** (couleurs, cartes, transitions). Ne touche ni aux pages A4 ni au .docx. Retirer son `<link>` dans `index.html` pour revenir à l'ancien style. |
| `js/donnees/ressources.js` | Logo, bandeau, modèle Word en base64. Ne pas toucher. |
| `js/donnees/rapport-mesure.js` | Rapport de mesure **initial** (Dossier de Valeurs de Référence, arrêté 1987) : parties, types de contrôle, état du rapport. |
| `js/donnees/base-donnees.js` | **Base de données** (une liste par onglet : appareils de mesure, opérations de maintenance, modèles de vérification) : listes par défaut, lecture / écriture sur l'appareil, export / import Excel (.csv). Ajouter un onglet = une entrée dans `BDD_LISTES`. |
| `js/donnees/rapport-intervention.js` | **Rapport d'intervention** : modèles de vérification (`PRE`), les 3 cas (`CAS`, `ITV_CAS`, `itvSecs`), périodicité (`PER`), calculs de débit, tableaux, page de garde. |
| `js/apercu/outils-pagination.js` | Découpage en pages A4, cadre de page. |
| `js/apercu/rapport.js` | Transforme les parties en pages (sommaire, tableaux, signatures). |
| `js/editeur/formulaire.js` | Formulaire de gauche (cartes de saisie, clics). |
| `js/editeur/photos-legendes.js` | Photos et légendes fléchées. |
| `js/editeur/base-donnees-ecran.js` + `css/base-donnees.css` | Écran à onglets « 🗂 Base de données », menu déroulant sur chaque ligne des tableaux « Instruments de mesure », menu « Ajouter une opération » du tableau de périodicité. |
| `js/editeur/navigation-parties.js` | Parties du formulaire **repliables** (seule la 1re est ouverte au départ ; « Ouvrir ▾ », « ▴ Replier », « Tout déplier / replier » dans « Structure et titres ») et **clic sur un titre de l'aperçu** (ou du sommaire) → la partie s'ouvre à gauche, avec un léger surlignage. Une partie repliée n'est pas dessinée : formulaire ~4× plus rapide. |
| `js/editeur/calcul-debit.js` | Rapport initial, relevé des mesures : avec le **Ø gaine**, sur la ligne « Réf. » seulement, taper le débit calcule la vitesse et inversement. La ligne « Mesuré » n'est jamais calculée. |
| `js/editeur/import-initial.js` | Bouton « 📄 Importer le Word du rapport initial » du contrôle périodique : recopie n°, date, type de locaux, débits, intensités (triphasé) et variateur du rapport initial comme références. |
| `js/editeur/controle-periodique.js` + `css/controle.css` | Écran de saisie du **contrôle périodique annuel** (rapport d'intervention) en 6 étapes ; données et calculs dans `rapport-intervention.js` (section 4 bis). |
| `js/editeur/intervention.js` | Saisie du rapport d'intervention, sélecteur type/cas, annuler/rétablir. |
| `js/export/word-base.js` | Bouton d'export, briques XML Word, assemblage du .docx. |
| `js/export/word-import.js` | Bouton « Importer » : rouvre dans l'appli un .docx exporté par l'appli (données invisibles ajoutées à l'export). |
| `js/export/word-rapport.js` | Conversion des parties en XML Word. |
| `js/app/ambiance-mode.js` | Apparence seulement : couleur et animation propres à chaque type de rapport, barre de sections. Aucun lien avec l'export Word. |
| `js/app/accueil.js` | **Page d'accueil** et une page par type (`#mesure`, `#intervention`). Chaque type a son propre brouillon. |
| `css/accueil.css` | Apparence de l'accueil et du bandeau « Type de rapport ». |
| `img/peugeot-expert.png`, `img/roue-av.png`, `img/roue-ar.png` | Photo du Peugeot Expert (fond transparent) et ses deux roues, découpées pour tourner utilisée dans l'animation d'export (`index.html`, bloc `<svg class="vsvg">`). |
| `js/app/sauvegarde-demarrage.js` | Sauvegarde automatique, démarrage, écran d'accueil. |
| `js/app/historique.js` + `css/historique.css` | **Historique des rapports** (liste sur l'accueil) : archivage automatique, réouverture, recherche, suppression. |
| `js/app/transfert.js` + `css/transfert.css` | **Transfert tablette ↔ PC** (bouton 📤) : brouillon + Base de données dans un fichier `.aai` chiffré par mot de passe (AES-GCM, PBKDF2 600 000 tours, dans le navigateur). Ouverture par bouton ou glisser-déposer ; sur PC (Edge / Chrome), dossier retenu (réseau, OneDrive) et « Reprendre le dernier rapport ». Le mot de passe n'est enregistré nulle part : perdu = fichier illisible. |
| `js/app/animation-export.js` + `css/animation-export.css` | Animation de l'export Word (feuilles, étapes, confettis). Apparence seulement. |
| `js/vendor/jszip.min.js` | Bibliothèque externe (création du .docx). |

L'ordre des `<script>` dans `index.html` compte : ne pas le changer.

## Ajouter un cas ou un modèle de vérification
- Nouveau modèle : ajouter une ligne dans `PRE` (`rapport-intervention.js`).
- Nouveau cas : l'ajouter dans `CAS` et `ITV_CAS` (ordre et parties actives), puis ses blocs dans `itvSecs`.


## Ajouts récents
- **Nom du fichier Word** : type de rapport + Réf. AAI, ex. `Rapport_intervention_26-EZ.docx` (le site si la Réf. AAI est vide). Code : `js/export/word-base.js`.
- **Formulaire rangé par parties repliables** et **titres de l'aperçu cliquables** (voir `js/editeur/navigation-parties.js`).
- **Noms des rapports** : « Rapport de mise en service » (ancien rapport de mesure initial) et « Rapport d'intervention », avec un sous-titre « Contrôle périodique annuel – Maintenance » sur la page de garde (lignes 2 et suivantes du titre). Fichiers Word : `Rapport_mise_en_service…` / `Rapport_intervention…`.
- **Côté électrique et acoustique, même modèle dans les 2 rapports** : « Intensités sur phases » (Tension, PH 1, PH 2, PH 3) et « Variateur » (Fréquence, Puissance moteur, Tension, V de rotation, Activation du mot de passe) **par ventilateur** (extraction, soufflage / recyclage), puis « Mesure de bruit » (à 1,5 m du ventilateur, au poste de travail 1 et 2). Mise en service : `ELEC()` et `LIGNES_…` dans `rapport-mesure.js`, chaque tableau se supprime d'un ✕. Contrôle annuel : étapes 4 à 6, boutons « Pas de variateur » / « Pas de mesure de bruit », ✕ par ligne. L'import du Word de mise en service reprend ces tableaux.
- **Mises à jour plus fiables** (`sw.js`) : chaque version est servie d'un bloc depuis son propre cache (plus de mélange de fichiers de 2 versions), téléchargée sans passer par le cache du navigateur, et le numéro de version en bas de l'accueil s'affiche même si le service worker répond en retard.
- **Deux rapports qui se répondent** : le rapport de mesure = **rapport initial** (valeurs de référence), le rapport d'intervention = **rapport périodique annuel** (nouveau titre « RAPPORT DE CONTRÔLE PÉRIODIQUE ANNUEL » ; noms des fichiers Word `Rapport_initial…` / `Rapport_periodique_annuel…`).
- **Contrôle périodique comparable au rapport initial** (8 étapes, `js/editeur/controle-periodique.js`) : débits, **intensité des 3 phases** (triphasé), **variateur de fréquence** (bouton « Pas de variateur »), autres paramètres, examens, bilan. Les non-conformités vont dans la synthèse.
- **Import du rapport initial** dans le contrôle annuel (`js/editeur/import-initial.js`) : les valeurs mesurées du rapport initial deviennent les références du contrôle. Les mesures du jour restent à saisir.
- **Les mesures ne sont jamais calculées** : on tape ce qu'on mesure (vitesse et/ou débit). Seules la vitesse de référence (Ø + débit) et l'écart se calculent.
- **Même design pour les 2 rapports** : tableaux du rapport initial en sous-cartes arrondies, cases ☐ OUI / ☐ NON en boutons (cocher OUI décoche NON).
- **Version affichée en bas de l'accueil** (« Version v29 ») : pour vérifier qu'un appareil a bien la dernière mise à jour. Le numéro vient de `sw.js`.
- **Débit ⇄ vitesse automatiques** : dans le rapport de mesure (champ « Ø gaine » de chaque point, `js/editeur/calcul-debit.js`) et dans le contrôle périodique (mesure du jour : vitesse **ou** débit, l'autre se calcule).
- **Opérations de maintenance par type d'entretien** : nouvelle colonne « Type d'entretien » dans l'onglet « 🗓 Opérations de maintenance ». Un nouveau rapport d'intervention reçoit les opérations de son type (CTA, dépoussiéreur, brouillard d'huile) + celles « Tous les types » ; le menu « Ajouter une opération » les range dans cet ordre. Une ancienne liste enregistrée est complétée toute seule (`bddCompleter`, `js/donnees/base-donnees.js`).
- **Liste des appareils de mesure remise** automatiquement si elle manque dans un brouillon (`remettreInstruments`, `js/donnees/rapport-mesure.js`).
- **Rapport de mesure plus propre** : nature de l'intervention et type de locaux en pastilles, bilan SUIT / NE SUIT PAS exclusif (un seul choix), titre en double retiré, champs « Installation » / « Polluants » en pleine largeur.
- **Pas de saut d'écran** : le formulaire garde sa position quand il se redessine, et les cases cachées des pastilles / boutons d'import sont ancrées à leur bouton.
- **Modèles de vérification dans la base de données** (3e onglet « 🔧 Modèles de vérification ») : équipement, type d'entretien (CTA / Dépoussiéreur / Brouillard d'huile / Tous), points de contrôle (un par ligne), colonnes valeur / situation. Dans « Vérifications par équipement », le menu « + Ajouter » propose d'abord les modèles du type d'entretien en cours, puis ceux valables pour tous, puis les autres.
- **Contrôle périodique annuel = partie obligatoire** du rapport d'intervention, avec un écran en 6 étapes : type de locaux, rapport de référence, débits, autres paramètres, examens, bilan. Débits : on saisit **Ø + débit de référence** → la vitesse de référence se calcule ; on saisit la **vitesse mesurée** → le débit mesuré et l'écart (%) se calculent. Les non-conformités vont dans la synthèse des défauts de la conclusion.
- **Base de données à onglets** (bouton « 🗂 Base de données ») : appareils de mesure + opérations de maintenance (périodicité). Les tableaux « Instruments de mesure » sont un menu déroulant par ligne ; le tableau de périodicité a un menu « Ajouter une opération de la base ».
- **Cases à cocher en pastilles** : on touche la pastille pour cocher ; les ✕ et « + Case à cocher » sont rangés derrière « ✎ Modifier les choix ».
- **Retirer / remettre une partie entière** : bouton « ✕ Retirer cette partie » en haut de chaque partie facultative. Une partie retirée reste affichée en bandeau pointillé avec « + Ajouter cette partie » ; son contenu est conservé. Un équipement des vérifications se supprime aussi d'un ✕, même fermé.
- **Rapport de mesure = rapport initial, partout** : plus aucune mention du contrôle périodique (titre, phrase sous le titre, rappel, « Type de locaux »). Les anciens brouillons sont mis à jour à l'ouverture (`migrerBrouillon()`, fin de `js/donnees/rapport-mesure.js`). Dans le rapport d'intervention, choisir la nature « Contrôle périodique annuel » ajoute d'office la partie correspondante.
- **Mise à jour automatique** : quand une nouvelle version est publiée, l'appli se recharge seule (brouillon enregistré avant) : plus besoin de la fermer / rouvrir.
- **Animation d'export** (`js/app/animation-export.js`, `css/animation-export.css`) : feuilles qui volent dans la camionnette, étapes cochées, confettis AAI.
- **Historique des rapports** (bas de l'accueil) : chaque rapport est rangé automatiquement à l'export Word, au « Nouveau rapport », et quand on rouvre un ancien rapport. Recherche par client, site, n° d'affaire ou date ; **Ouvrir** pour le reprendre, 🗑 pour le supprimer. Stocké uniquement sur l'appareil (IndexedDB), jamais envoyé sur Internet. Un même rapport n'est jamais en double : son numéro `state.hid` permet de le mettre à jour.
- **Rôles des 2 rapports** : le rapport de mesure sert au rapport **initial** (Dossier de Valeurs de Référence). Le **contrôle annuel** est une partie du rapport d'intervention : « Contrôle périodique annuel (arrêté du 8 octobre 1987) », proposée décochée dans les 3 cas (`i_ctrl` dans `js/donnees/rapport-intervention.js`).
- **Instruments de mesure et certificats d'étalonnage** (les 2 rapports) : tableau « Type d'appareil / Référence / Certificat d'étalonnage » + bouton **📄 Importer un PDF** : chaque page du PDF est ajoutée en pleine page à la suite du rapport (aperçu et Word). Le modèle est dans `js/donnees/rapport-mesure.js` (`BASE.instr`, `INSTR`) et `js/donnees/rapport-intervention.js` (`i_app`). Le rendu du PDF utilise `js/vendor/pdf.min.js` + `pdf.worker.min.js` (chargés seulement à l'import).
- **Rapport de mesure, côté électrique** : intensité des phases L1/L2/L3 + paramètres du variateur de fréquence, présents dans les 3 types de contrôle (non spécifique, spécifique, recyclage). Le bloc est défini une seule fois par `ELEC(lib)` dans `js/donnees/rapport-mesure.js` ; `lib` adapte le titre (ventilateur de soufflage / d'extraction, d'extraction, de recyclage). Si un ventilateur n'a pas de variateur, supprimer simplement le bloc dans l'éditeur.
- **Logo AAI** : `img/logo-aai.svg` (vectoriel) pour l'en-tête et l'écran de démarrage. Le Word garde l'image PNG d'origine (`ressources.js`).
- **Tablette** (iPad, Android, 600 à 1180 px, portrait et paysage) : en-tête sur une seule ligne (logo, type de rapport, boutons courts), accueil en grandes cartes centrées, zones tactiles confortables. Les règles sont à la fin de `css/accueil.css`. Moins de 900 px : onglets Formulaire / Aperçu ; à partir de 900 px : formulaire et aperçu côte à côte.

- **Fluidité tablette** : l'aperçu A4 n'est plus redessiné à chaque événement mais une fois, juste après le clic (`schedulePreview` dans `js/editeur/formulaire.js`, 40 ms pour une case, 250 ms pendant la frappe) ; la pagination (`renderPreview`, `js/apercu/rapport.js`) ne fait plus qu'une passe quand les numéros de page du sommaire ne changent pas ; effets visuels allégés sur écran tactile à la fin de `css/theme-pro.css`.
- **Cases ☐ / ☒ dans le Word** : écrites dans leur propre run en police « MS Gothic » (`wr()` dans `js/export/word-base.js`). Calibri n'a pas ces symboles et Word les remplaçait par un autre caractère (« ≈ »).
- **Rapport d'intervention, partie 2** : chaque point de vérification a un ✕ ; nouveau bouton « 🧹 Retirer les points non vérifiés » dans chaque équipement (retire d'un coup les points sans état Correct / Défaut / N/A, avec confirmation). Code : `cclean` dans `js/editeur/intervention.js`.
