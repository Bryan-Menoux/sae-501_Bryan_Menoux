# Méthodes générales de développement

Ce guide décrit des habitudes de travail réutilisables. Il ne prescrit pas l'implémentation d'une fonctionnalité particulière.

## Simplicité et qualité

- Lire les fichiers concernés et leurs usages avant de modifier le code. Respecter les conventions déjà présentes lorsqu'elles restent cohérentes.
- Choisir la solution la plus simple qui satisfait les exigences et protège les frontières du système. Ne pas introduire une abstraction, une couche, une dépendance ou une configuration « au cas où ».
- Optimiser en réponse à un besoin mesuré ou à un risque concret. Éviter les optimisations spéculatives qui rendent le code plus difficile à comprendre.
- Lorsque l'utilisateur demande une optimisation, une simplification ou une revue de ce type, chercher uniquement les changements qui apportent un gain réel. S'il n'y a rien à optimiser ou simplifier, ne rien modifier et le dire explicitement. Ne jamais forcer un gain pour répondre à la demande, et ne pas rendre le code plus complexe au nom de la simplification.
- Garder les fonctions lisibles et centrées sur une responsabilité. Extraire une fonction lorsque cela nomme une opération utile, réduit une répétition réelle ou rend le flux plus clair ; éviter les wrappers qui ne font que relayer un appel.
- Écrire un code propre, lisible et compréhensible rapidement : un fichier se lit de haut en bas sans effort, chaque fonction fait une seule chose et tient sur un écran, sans imbrication profonde. Découper en petites fonctions nommées par leur intention plutôt que d'écrire une longue fonction commentée mentalement.
- Utiliser une classe TypeScript quand des données et les comportements qui les manipulent forment une unité à état (par exemple un contrôleur qui garde des timelines et expose `replay()`). Rester sur des fonctions simples pour une transformation sans état. Pas de classe pour ranger des fonctions sans état, ni d'héritage sans besoin réel.
- Isoler le code navigateur d'une page dans un module sous `apps/web/src/scripts/` ; la balise `<script>` d'une page Astro se limite à importer et appeler des fonctions d'initialisation. Mettre une constante nommée à la place d'une valeur répétée ou d'un nombre sans signification évidente.
- Nommer en camelCase toutes les variables, constantes et fonctions, y compris les constantes de module (`mePath`, `sessionCookieName`). Garder les majuscules seulement pour un nom imposé de l'extérieur, comme une variable d'environnement (`SESSION_SECRET`) ou une clé `PUBLIC_*` d'Astro.
- Nommer une fonction selon ce qu'elle fait réellement, avec un nom que comprend un lecteur qui ne connaît pas la bibliothèque (`promiseToCallback` plutôt que `settle`). Éviter les termes techniques qui décrivent seulement un état.
- Préférer des noms explicites, des retours anticipés pour les cas simples et des branches faciles à suivre. Ne pas réduire le nombre de lignes au détriment de la compréhension.
- Ne mettre aucun commentaire dans le code (CSS, Astro, TypeScript, Prisma, configuration), y compris les commentaires de section ou de ligne. Exprimer l'intention par des noms explicites. Ne garder qu'une exception rare, de l'ordre de deux ou trois dans tout le projet, quand une contrainte invisible dans le code serait sinon source d'erreur. Conserver les directives fonctionnelles (`@ts-expect-error`, `eslint-disable`, `/// <reference>`, `@source` de Tailwind). Les raisons et décisions se documentent dans `docs/`, pas dans le code.

## TypeScript

- Conserver le mode strict déjà activé dans les configurations TypeScript. Ne pas relâcher une option stricte pour faire disparaître une erreur ; corriger le type ou vérifier la valeur à la frontière appropriée.
- Éviter `any`, les assertions `as` non justifiées et l'opérateur non-null `!`. Pour une donnée inconnue, utiliser `unknown`, vérifier sa forme à l'exécution puis laisser TypeScript la réduire.
- Modéliser les états réellement possibles avec unions et champs optionnels précis. Ne pas rendre facultatif un champ seulement pour contourner une incohérence entre données et types.
- Conserver les types inférés par les bibliothèques et Prisma lorsqu'ils expriment correctement le résultat. Éviter de recopier manuellement des types de modèle générés.
- TypeScript ne valide pas les données reçues à l'exécution. Toute entrée réseau, cookie, message WebSocket ou variable d'environnement doit être vérifiée par un mécanisme runtime adapté.

## Dépendances et configuration

- Avant d'ajouter une dépendance, vérifier si la stack existante répond déjà au besoin, puis examiner la compatibilité avec les versions installées, l'entretien et le coût de complexité.
- N'ajouter une dépendance que pour un besoin concret. Éviter plusieurs bibliothèques qui couvrent la même responsabilité.
- Garder les versions et scripts de chaque application dans son propre `package.json` selon la configuration existante. Ne pas introduire un nouveau gestionnaire de paquets ou une configuration monorepo dans une tâche locale.
- Vérifier les scripts réellement disponibles avant d'annoncer ou lancer une commande. Ne pas ajouter de commande fictive à la documentation.
- Lire `docs/agent-guidelines/security.md` avant de manipuler des secrets ou des données sensibles ; lire les guides frontend/backend spécialisés selon le code concerné.

## Changements ciblés

- Garder une modification concentrée sur le besoin demandé. Ne pas faire de nettoyage ou de réécriture opportuniste dans des fichiers sans lien direct.
- Supprimer le code devenu inutile dans le même changement que la fonctionnalité qui ne s'en sert plus : fichiers, exports, constantes, styles.
- Ne pas créer de fichier utilitaire pour quelques lignes utilisées à un seul endroit. Garder le code près de son usage.
- Lorsque l'utilisateur demande seulement une analyse, ne rien modifier : présenter les constats et les options. Lorsqu'il demande un lot de modifications, s'arrêter après ce lot et attendre sa relecture avant de commiter ou de poursuivre.
- Avant d'affirmer qu'une bibliothèque impose un comportement, vérifier dans le code installé (`node_modules`) ou dans sa documentation officielle, et indiquer la source dans la réponse.
- Lorsqu'une contrainte ou une décision de conception reste incertaine, distinguer ce qui est établi de l'hypothèse. Ne pas transformer une hypothèse ponctuelle en règle d'architecture générale.
- À la fin d'une tâche, résumer les changements, les vérifications réellement effectuées et les points restant à décider. Ne jamais prétendre qu'une vérification a réussi si elle n'a pas été exécutée.

## Références officielles

- [Option `strict` de TypeScript](https://www.typescriptlang.org/tsconfig/strict)
- [Narrowing et contrôle de flux TypeScript](https://www.typescriptlang.org/docs/handbook/2/narrowing.html)
