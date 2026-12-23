# Règles d'interface et de design system

Ce guide s'applique à toute création ou modification visuelle dans `apps/web`. Il définit la méthode : choisir les composants, organiser les styles, respecter le responsive et vérifier le rendu. La direction artistique est validée et décrite dans [`docs/design-system/direction-artistique.md`](../design-system/direction-artistique.md), les rôles et valeurs dans [`docs/design-system/README.md`](../design-system/README.md) : lire les deux avant de dessiner.

## Méthode pour un écran

1. Lire la direction artistique, puis regarder le code de la connexion et de l'inscription.
2. Si l'utilisateur donne des références, les analyser forme par forme (composition, découpes, proportions, typographie) et les suivre fidèlement. Ne pas rendre une version générique.
3. Lister les informations réelles que l'écran doit porter, à partir de `docs/requirements/`. La composition part de ce contenu.
4. Réutiliser les tokens et classes existants avant d'en créer.
5. Regarder le rendu en captures, au minimum à 375 × 667, 390 × 844, 768 × 1024 et 1440 × 900, et corriger avant d'annoncer le résultat. Un code qui compile ne prouve rien sur le rendu.
6. Quand la demande vise un seul format, comparer les autres avant et après : ils ne doivent pas bouger.
7. Vérifier qu'une règle de style atteint bien sa cible : un `<style>` Astro est limité à son composant et ne touche pas les éléments d'un composant enfant.
8. Dire ce qui n'a pas été vérifié (navigateur, appareil réel).

## Source de vérité

- Respecter les décisions visuelles explicitement validées par l'utilisateur. Ne pas inventer une palette, une police ou une direction artistique au nom du projet.
- Documenter les décisions du design system dans `docs/design-system/` et garder les valeurs CSS réelles dans `apps/web/src/styles/design-system/`. Ne pas recopier les valeurs dans plusieurs endroits : la documentation explique leur rôle et renvoie vers leur définition dans le code.
- Le preset shadcn et le jeu de couleurs de base dans `components.json` sont une base technique : la DA du projet prime. Ne pas changer le preset ou remplacer les composants sans raison liée à la demande.
- Avant toute modification visuelle, lire ce guide, consulter les exigences UI pertinentes dans `docs/requirements/` et examiner les composants, tokens et styles déjà présents.

## Partir de shadcn/ui

- Pour chaque besoin d'interface, consulter le [catalogue officiel shadcn/ui](https://ui.shadcn.com/docs/components) et vérifier si un composant adapté existe déjà dans `apps/web/src/components/ui/`.
- Utiliser un composant shadcn adapté comme base pour les contrôles et motifs UI couverts par la bibliothèque : boutons, champs, sélecteurs, menus, dialogues, onglets, cartes, états vides, alertes, tableaux, etc.
- Composer les composants shadcn entre eux avant de réécrire leur comportement. Ne pas recréer à la main un contrôle interactif que la bibliothèque couvre déjà.
- Adapter l'apparence à la DA via les tokens, variantes et styles du projet. Préserver la sémantique HTML, le clavier, le focus visible, les états disabled/loading/error et les comportements accessibles fournis par le composant.
- Ajouter uniquement le composant nécessaire quand il manque. Ne pas générer toute la bibliothèque à l'avance. Lire la documentation officielle correspondant au composant et à la version/API réellement installée ; inspecter les fichiers ajoutés avant de les intégrer.
- Les composants partagés respectent aussi `docs/agent-guidelines/project-organization.md` : un élément d'interface utilisé une seule fois reste dans sa page, sauf la création d'une primitive shadcn effectivement appelée par plusieurs vues ou une île interactive complexe qui doit être isolée.
- **Contrainte Astro actuelle :** shadcn/ui pour Astro s'appuie sur React. Le projet ne configure actuellement pas l'intégration `@astrojs/react` dans `apps/web/astro.config.mjs`. Ne pas importer un composant `.tsx` dans une page Astro ni créer une nouvelle île React avant de vérifier ou de mettre en place cette intégration dans une tâche qui le demande. Astro `.astro` reste le rendu par défaut.

## Où mettre les styles

- Les valeurs et styles qui forment le langage visuel partagé vont dans le design system CSS, organisé par familles de composants et de fondations. La structure cible est :

  ```text
  apps/web/src/styles/
    global.css                 # entrée CSS existante, import Tailwind et design system
    design-system/
      index.css                # imports ordonnés des fichiers du système
      tokens.css               # source unique des tokens et de leur mapping Tailwind/shadcn
      typography.css           # règles de typographie partagées
      layout.css               # conteneurs et règles de mise en page communes
      buttons.css              # styles/variantes réellement partagés
      cards.css
      forms.css
      navigation.css
      feedback.css             # alertes, toasts, états et retours visuels
  ```

- Cette arborescence est une cible, pas une demande de créer des fichiers vides. Créer une feuille par famille seulement quand elle contient des règles partagées réelles.
- La feuille `global.css` demeure le point d'entrée ; ne pas créer un deuxième thème ou fichier global concurrent. Examiner sa configuration Tailwind v4 et son ordre d'import avant de la modifier.
- Mettre dans le CSS du design system une règle qui sert au moins deux usages ou définit un token/fondement commun. Pour un ajustement propre à un seul élément, utiliser les utilitaires Tailwind dans le markup. Si le même besoin réapparaît, extraire alors la règle partagée.
- Les styles partagés ne sont pas un moyen de contourner le découpage des composants. Les composants shadcn gardent leur API et leurs variantes ; les styles globaux ne doivent pas dépendre de sélecteurs fragiles ou de la structure interne accidentelle d'une page.
- N'utiliser ni style inline, ni valeurs arbitraires répétées, ni couleurs, espacements, rayons, tailles ou ombres saisis en dur lorsqu'un token du système couvre le besoin. Une valeur Tailwind ponctuelle est permise si elle est réellement propre à un seul élément et n'introduit pas une nouvelle règle de marque.

## Ce que couvrent les tokens

Les valeurs sont dans `apps/web/src/styles/design-system/`. Ne pas les modifier sans demande de l'utilisateur. La source centralisée couvre au minimum :

- **Couleurs sémantiques :** arrière-plan/texte, surfaces de cartes et popovers, primaire, secondaire, accent, muted, destructive, bordure, champ, focus/ring et, si nécessaire, succès/avertissement/information. Chaque surface interactive doit avoir une couleur de texte/icône associée avec un contraste vérifié.
- **Typographie :** familles de polices (texte et, si la DA le nécessite, titres), graisse, hauteur de ligne, approche du tracking et échelle sémantique complète des textes et titres.
- **Échelle responsive de texte :** définir le rendu prévu sur mobile, tablette et ordinateur dans le thème ou dans des classes sémantiques centralisées. Ne pas réinventer des tailles par page ; une exception locale doit répondre à un besoin de composition précis.
- **Espacements :** une échelle finie et des rôles récurrents (gouttière de page, espace entre sections, pile de contenu, intérieur de carte, espace entre contrôles). Tous les espacements doivent retomber sur cette échelle ; aucune section ne choisit ses marges sans cohérence avec les autres.
- **Formes et surfaces :** rayons, bordures, élévations/ombres et dimensions récurrentes des contrôles.
- **États et mouvement :** focus, hover, pressed, disabled, erreur/succès, durées et courbes d'animation, avec respect de `prefers-reduced-motion`.

- Employer les noms sémantiques shadcn (`background`, `foreground`, `primary`, `primary-foreground`, `muted`, etc.) plutôt que de lier le markup à une couleur de palette brute. Associer les tokens CSS sémantiques aux namespaces Tailwind v4 dans le fichier de thème CSS, en respectant le mapping déjà attendu par shadcn.
- Définir les couleurs selon leur rôle et non selon leur valeur (`primary` plutôt que `violet-600`). Un token de rôle ne doit pas être redéfini localement à chaque composant.

## Mobile-first et breakpoints

- Concevoir et styliser d'abord pour mobile. Une classe Tailwind sans préfixe définit la base mobile et reste active sur toutes les tailles jusqu'à ce qu'une règle responsive la remplace.
- Utiliser `md:` pour les changements qui commencent à la largeur tablette, et `lg:` pour les adaptations qui commencent à la largeur ordinateur. Ces variantes sont des seuils minimums : `md:` reste actif au-dessus de `md`, puis `lg:` peut le remplacer.
- Ne pas utiliser `sm:` comme synonyme de mobile. Ne pas ajouter de breakpoint personnalisé sans besoin de design démontré.
- Contrôler chaque page au minimum sur mobile, tablette et ordinateur ; ne pas supposer qu'un layout desktop réduit automatiquement fonctionne sur mobile.

## Règles des composants visuels

Le contrat des composants doit au minimum définir les rôles et états afin que deux boutons ou deux cartes de même fonction aient la même apparence.

- **Boutons :** définir une échelle limitée de rôles (action principale, secondaire, neutre/ghost, destructive si nécessaire), de tailles et d'états. Réserver les liens pour la navigation et les boutons aux actions. Les boutons icône seule doivent avoir un nom accessible.
- **Cartes :** définir les surfaces, bordures/rayons, paddings et composition des cartes réutilisées. Une section unique avec une bordure ne devient pas automatiquement une `Card` partagée.
- **Formulaires :** standardiser alignement label/contrôle, aide, erreur, focus, disabled, espacements et hauteur des champs. Réutiliser les composants de formulaire shadcn adaptés.
- **Navigation, feedback et tableaux :** définir leurs variantes et états dans leurs feuilles de famille lorsqu'ils sont réellement utilisés. Ne pas ajouter de styles de famille en anticipation.
- Une variante de composant doit exprimer une différence de rôle ou d'état comprise par ses usages. Ne pas créer une variante pour un changement visuel qui ne sert qu'à un seul appelant : utiliser Tailwind à cet endroit.

## Références officielles

- [Catalogue des composants shadcn/ui](https://ui.shadcn.com/docs/components)
- [Thématisation shadcn/ui et tokens CSS](https://ui.shadcn.com/docs/theming)
- [Installation shadcn/ui pour Astro](https://ui.shadcn.com/docs/installation/astro)
- [Responsive design Tailwind CSS](https://tailwindcss.com/docs/responsive-design)
- [Variables de thème Tailwind CSS v4](https://tailwindcss.com/docs/theme)
