# Méthodes de vérification et de test

Ce guide décrit comment choisir des vérifications utiles sans créer de pipeline disproportionné. Vérifier les scripts et outils réellement configurés avant d'agir.

## Choisir une vérification proportionnée

- Relier chaque vérification au risque du changement : types pour les contrats et modèles, build pour le rendu et les imports, tests ciblés pour les comportements, tests d'intégration pour les frontières HTTP, auth et base de données.
- Commencer par les contrôles ciblés, puis élargir si le changement touche plusieurs parties du système. Ne pas lancer une suite sans rapport avec la modification.
- Ne pas affirmer qu'un contrôle passe s'il n'a pas été lancé ; rapporter clairement la commande et son résultat ou expliquer pourquoi il n'était pas disponible.
- Avant d'ajouter un outil de test, vérifier si le runtime Node, Astro, Fastify ou l'installation existante couvre déjà le besoin. Ne pas ajouter plusieurs frameworks ou une infrastructure de mocks élaborée pour un test isolé.
- Tester les résultats et les comportements observables, pas les détails internes de l'implémentation qui peuvent changer sans modifier le contrat.

## API Fastify

- Pour les tests de routes Fastify, préférer `fastify.inject()` afin d'exercer les hooks, plugins, validation et réponse sans ouvrir un port réseau.
- Vérifier au minimum les statuts, le contrat JSON utile, les erreurs de validation et les refus d'accès pertinents pour le changement.
- Garder les tests de logique métier indépendants du serveur lorsqu'ils portent sur une règle pure ; utiliser les tests de route quand le comportement dépend de Fastify, de l'auth ou du schéma HTTP.
- Utiliser une base dédiée aux tests seulement si le scénario exige réellement PostgreSQL/Prisma. Ne jamais vider ou migrer la base de développement ou de production pour un test.

## Frontend Astro

- Utiliser `astro build` comme vérification de génération et de compatibilité des imports ; cela ne prouve pas à lui seul le comportement navigateur ou l'accès autorisé.
- Ne pas démarrer ni arrêter un serveur de développement de sa propre initiative. Une vérification ponctuelle (build, script court) est permise ; un serveur qui reste actif doit être demandé explicitement.
- Pour les pages rendues à la demande, vérifier aussi que l'adaptateur et la configuration serveur sont présents. Les contrôles effectués à la compilation ne simulent pas nécessairement les cookies, les sessions ou les requêtes en production.
- Vérifier manuellement ou avec l'outil de navigateur déjà configuré les interactions qui dépendent du DOM, de Leaflet, de GSAP, des cookies ou des breakpoints. Ne pas créer une suite E2E complète sans besoin récurrent.

## État actuel des scripts

- Relire les `package.json` avant de choisir une commande : les applications ont leurs scripts séparés.
- Le script `test` actuel de `apps/api/package.json` est un placeholder qui échoue avec « no test specified ». Ne pas le présenter comme une suite fonctionnelle et ne pas supposer qu'un test runner est déjà configuré.
- Aucune commande de test frontend n'est actuellement définie dans `apps/web/package.json`. Le build Astro existe ; choisir et documenter une infrastructure de tests seulement lorsqu'un besoin concret se présente.

## Références officielles

- [Tests Fastify et `inject`](https://fastify.dev/docs/latest/Guides/Testing/)
- [Rendu Astro à la demande](https://docs.astro.build/en/guides/on-demand-rendering/)
- [Commandes Astro](https://docs.astro.build/en/reference/cli-reference/)
