# Guide du code — Générateur de rapports AAI

Ce guide explique comment l'application fonctionne, pour pouvoir la lire et la modifier soi-même.
Pas besoin de tout comprendre d'un coup : lisez la partie 1, puis revenez aux autres quand vous en avez besoin.

---

## 1. Les 3 langages de l'application

Une page web est faite de 3 types de fichiers :

| Langage | Rôle | Dans ce projet |
|---|---|---|
| **HTML** (`.html`) | Le squelette : ce qu'il y a sur la page (boutons, zones). | `index.html` |
| **CSS** (`.css`) | L'apparence : couleurs, tailles, positions. | dossier `css/` |
| **JavaScript** (`.js`) | Le comportement : ce qui se passe quand on clique, les calculs, l'export Word. | dossier `js/` |

Le navigateur (Safari, Chrome…) lit `index.html`. Ce fichier charge ensuite les `.css`, puis les `.js` **dans l'ordre** où ils sont écrits en bas du fichier.
Cet ordre compte : un fichier peut utiliser ce qu'un fichier **précédent** a défini, pas l'inverse.

---

## 2. L'idée centrale : « l'état » (`state`)

Tout le rapport en cours est rangé dans **une seule variable** JavaScript : `state`, définie dans `js/donnees/rapport-mesure.js`.

```js
state = {
  info:  { titre: "...", client: "...", site: "...", date: "2026-12-14", ... },  // l'en-tête
  mode:  "mesure",                  // ou "interv" pour le rapport d'intervention
  order: ["ident", "schemas", ...], // l'ordre des parties
  on:    { ident: true, cta: false },// parties incluses ou non
  secs:  { ident: {titre, blocks}, ... } // le contenu de chaque partie
}
```

Tout le programme tourne autour de cette variable :

```
            l'utilisateur tape ou clique
                        │
                        ▼
         ┌──────── state (les données) ────────┐
         │                │                    │
         ▼                ▼                    ▼
  renderEditor()    renderPreview()       exportWord()
  formulaire à      pages A4 à droite     fichier .docx
  gauche
```

- **`renderEditor()`** (`js/editeur/formulaire.js`) dessine le formulaire de gauche à partir de `state`.
- **`renderPreview()`** (`js/apercu/rapport.js`) dessine les pages A4 de droite à partir de `state`.
- **`exportWord()`** (`js/export/word-base.js`) fabrique le fichier Word à partir de `state`.
- La **sauvegarde automatique** (`js/app/sauvegarde-demarrage.js`) enregistre `state` sur l'appareil à chaque modification.

👉 Retenez ceci : **on ne modifie jamais l'affichage directement.** On modifie `state`, puis on redessine.

---

## 3. Parties et blocs

Un rapport = une liste de **parties** (« IDENTIFICATION », « CONCLUSION »…).
Une partie = un titre + une liste de **blocs**. Chaque bloc a un type `t` :

| `t` | Ce que c'est | Fonction qui le fabrique |
|---|---|---|
| `h` | Sous-titre | `H("texte")` |
| `text` | Paragraphe | `T("texte")` |
| `kv` | Lignes « libellé : valeur » avec cases à cocher | `KV(colonnes, [C(...), ...])` |
| `table` | Tableau | `TBL(colonnes, lignes, largeur1reColonne)` |
| `lines` | Zone de texte libre | `LN("Titre :", nbLignes)` |
| `items` | Photos / schémas | `IT([])` |
| `sign` | Date + signature | `SG()` |
| `mach` | Relevé de mesures d'une machine | `MACH()` |
| `chk` | Vérification d'un équipement (intervention) | `CHK("vent")` |
| `cmp` | Mesures de débit sur plusieurs années | `CMP(nbAnnées)` |
| `perio` | Tableau de périodicité | `PERIO()` |
| `filt` | Filtres (type, dimensions, ΔP lue) + photo du manomètre | `FILT()` |

Dans les textes et les cases de tableau, des **codes spéciaux** deviennent des champs de saisie :

| Code | Devient |
|---|---|
| `[________]` | un champ vide à remplir |
| `{{texte}}` | un champ déjà rempli avec « texte » |
| `☐ OUI ☐ NON` | deux cases à cocher (`☒` = cochée) |
| `**texte**` | du **gras** |

Exemple, une ligne du tableau de conformité :

```js
["Débit global d'air extrait", Z + " m³/h", Z + " m³/h", "☐ OUI ☐ NON"]
//  1re colonne fixe           champ à remplir            2 cases à cocher
```
(`Z` est un raccourci pour `"[________]"`.)

---

## 4. Où sont les fichiers, et lequel modifier ?

```
js/
├── donnees/     ← LE CONTENU des rapports (le plus souvent, c'est ici qu'on modifie)
│   ├── rapport-mesure.js         parties du rapport de mesure initial, state
│   ├── rapport-intervention.js   parties du rapport d'intervention, calculs de débit
│   ├── base-donnees.js           listes de la base de données (appareils, opérations…)
│   └── ressources.js             logo et modèle Word en base64 : NE PAS TOUCHER
├── editeur/     ← LE FORMULAIRE de gauche
│   ├── formulaire.js             cartes de saisie, gestion des clics
│   ├── intervention.js           cartes propres au rapport d'intervention, annuler/rétablir
│   ├── base-donnees-ecran.js     écran « 🗂 Base de données » + menus déroulants
│   ├── controle-periodique.js    écran du contrôle périodique annuel
│   ├── filtres.js                carte « Filtres et manomètre » (menus type / dimensions, photo)
│   ├── navigation-parties.js     parties repliables + clic sur un titre de l'aperçu
│   ├── calcul-debit.js           débit ⇄ vitesse de référence avec le Ø (relevé des mesures)
│   ├── import-initial.js         import du Word du rapport initial dans le contrôle annuel
│   └── photos-legendes.js        photos et flèches de légende
├── apercu/      ← LES PAGES A4 de droite
├── export/      ← LE FICHIER WORD (création et ré-import)
├── app/         ← accueil, sauvegarde, démarrage, animations
└── vendor/      ← bibliothèques externes (jszip, pdf.js) : NE PAS TOUCHER
```

| Je veux… | Fichier |
|---|---|
| changer un texte, un tableau, une partie du rapport de mesure | `js/donnees/rapport-mesure.js` |
| changer une partie du rapport d'intervention | `js/donnees/rapport-intervention.js` (`itvSecs`) |
| ajouter un modèle de vérification (ventilateur, CTA…) | **sans coder** : 🗂 Base de données → onglet « Modèles de vérification ». (`PRE` dans `rapport-intervention.js` ne sert plus que de liste de départ.) |
| changer une liste de la base proposée au premier lancement, ou ajouter un onglet | `js/donnees/base-donnees.js` (`BDD_LISTES`) |
| changer le contrôle périodique (examens, paramètres…) | `js/donnees/rapport-intervention.js` (`CTRL`, section 4 bis) |
| changer une couleur ou une taille | `css/…` |

---

## 5. Exemples pas à pas

### Ajouter un point de contrôle au modèle « Ventilateur »
Dans `js/donnees/rapport-intervention.js`, cherchez `vent:` et ajoutez votre texte à la liste :

```js
vent: ["Ventilateur", "Ventilateur", 1, [
  "État général", "Sens de rotation", ..., "Manchette souple",
  "Graissage des paliers"          // ← nouveau point
]],
```

### Ajouter une ligne au tableau du contrôle annuel
Dans le même fichier, cherchez `i_ctrl:` puis ajoutez une ligne au tableau :

```js
["Vitesse d'air en façade de captage", Z + " m/s", Z + " m/s", "☐ OUI ☐ NON"],
```

⚠ Chaque ligne se termine par une **virgule**, sauf la dernière de la liste. Un oubli de virgule ou de guillemet empêche toute l'appli de démarrer.
En cas de doute : ouvrez la page dans Chrome sur PC, touche **F12**, onglet **Console**. L'erreur et son numéro de ligne s'y affichent en rouge.

---

## 6. La base de données

- Bouton **🗂 Base de données** (en haut de l'appli, ou sur l'accueil). Un **onglet par liste** : appareils de mesure, opérations de maintenance, modèles de vérification (par type d'entretien).
- Chaque liste est rangée dans la mémoire du navigateur de **chaque appareil** (`localStorage`). Aucune connaissance en code n'est nécessaire pour la modifier.
- Pour avoir **les mêmes listes sur toutes les tablettes** : **Exporter (Excel)** sur une tablette, envoyer le fichier `.csv`, puis **Importer** sur les autres. On peut aussi modifier le fichier dans Excel avant l'import.
- Les listes sont décrites dans `BDD_LISTES` (`js/donnees/base-donnees.js`). Pour **ajouter un onglet**, on ajoute une entrée : nom de rangement, titre, colonnes. L'écran et l'export Excel s'adaptent tout seuls.

---

## 6 ter. Le contrôle périodique (un bloc « sur mesure »)

La plupart des blocs (tableaux, textes) sont génériques. Le contrôle périodique est un bloc **spécial** (`t: "ctrl"`), qui a besoin de 3 choses :
1. **ses données et calculs** : `CTRL()` et `ctrlVRef`, `ctrlQMes`, `ctrlEcart` dans `rapport-intervention.js`. Par exemple, vitesse = débit ÷ 3600 ÷ section, avec section = π × Ø² ÷ 4 ;
2. **son écran de saisie** : `ctrlEd()` dans `js/editeur/controle-periodique.js` ;
3. **sa conversion en blocs ordinaires** : `ctrlBlocks()`, qui fabrique texte + tableaux. L'aperçu (`rapport.js`) et le Word (`word-rapport.js`) savent déjà les afficher.

C'est le modèle à suivre pour créer un nouveau type de bloc.

---

## 6 bis. L'historique des rapports

Fichier : `js/app/historique.js`. Les rapports sont rangés dans la base **IndexedDB** du navigateur, sur l'appareil :
- `aai-hist-index` : la liste légère (client, site, dates) affichée sur l'accueil ;
- `aai-hist-<numéro>` : chaque rapport complet, photos comprises.

Chaque rapport reçoit un numéro unique, `state.hid`. Quand on archive un rapport qui a déjà un numéro, sa fiche est **remplacée** au lieu d'être recopiée.
Le fichier montre une technique utile : **« envelopper » une fonction existante**. On garde l'ancienne `exportWord` dans une variable, puis on la remplace par une nouvelle qui archive le rapport **puis** appelle l'ancienne. Ça ajoute un comportement sans toucher au fichier d'origine.

---

## 7. Publier une mise à jour

1. Modifier les fichiers.
2. Dans `sw.js`, augmenter le numéro : `var V = "aai-rapport-v33";` → `v34`. Sinon, les tablettes gardent l'ancienne version en mémoire.
3. Si vous avez **ajouté un nouveau fichier**, l'ajouter aussi dans la liste `FILES` de `sw.js` (sinon il ne marche pas hors ligne).
4. Envoyer sur GitHub (et fusionner dans `main`). Les tablettes ouvertes avec du réseau se mettent à jour **toutes seules** : l'appli se recharge d'elle-même quelques secondes après.
5. Si vous changez la **structure** d'un rapport (titre de partie, nouvelle partie…), pensez à `migrerBrouillon()` à la fin de `js/donnees/rapport-mesure.js` : elle met à jour les brouillons déjà commencés.

---

## 8. Vocabulaire JavaScript rencontré dans le code

| Écrit | Signifie |
|---|---|
| `var x = 3;` | crée une variable `x` qui vaut 3 |
| `function f(a) { ... }` | définit une fonction (une recette réutilisable) qui reçoit `a` |
| `return x;` | la fonction renvoie `x` |
| `[a, b, c]` | une liste (tableau) |
| `{ nom: "x", age: 3 }` | un objet : des valeurs rangées sous des noms |
| `liste.map(function (x) { ... })` | fabrique une nouvelle liste en transformant chaque élément |
| `liste.forEach(function (x) { ... })` | fait quelque chose pour chaque élément |
| `liste.filter(function (x) { ... })` | garde seulement les éléments qui répondent « vrai » |
| `a === b` | a est égal à b ? |
| `a ? b : c` | si a, alors b, sinon c |
| `// texte` ou `/* texte */` | commentaire : ignoré par l'ordinateur, écrit pour les humains |

---

## 9. État de la réécriture du code

L'ancien code était très compact (tout sur une ligne). La réécriture lisible se fait fichier par fichier, en vérifiant à chaque fois que le résultat est **identique** :

- ✅ `js/donnees/rapport-mesure.js`
- ✅ `js/donnees/rapport-intervention.js`
- ✅ `js/donnees/base-donnees.js` (nouveau)
- ✅ `js/editeur/base-donnees-ecran.js` (nouveau)
- ✅ `js/editeur/controle-periodique.js` (nouveau)
- ✅ `js/editeur/calcul-debit.js` (nouveau)
- ✅ `js/editeur/import-initial.js` (nouveau)
- ✅ `js/app/historique.js` (nouveau)
- ✅ `js/app/animation-export.js` (nouveau)
- ⏳ `js/editeur/formulaire.js`, `js/editeur/intervention.js`
- ⏳ `js/apercu/…`, `js/export/…`, `js/app/…`
