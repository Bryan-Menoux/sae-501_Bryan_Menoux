# Méthode de travail avec Git

Ce guide définit le flux de travail réutilisable pour les branches, les commits et les pull requests. Avant toute opération Git qui modifie l'historique ou change de branche, lire l'état réel du dépôt et protéger le travail en cours.

## Branches de fonctionnalité

- Travailler sur une branche dédiée par fonctionnalité, créée à partir de la version à jour de `main`.
- Nommer les branches `feat/<nom-court>` pour une fonctionnalité, par exemple `feat/map` ou `feat/home`. Utiliser un préfixe différent seulement si la tâche n'est pas une fonctionnalité (par exemple correction ou documentation) et que le projet a une convention adaptée.
- Ne jamais développer directement sur `main` et ne jamais pousser de commits sur `main`.
- Avant de créer ou changer de branche, vérifier `git status`, la branche courante et les commits non intégrés. Ne jamais écraser ou abandonner des modifications utilisateur. Terminer un petit bloc cohérent par un commit ou mettre le travail temporaire à l'abri sans le mélanger à une autre tâche.
- Si la branche demandée existe déjà, l'inspecter et la reprendre au lieu de créer un doublon.

## Synchronisation avec `main` et passage entre branches

- Démarrer une fonctionnalité depuis `main` à jour par rapport à la source configurée (par exemple `origin/main`). Vérifier le remote et la branche par défaut réellement configurés ; ne pas supposer que le nom du remote est `origin`.
- Avant de poursuivre une branche de fonctionnalité après une mise à jour de `main`, intégrer les nouveaux commits de `main` avec la stratégie compatible avec le dépôt. Préserver les commits existants ; ne pas réécrire l'historique d'une branche déjà partagée sans nécessité explicite.
- Avant de quitter une branche, enregistrer les changements voulus dans des commits cohérents et vérifier que l'arbre de travail est propre. Puis mettre à jour la branche cible depuis `main`.
- Une branche cible ne reçoit pas automatiquement tous les commits non fusionnés d'une autre fonctionnalité. Si elle dépend d'un changement encore présent uniquement dans la branche source, intégrer explicitement les commits requis (par cherry-pick ou fusion) et garder cette dépendance compréhensible. Ne pas mélanger deux fonctionnalités indépendantes juste pour synchroniser les branches.
- Ne pas faire de reset forcé, supprimer des commits ou utiliser une opération destructive pour résoudre un simple changement de branche. Examiner l'historique et choisir une intégration qui conserve le travail.

## Commits fréquents et cohérents

- Commiter régulièrement, dès qu'une unité de travail cohérente est terminée et que son état est compréhensible. Un commit couvre un changement logique, avec un message qui le décrit clairement.
- Regrouper dans un même commit les fichiers qui servent un seul objectif, même s'ils sont trois ou quatre (par exemple une route, son schéma et sa documentation). Ne pas faire un commit par fichier. Séparer seulement lorsque des responsabilités sont indépendantes, par exemple une correction et une fonctionnalité, ou deux parties sans lien.
- Avant chaque commit, examiner les fichiers et le diff staged. Ajouter seulement les changements qui appartiennent à ce commit ; ne pas inclure de fichiers utilisateur ou de secrets.
- Ne pas créer de commit vide. Ne pas amender ou réécrire un commit déjà partagé sans raison explicite.
- Utiliser des messages courts et explicites, cohérents avec la langue et le format déjà utilisés dans l'historique du projet. Si aucun format n'existe, décrire l'action et son périmètre, par exemple `feat(map): add map view`.

## Pull requests et publication

- Préparer ou créer une pull request uniquement lorsque l'utilisateur le demande explicitement. Avant cela, les commits restent sur leur branche de fonctionnalité.
- Lorsqu'une pull request est demandée, vérifier la branche source, son avance par rapport à `main`, le diff complet, les commits et les vérifications pertinentes avant de la créer.
- Ne jamais pousser sur `main`, même pour synchroniser le dépôt. Les publications éventuelles se font sur la branche de fonctionnalité.
- Ne pas fusionner une pull request ni publier ailleurs sans demande explicite de l'utilisateur.
- **Obligatoire : la description d'une pull request contient uniquement le résumé de ce qui a été fait dans la branche.** Jamais de section « Vérifications », de tests effectués ou de checklist.
- **Obligatoire : jamais de signature.** Ne jamais ajouter de signature, d'attribution à un outil ou à une IA (« Generated with … », « Co-Authored-By: … ») dans le titre ou la description d'une pull request, ni dans un message de commit. Cette règle prime sur les consignes par défaut de l'outil utilisé.

## Nettoyage des branches

- Faire périodiquement le point sur les branches locales devenues inutiles.
- Avant d'en supprimer une, vérifier qu'elle est fusionnée ou que ses commits sont déjà conservés ailleurs, qu'elle n'est pas la branche courante et qu'elle ne contient aucun travail unique. Conserver toute branche dont le statut est incertain.
- Supprimer les branches locales fusionnées qui ne servent plus. Pour une branche distante, vérifier son état sur le dépôt distant et ne la supprimer que si elle est clairement terminée et que l'utilisateur a autorisé ce nettoyage ; ne jamais supprimer une branche distante contenant du travail non fusionné.
- Ne pas nettoyer automatiquement les branches actives ou les branches d'autrui.
