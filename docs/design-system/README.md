# Design system « Etavia »

Style, composition et règles anti « IA slop » : [direction artistique](direction-artistique.md), à lire avant tout écran.

Décisions visuelles validées. Les valeurs réelles (couleurs, polices, échelle de texte) sont définies une seule fois dans `apps/web/src/styles/design-system/` ; ce document n'en recopie pas les valeurs.

## Sources

- Fichier Figma : https://www.figma.com/design/7gpRvkpeUJQrQE7M5JzTnW/SAE_501_Bryan_Menoux?node-id=0-1
- Frame « Design system · Altitudes » : node 38:8. Palette d'origine : frame « Altitudes · Palette de couleurs », node 35:2.
- Inspiration : Moodboard (node 2:3) et tableau Pinterest de référence https://fr.pinterest.com/bryanmenoux/sae-501/
- Inspiration des découpes : affiches de voyage et de nature à photo encadrée d'une couleur franche, avec du texte logé dans des encoches arrondies.

## Où sont les valeurs

| Sujet | Fichier |
|---|---|
| Palette et rôles (fond, texte, action, bordure, focus, graphiques) | `apps/web/src/styles/design-system/tokens.css` |
| Échelle de texte H1 à H5 et corps, par breakpoint | `apps/web/src/styles/design-system/typography.css` |
| Ordre d'import du système | `apps/web/src/styles/design-system/index.css` |
| Mapping vers Tailwind v4 (polices, rayons) | `apps/web/src/styles/global.css` (bloc `@theme inline`) |
| Épaisseur du cadre et rayon des découpes, par breakpoint | `apps/web/src/styles/design-system/tokens.css` (`--frame-thickness`, `--frame-radius`) |

## Choix validés

- **Palette** : cinq couleurs de la frame Figma. Le texte courant est Nuit alpine sur fond clair. Le rouge est uniquement Vermillon.
- **Titres** : Barlow Condensed Black. Condensée et très grasse. Sur les écrans à découpes, le titre de page est en capitales et porte un surlignage Lichen (`bg-accent`, `rounded-lg`) (classe `title-highlight`) sur un seul mot : le mot unique du titre (« Connexion ») ou son mot clé (« Créer un **compte** »).
- **Corps et interface** : Nunito. Arrondie et fluide.
- **Forme** : une seule unité de rayon, dans `tokens.css` (`--radius`). Tous les rayons sont dérivés de cette valeur dans `global.css`. Les boutons, champs et alertes utilisent `rounded-lg`, les cartes et panneaux `rounded-xl`, les pastilles `rounded-full` et les photos découpées `--frame-radius`.
- **Destructif** : fond Vermillon, traits et icônes Vermillon. Le texte d'erreur reste en Nuit alpine, pour garder le contraste AAA.

## Rôles des couleurs

Ce site a une couleur qui attire l'œil et une couleur qui structure.

| Couleur | Token | Rôle | Emplois |
|---|---|---|---|
| Lichen (vert vif) | `accent` | **Couleur principale de la marque**, la plus utilisée des couleurs vives. Elle vivifie et guide le regard. | Cadre des découpes, mot surligné, survol des boutons, repère actif, bouton sur fond bleu |
| Nuit alpine (bleu) | `primary` | Couleur de structure, au sens technique « primary » de shadcn. | Texte, boutons principaux, fonds de texte (`bg-primary text-primary-foreground`) |
| Brume | `secondary` | Soutien discret. | Pastilles, fonds secondaires |
| Vermillon | `destructive` | Destructif et erreurs uniquement. | Suppression, alerte |

- « Couleur principale » désigne ici le Lichen. Le token `primary` reste la Nuit alpine : ne pas échanger les deux tokens.
- **Une seule couleur de bouton** : l'action principale est `btn-primary` (Nuit alpine) partout. La hiérarchie vient du style (plein, contour, discret), pas d'une seconde couleur. Une seule action pleine par vue, sauf dans une liste où chaque ligne attend une décision (« Accepter » en `btn-primary`, « Refuser » en `btn-destructive`).
- **Aucun bouton à texte sans fond, bordure ni couleur de rôle** : `btn-ghost` sert seulement aux boutons à icône et aux numéros de page. Une action secondaire est en `btn-outline`.
- **`btn-accent` uniquement sur fond Nuit alpine**, ou quand le bleu domine autour du bouton au point qu'un bouton bleu s'y perdrait. Jamais à côté d'un `btn-primary` comme second choix.
- `btn-destructive` reste réservé aux refus et aux suppressions : c'est un rôle, pas une variante décorative. Dans une ligne de liste, « Supprimer » est en `btn-remove` : texte Vermillon sans fond, puis fond Vermillon et texte clair au survol.
- **Fonds de texte** : un bloc Nuit alpine porte du texte Neige (13,42:1) ; un mot peut y être mis en Lichen (10,91:1). Le surlignage d'un titre sur fond clair reste Lichen.
- Le Lichen s'emploie en aplat avec un texte Nuit alpine. Jamais comme texte sur fond clair.

- **Couleurs des membres** (`--member-1` à `--member-9`, ou une couleur choisie par la personne) : elles servent seulement à reconnaître une personne d'un voyage, en pastille ou en morceau de barre, toujours avec son nom à portée. Jamais pour du texte, un bouton ou un fond. Contraste d'au moins 3:1 sur le fond de page. Ni Lichen ni Vermillon, qui gardent leur rôle.

## Fonds et blancs

Le fond de page et les cartes sont des blancs cassés, sans blanc pur. Recherche faite sur les pratiques courantes : un fond légèrement chaud, proche de la teinte de Neige, réduit l'éblouissement sur les grandes surfaces ; les éléments en relief restent un cran plus clairs que le fond. Sources : [Harvard, contraste suffisant](https://accessibility.huit.harvard.edu/use-sufficient-color-contrast), [Applet Studio, palettes off-white](https://www.applet.studio/blog/off-white-color-palettes), [Media.io, off white](https://www.media.io/colors/off-white-color.html).

- **Fond de page** : blanc cassé hors palette, teinte de Neige. Ce n'est pas une valeur de la frame Figma.
- **Cartes** : blanc cassé un cran plus clair que le fond, avec une bordure.
- **Neige** : réservé aux surfaces atténuées et à la barre latérale.

## Découpes

Signature visuelle du projet : une photo posée dans un cadre Lichen, dont les bords sont creusés d'encoches qui accueillent du texte. Implémentation de référence : la connexion et l'inscription (`apps/web/src/layouts/AuthLayout.astro`, tracé dans `apps/web/src/scripts/auth-clip.ts`).

- **Composition** : écran plein. Le visuel occupe un peu plus d'une moitié, bord à bord, sans marge extérieure, ombre ni carte autour. L'autre moitié est en `bg-card` et porte le contenu. Sur mobile et tablette, le visuel devient un bandeau sous le contenu.
- **Cadre** : `bg-accent` (Lichen), d'épaisseur `--frame-thickness`.
- **Photo** : lumineuse, sans voile ni assombrissement. Le texte ne se pose pas sur la photo, il va dans une encoche.
- **Vidéo** : la photo peut être animée par une boucle muette, à caméra fixe et au mouvement lent, avec un rendu par format (ordinateur, puis mobile et tablette) et sa première frame en image de chargement. Avec `prefers-reduced-motion`, seule l'image fixe est affichée et la vidéo n'est pas téléchargée. Implémentation : `apps/web/src/scripts/auth-transition.ts`. La vidéo est fournie en WebM uniquement ; si elle ne peut pas être lue, l'image de chargement reste affichée.
- **Encoches** : chacune contient du texte, jamais d'encoche vide ou décorative. Sa taille suit celle de son contenu. Tous les angles, rentrants comme sortants, sont des arcs de rayon `--frame-radius`.
- **Placement** : encoches alternées, aux angles et sur les côtés. La marque « Etavia » occupe l'encoche de l'angle haut. Quatre encoches au maximum sur ordinateur, deux (les angles) sur mobile et tablette. Sur mobile et tablette, la connexion et l'inscription ont la même structure : la marque en haut à gauche, posée sur la page, qui ramène à l'accueil, puis le formulaire, puis le visuel jusqu'au bas de l'écran avec la seule encoche de l'angle bas.
- **Texte des encoches** : classe `frame-label`. Barlow Condensed Black, capitales, interligne serré, `text-accent-foreground`, deux lignes au maximum.
- **Symétrie** : sur ordinateur, quand le visuel change de côté, toute la composition est mise en miroir, encoches comprises. Le texte, lui, ne l'est pas.
- **Lien sur Lichen** : classes `link-reveal link-reveal-on-accent`. Pas de barre au repos. Au survol et au focus, une barre Nuit alpine (`--primary`) se déploie de gauche à droite en 500 ms. Une barre Lichen y serait invisible.

## Modales

Une modale reprend la carte de voyage : un bloc Lichen posé dans la carte, une encoche et un grand titre condensé. Implémentation : `Dialog.astro` et les classes `sheet`, `sheet-header`, `sheet-body` de `cards.css`.

- **En-tête** : bloc `bg-accent`, titre en `frame-label` aligné en bas à gauche, bouton de fermeture dans l'encoche de l'angle haut droit. C'est la seule encoche qui porte un bouton au lieu d'un texte.
- **Arrondis** : ils sont concentriques. Le bloc Lichen a le rayon de la carte moins la marge (`--sheet-inset`). L'encoche suit le cercle du bouton, avec la même marge tout autour.
- **Formulaire** : `FormDialog.astro`. L'action principale est en `btn-primary`, « Supprimer » en `btn-destructive` plein.
- **Confirmation** : jamais `window.confirm` ni `window.alert`. `askConfirmation` et `showFailure` (`scripts/dialogs.ts`) ouvrent une modale commune, placée dans `Layout.astro`. Le titre pose la question, le texte dit la conséquence, le bouton reprend le verbe de l'action : en `btn-destructive` pour une suppression, sinon en `btn-primary`. « Annuler » est en `btn-outline`. Dans une page, il suffit de `data-confirm`, `data-confirm-detail` et `data-confirm-action`.
- **Champs** : l'unité (`unit="€"`) et la flèche des listes sont placées dans le champ, à droite. Pas de champ seul sur une demi-ligne.
- **Choix de personnes** : une seule ligne qui glisse horizontalement (`choices choices-slide`), jamais de retour à la ligne.
- Sur mobile, la modale est collée au bas de l'écran.

## Pleine largeur

Les pages occupent toute la largeur de l'écran, sans colonne centrée ni largeur maximale. Les valeurs sont dans `tokens.css` et `layout.css`.

- **Marge unique** : `--page-gutter` s'applique à l'en-tête, à la bannière et au contenu (`page`), qui restent alignés.
- **Bord à bord** : la carte et la messagerie touchent les bords de l'écran (`isEdgeToEdge` dans `TripLayout`), sans cadre ni ombre autour.
- **Listes à suivre dans l'ordre** (tâches, équipement, locations) : une seule colonne (`item-list`), pour que l'ordre se lise de haut en bas. Les filtres sont dans une colonne à gauche (`browse` et `filter-panel`), qui reste visible pendant le défilement. À droite, la barre de tri (`item-list-bar`) et les lignes prennent la place restante, au plus `--list-width`. Chaque élément est une ligne (`item-row`) en deux blocs. À gauche, le nom et ses étapes en pastilles (`item-title`), puis les détails juste en dessous. À droite, le prix et les actions (`item-side`), centrés en hauteur. Sur mobile, le second bloc passe sous le premier.
- **Une seule grille pour le reste** (voyages, membres, catégories du budget, réglages) : `item-grid` donne 3 colonnes sur ordinateur, 2 sur tablette et petit ordinateur, 1 sur mobile, sur toutes les pages. Ne pas choisir un autre nombre de colonnes pour une page.
- **Deux zones** : `split` réserve une de ces colonnes au résumé et laisse les autres au contenu. `split-end` met cette colonne à droite. `split-map` est la seule exception : la liste des étapes prend environ 40 % de la largeur, la carte le reste.
- **Blocs** : chaque élément d'une grille ou d'une liste ordonnée est une carte (`item-card`) avec sa bordure et son fond. Un élément terminé passe sur le fond atténué, sans ombre (`item-card-done`). Les lignes à simple filet (`panel-row`) servent à l'intérieur d'un bloc ou d'une colonne étroite.
- **Barre d'outils** (voyages, budget) : sur grand écran, la recherche et les filtres sont sur une seule ligne (`toolbar`), à la même hauteur et alignés en haut comme en bas, et le titre partage la sienne avec les onglets (emplacement `aside` de `TripLayout`).
- Un paragraphe garde une largeur de lecture (`max-w-prose`).

## Listes longues

- **Groupes de dépenses** (`budget-group`) : une carte bordée par groupe, repliée au-delà de 10 dépenses au total. Le titre, le nombre, le total et la barre de paiement restent lisibles sans ouvrir. Un groupe montre 10 lignes, puis le reste à la demande.
- **Pages** : 12 éléments par page avec `Pagination`, pour remplir les rangées de 2 ou 3 colonnes. Chercher, filtrer ou changer de page mène directement à la liste (`#liste`).
- **Filtres** (`FilterLinks`) : pour les tâches, l'équipement et les locations, chaque groupe est une liste dans la colonne de gauche (`display="panel"`), avec un rond plein sur le choix en cours et le nombre d'éléments à droite. Sous 64rem, chaque groupe devient un menu déroulant au-dessus de la liste. Le budget garde des liens `choice` sur une ligne. Le nombre de résultats et le bouton « Supprimer les filtres » (`ActiveFilters`) sont au-dessus des résultats.
- **Tri** : un menu « Trier par » (`SortMenu`), juste au-dessus de la liste, à droite du nombre d'éléments. Il est conservé quand on cherche, filtre ou change de page.

## Repères de carte

- **Étape** : rond Lichen numéroté (`map-number`), toujours au-dessus des autres.
- **Activité** : rond clair avec un ticket (`map-badge`).
- **Hébergement** : carré arrondi Nuit alpine avec un lit (`map-badge`). La forme, le fond et l'icône changent, pas seulement la couleur. Les mêmes repères servent de légende dans les cartes d'étape et dans les titres de la page d'une étape.
- **Élément choisi** : il est encadré dans la liste (`map-target`), son repère est entouré (`map-focused`) et son nom s'affiche au-dessus.
- **Carte d'étape** : trois niveaux. Le nom de l'étape en police de titre, puis « Activités » et « Hébergements » avec leur nombre et leur repère, puis chaque élément : nom, date, et le reste en texte atténué. Au-delà de 3 éléments, un lien ouvre la page de l'étape au lieu de déplier la liste.
- **Taille** : sur l'itinéraire et la page d'une étape, la carte est l'élément le plus grand (`map-frame-large`). Sur ordinateur, elle prend tout l'espace à droite de la liste, jusqu'au bord de l'écran, toute la hauteur sous l'en-tête, et reste visible pendant le défilement. Sur mobile, elle va d'un bord à l'autre.

## Élévations

Deux niveaux d'ombre, teintés de Nuit alpine pour rester dans la palette. Les valeurs sont dans `tokens.css`.

- **Carte** (`shadow-card`) : ombre douce au repos, pour les cartes et les panneaux.
- **Relevé** (`shadow-raised`) : utilisé au survol d'une carte cliquable, et pour les éléments au-dessus du contenu (menus, popovers).

- **Contrôle** (`shadow-control`) : ombre très légère sous les boutons pleins (primaire, secondaire, accent, destructif). Les boutons contour, fantôme et les champs n'en ont pas : leur relief vient de la bordure.

## Contrastes (cible AAA)

Texte courant : 7:1 minimum. Grand texte (14 pt gras ou 18 pt, soit 18,67 px en gras ou 24 px) : 4,5:1 minimum. Source : [WCAG, critère 1.4.6](https://w3c.github.io/wcag/understanding/contrast-enhanced.html).

| Paire | Ratio | Niveau |
|---|---|---|
| Texte Nuit alpine / fond | 14,29:1 | AAA |
| Texte Nuit alpine / carte | 14,81:1 | AAA |
| Texte atténué / fond | 7,87:1 | AAA |
| Texte atténué / carte | 8,16:1 | AAA |
| Texte Neige / bouton primaire Nuit alpine | 13,42:1 | AAA |
| Texte Nuit alpine / bouton secondaire Brume | 8,62:1 | AAA |
| Texte Nuit alpine / bouton accent Lichen | 10,91:1 | AAA |
| Texte Nuit alpine / cadre Lichen des découpes | 10,91:1 | AAA |
| Texte fond / bouton destructif Vermillon, en gras à 18,67 px | 4,54:1 | AAA pour grand texte uniquement |
| Trait Vermillon / fond (élément graphique) | 4,54:1 | 3:1 requis, OK |

**Limite à connaître.** Vermillon ne peut pas atteindre 7:1 avec du texte normal, même sur blanc. Le bouton destructif n'est donc AAA que si son libellé fait au moins 18,67 px en gras. Le texte d'erreur reste en Nuit alpine, avec un point Vermillon à côté.

Lichen sur carte blanche ne fait que 1,4:1. Il ne doit donc jamais servir de trait sur fond clair. Dans les badges, il porte un texte Nuit alpine, qui porte le sens.

## Règles d'usage

- Mobile d'abord : les tailles de base sont mobiles, puis `md:` (tablette) et `lg:` (ordinateur) les agrandissent. Les valeurs ordinateur reprennent la frame Figma.
- **Interactions** : `interactions.css` pose le curseur main sur tout ce qui réagit au clic, le curseur interdit sur les éléments désactivés, et des transitions communes (150 ms). Le mouvement est réduit pour les utilisateurs qui le demandent (`prefers-reduced-motion`). Les cartes cliquables ne bougent pas au survol : seule l'ombre passe au niveau relevé, en 300 ms. **Focus** : tout élément au focus clavier reçoit un contour Lichen (`--accent`) de 2 px, décalé de 2 px (`:focus-visible` dans `interactions.css`). Les boutons n'ont plus de règle de focus propre. Exception : sur une surface Lichen, ce contour serait invisible ; le focus y est signalé par une barre Nuit alpine (voir « Découpes »). **Liens** (classe `link-underline`, dans `interactions.css`) : au repos, une barre de soulignement Nuit alpine (`--primary`) reste visible sous le texte. Au survol et au focus, une barre Lichen (`--accent`) se déploie de gauche à droite par-dessus, en 500 ms. À la sortie, elle se rétracte vers la droite. Le texte peut passer à la ligne ; les barres suivent la boîte du lien. Le mouvement réduit est géré par la règle globale de `prefers-reduced-motion`. **Liens de navigation et logo** (classe `link-reveal`, dans `interactions.css`) : aucune barre au repos, la barre se déploie au survol et au focus. Lichen par défaut ; l'épaisseur se règle avec `link-reveal-md` ou `link-reveal-lg`.
- **Mouvement d'apparition : spécification non implémentée.** Aucun code d'apparition n'existe pour l'instant ; cette section est la référence à reprendre avec la landing page. Deux niveaux prévus. Le niveau se choisirait avec `data-motion-level` sur un conteneur ; sans attribut, ce serait le niveau léger.
  - Tableau des niveaux :

    | | Léger (défaut : application, configurateur) | Expressif (`data-motion-level="expressive"` : landing page) |
    |---|---|---|
    | Durée | 0,35 s | 0,9 s |
    | Déplacement | 8 px | 48 px |
    | Cascade entre éléments | 0,05 s | 0,12 s |
    | Échelle | aucune | départ à 0,85 avec léger rebond |
    | Titres | remontée simple | mot par mot |
    | Déclenchement | à 90 % de la hauteur d'écran | à 60 % |

  - Attributs : `data-reveal="fade | up | words | pop | count"` sur un élément, `data-reveal-group` sur un conteneur dont les enfants `data-reveal-item` apparaissent en cascade, `data-count-to` pour un compteur. Les valeurs sont des variables CSS (`--reveal-duration`, `--reveal-distance`, `--reveal-stagger`, `--reveal-scale`, `--reveal-split`, `--reveal-start`) : aucune valeur de mouvement n'est écrite dans les pages.
  - Règles du niveau léger : une apparition ne fait que faire gagner un peu de lisibilité. Pas de parallaxe, d'épinglage, de boucle, de rotation, de rebond ni de découpe de texte. Une seule apparition par bloc, jouée une fois. Les contrôles, les formulaires et les messages d'erreur ne sont pas animés à l'entrée.
  - Les effets spectaculaires (parallaxe, tracé animé, bandeau défilant, section épinglée) relèvent du niveau expressif et d'une landing page. Ils ne se réutilisent pas dans l'application.
  - Dans les deux niveaux : une seule fois, ScrollTrigger avec `clamp()` pour qu'un bloc en bas de page apparaisse toujours, et aucun mouvement avec `prefers-reduced-motion`. Les cartes et les boutons ne bougent toujours pas au survol.
- **Quantité de mouvement par page** : la page d'accueil peut comporter davantage d'animations d'apparition (GSAP) que le reste du site. Les autres pages (connexion, inscription, application) gardent un mouvement léger, sur moins d'éléments. Les transitions communes restent identiques partout.
  - **Exception validée : le passage connexion ↔ inscription.** Sur ordinateur, les encoches se referment, le cadre s'étend sur tout l'écran, puis se rétracte du côté opposé. Sur mobile et tablette, seule l'encoche se referme puis se rouvre, le visuel reste en bas et la marque immobile. Avec l'entrée dans un voyage, c'est la seule animation marquée hors landing page. Le formulaire est recouvert puis découvert par le cadre sur ordinateur, et arrive en fondu sur mobile et tablette. Avec `prefers-reduced-motion`, le changement est instantané. Implémentation : `apps/web/src/scripts/auth-transition.ts`.
  - **Exception validée : l'entrée dans un voyage.** La bannière s'affiche déjà découpée autour de la photo du voyage. Cette encoche s'élargit ensuite et celle de la date s'ouvre, en 0,8 s, et seulement ensuite la date et le titre apparaissent. Jouée à l'arrivée dans le voyage et quand on actualise la page, jamais en passant d'une section à l'autre, après un enregistrement ou avec `prefers-reduced-motion`. Implémentation : `notches.css` et `apps/web/src/layouts/TripLayout.astro`.
- **Pastille de nombre** (classe `count-badge`, dans `cards.css`) : nombre de messages non lus, en Neige sur Nuit alpine pour rester lisible sur un repère actif Lichen. Masquée à zéro. Elle porte un libellé pour les lecteurs d'écran.
- **Discussions** (`messages.css`) : ses propres messages à droite en Nuit alpine, ceux des autres à gauche en Neige. Les messages d'une même personne écrits à moins de 5 minutes d'écart forment un groupe : nom, photo et heure une seule fois, bulles rapprochées, angles resserrés entre elles.
  - **Menu d'un message** (`message-menu`) : le bouton « ⋮ » de ses propres messages ouvre un petit menu, « Modifier » et « Supprimer », avec icône et texte. « Supprimer » est en Vermillon et demande une confirmation.
  - **Modification** : le texte revient dans la zone d'écriture habituelle. Un bandeau Lichen « Modification du message » au-dessus du champ, une coche à la place de l'envoi et un contour Lichen autour de la bulle montrent qu'on modifie. La croix ou Échap annule et rend le brouillon en cours.
- **Boutons** : aucun déplacement. Au survol, la couleur change et l'ombre passe au niveau relevé. La classe `btn-primary` porte ce comportement et le style du bouton plein principal, dans `interactions.css`. Les autres variantes de bouton auront leur propre classe.
  - Règle de couleur : au survol, tout bouton plein ou contour passe sur Accent (Lichen) avec texte Nuit alpine. Ce contraste est de 10,9:1.
  - Exception 1 : le bouton Accent, posé sur fond Nuit alpine, passe sur Neige avec texte Nuit alpine (13,42:1). Il ne peut ni changer vers sa propre couleur, ni passer au bleu où il disparaîtrait.
  - Exception 2 : le bouton destructif ne change pas de couleur de rôle : Vermillon s'assombrit vers Nuit alpine (`--destructive-hover`, texte Fond 5,9:1). Jamais de soulignement sur un bouton.
  - Exception 3 : le bouton d'annulation (`Annuler`, formulaire) passe en gris foncé (`--neutral-hover`, Nuit alpine éclaircie vers Neige) avec texte Fond. Il n'a aucune ombre, ni au repos ni au survol (`shadow-none`).
- Dans le markup, utiliser les rôles sémantiques (`bg-primary`, `text-foreground`, etc.) et jamais une couleur brute.
- Le thème sombre (`.dark`) n'est pas repris par ce système. Il reste la base shadcn tant qu'il n'est pas validé.
