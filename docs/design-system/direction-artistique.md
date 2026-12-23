# Direction artistique « Etavia »

À lire avant de créer ou modifier un écran. Ce document dit **à quoi le site doit ressembler et pourquoi**. Les valeurs et les règles des composants (tokens, contrastes, découpes, boutons, liens, mouvement) restent dans le [design system](README.md).

**Référence visuelle** : les écrans de connexion et d'inscription (`apps/web/src/layouts/AuthLayout.astro`). L'en-tête, le profil et la page 404 n'ont pas encore été revus dans cette direction : ne pas les prendre pour modèle.

## L'idée

Une **affiche de voyage** devenue interface : une photo lumineuse, un cadre d'une couleur franche, des encoches arrondies qui portent le texte, et de très grands titres condensés. L'écran donne envie de partir, puis laisse agir sans effort.

| Etavia est | Etavia n'est pas |
|---|---|
| Franc : aplats de couleur, contrastes nets | Pastel, translucide, dégradé |
| Plein écran, bord à bord | Une carte centrée sur un fond vide |
| Éditorial : titres énormes, peu de mots | Un tableau de bord générique |
| Arrondi et chaleureux | Anguleux, froid, technique |
| Lumineux : paysage, route, ciel | Sombre, voilé, filtré |
| Calme : un seul élément bouge | Animé partout |

## Couleur

Les rôles sont définis dans [Rôles des couleurs](README.md#rôles-des-couleurs). À retenir :

- Le blanc cassé occupe la surface.
- Le **Lichen** (`accent`) est la couleur que l'on remarque : c'est la signature d'Etavia. Il revient sur chaque écran.
- La **Nuit alpine** (`primary`) structure : texte, boutons principaux, fonds de texte.
- Brume reste discrète, Vermillon ne sert qu'au destructif.

Chaque écran contient du Lichen visible, en aplat : cadre, mot surligné ou repère actif. Le bouton reste bleu, sauf sur fond bleu. S'il n'y en a pas, l'écran ne ressemble pas à Etavia. S'il est partout, il n'attire plus l'œil.

## Titres et textes

- Titre de page : Barlow Condensed Black, grand. Sur les écrans vitrine : capitales, **un seul** mot surligné (`title-highlight`).
- Sous le titre : une phrase courte qui dit à quoi sert l'écran.
- Corps, champs, boutons : Nunito.
- Les textes parlent du voyage et du produit réel : « Vols, trains, bus, ferry, taxi », « Un itinéraire partagé ». Aucun slogan creux, chiffre inventé ou faux témoignage.
- Tout le contenu est en français.

**Point à trancher** : la connexion tutoie dans les encoches (« tes compagnons ») et vouvoie ailleurs (« votre itinéraire »). Demander à l'utilisateur avant de rédiger de nouveaux écrans, ne pas choisir à sa place.

## Composition

- **Un écran, un geste.** Une action principale évidente. Sur la connexion, remplir le formulaire reste le plus simple possible.
- **Deux grandes masses** sur ordinateur (visuel et contenu), pas une mosaïque de blocs.
- **De l'air régulier** : des espaces égaux entre les grandes zones (marque, formulaire, visuel). Aucun vide résiduel sous ou autour du visuel.
- **Retour à l'accueil** : la marque « Etavia » est en haut à gauche, au même endroit d'un écran à l'autre sur mobile.
- **Mobile d'abord** : marque, puis contenu utile, puis visuel jusqu'au bas de l'écran. L'ordinateur est une composition à part, pas un mobile étiré.
- **Adapter sans casser** : corriger un format ne change pas les autres.

## La signature : cadre et découpes

Les règles précises sont dans [Découpes](README.md#découpes). L'esprit :

- La découpe **sert à loger du texte**. Une forme découpée sans contenu est de la décoration : la supprimer.
- Peu d'encoches, bien placées, alternées. Moins sur mobile.
- La forme est un vrai tracé arrondi (`apps/web/src/scripts/auth-clip.ts`), pas des blocs superposés qui imitent une encoche.
- Pour un deuxième écran à découpes, généraliser ce tracé plutôt que le copier.

## Photo et vidéo

- Paysage de voyage lumineux, lisible d'un coup d'œil, avec une zone calme là où passent les encoches.
- Cadrage pensé par format : un visuel ordinateur et un visuel mobile.
- Mouvement : caméra fixe, un seul sujet, lent, à une échelle crédible par rapport au décor, en boucle sans saut visible et sans longue attente vide.
- Une vidéo générée par IA se vérifie image par image : sujet dédoublé, caméra qui bouge, taille incohérente. Au moindre défaut, garder une image fixe.

## Mouvement

- Une seule animation marquante par parcours, qui **relie deux écrans** (connexion ↔ inscription : le cadre se referme et passe de l'autre côté).
- Le reste est discret : barres de lien qui se déploient, changement de couleur des boutons.
- Aucun mouvement avec `prefers-reduced-motion`.

## Décliner sur le reste du site

Seules la connexion et l'inscription sont validées. Le tableau ci-dessous est une **proposition** : présenter le résultat à l'utilisateur avant de la généraliser.

| Type d'écran | Signature à reprendre |
|---|---|
| Vitrine (accueil, 404, état vide important) | Cadre Lichen, photo, encoches, grand titre surligné, mouvement plus présent sur l'accueil |
| En-tête d'un objet (voyage, profil) | Photo cadrée avec une ou deux encoches portant une vraie information (destination, dates) |
| Travail (itinéraire, budget, formulaires, messages) | Pas de découpe. Titres condensés, `bg-card`, Nuit alpine pour les blocs de titre et les boutons, Lichen pour le repère actif |
| Carte Leaflet | La carte est le visuel : la laisser grande et lisible, ne pas la découper sous ses contrôles |

## Anti « IA slop »

Interdits, sauf demande explicite de l'utilisateur :

- dégradés décoratifs, halos, taches floues, glassmorphism, lueurs ;
- carte centrée générique avec ombre pour habiller un écran entier ;
- rangée de trois cartes identiques « icône dans un rond pastel, titre, deux lignes » ;
- emojis ou icônes décoratives à la place d'un contenu ;
- petit sur-titre en capitales espacées au-dessus de chaque titre ;
- badges, statistiques, témoignages ou logos inventés ;
- textes passe-partout (« Libérez votre potentiel », « Voyagez autrement ») ;
- nouvelle couleur, police, ombre ou rayon hors des tokens ;
- voile sombre sur une photo pour y poser du texte ;
- animation d'apparition sur chaque élément ;
- référence fournie par l'utilisateur « réinterprétée » au point de ne plus être reconnaissable.

## Test avant de rendre un écran

1. Sans la marque, reconnaît-on le même site que la connexion ?
2. Qu'est-ce que l'œil voit en premier ? Ce doit être l'action ou le titre.
3. Chaque forme, couleur et animation a-t-elle un rôle ?
4. Sur un petit téléphone, l'action principale est-elle atteignable sans effort ?
5. Y a-t-il un vide, un débordement ou un espacement inégal ?
