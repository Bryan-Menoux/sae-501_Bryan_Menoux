# Méthodes de développement backend

Ce guide décrit les méthodes générales à suivre dans `apps/api`. Il ne fixe ni le MCD, ni les domaines métier, ni les fonctionnalités à implémenter.

## Routes et responsabilités Fastify

- Garder le point d'entrée de Fastify consacré à la création du serveur, à sa configuration et à l'enregistrement des plugins/routes. Ne pas y accumuler la logique de chaque endpoint.
- Enregistrer les plugins dans l'ordre requis et utiliser leur encapsulation Fastify pour limiter les décorateurs, hooks et routes à leur périmètre utile. Ne pas créer un plugin pour chaque petit helper.
- Regrouper les routes d'un domaine dans un seul fichier tant qu'il se lit de haut en bas sans effort. Découper en un fichier par route (et un index qui les enregistre) seulement lorsque le fichier devient difficile à lire : routes longues, validation et gestion d'erreurs denses, ou impossibilité de voir l'ensemble sans défiler. Garder alors la même logique et les mêmes contrats, sans changer le comportement.
- Garder une route courte : valider la requête, obtenir le contexte authentifié, effectuer ou déléguer l'opération et répondre. Séparer la logique métier lorsqu'elle devient substantielle, réutilisée ou plus claire à tester ; ne pas imposer une couche de service/repository à chaque endpoint.
- Utiliser les méthodes HTTP et les codes de statut selon leur sens. Les opérations de lecture ne doivent pas modifier l'état serveur.
- Ne jamais traiter les champs envoyés par le client comme des données fiables simplement parce que la route est typée.

## Validation et contrat de l'API

- Valider à l'exécution les paramètres de route, query strings, headers et corps reçus. Utiliser les schemas de route Fastify et son pipeline de validation/serialisation là où ils conviennent, au lieu de disperser des vérifications ad hoc.
- Définir les formes de réponses utiles, y compris les statuts d'erreur attendus, afin de garder un contrat lisible et de contrôler les champs sérialisés. Ne pas renvoyer directement des modèles Prisma entiers si la route ne doit en exposer qu'une partie.
- Maintenir une source de vérité unique pour les types de requête/réponse. Une interface TypeScript seule ne valide pas les données réseau : définir un schema runtime et, lorsque le type provider est configuré, inférer les types de route depuis ce schema. Fastify documente des type providers pour JSON Schema et TypeBox. Si aucun provider n'est encore choisi, décider d'une seule approche compatible avec la version Fastify installée au premier vrai contrat API, puis la réutiliser ; éviter de maintenir schema et interfaces séparées à la main.
- Côté frontend, les types statiques n'assurent pas que le JSON reçu respecte le contrat. Si les contrats sont partagés entre applications, introduire une source commune seulement lorsque la configuration et le nombre d'usages le justifient.
- Ne pas ajouter plusieurs type providers, validateurs ou formats de contrat concurrents. Un outil de génération OpenAPI ou une enveloppe d'erreur n'est utile que si un besoin concret le justifie.

## Types et Prisma

- Garder `strict` activé et traiter les erreurs de type à leur source. Représenter les absences, variantes et erreurs réellement possibles sans assertions de complaisance.
- Laisser Prisma inférer les résultats de requêtes. Pour une projection réutilisée, s'appuyer sur les utilitaires de types Prisma et sélectionner explicitement les champs nécessaires.
- Séparer les données d'entrée API, les résultats DB et les réponses publiques lorsque leurs responsabilités ou leurs champs diffèrent. Ne pas utiliser un type Prisma comme contrat HTTP par commodité.
- Les entrées réseau, le contenu de messages et les données de base de données venant d'anciennes versions doivent être considérés à partir de leur validation effective, pas d'une annotation TypeScript.
- Utiliser les requêtes Prisma paramétrées. Si SQL brut est réellement nécessaire, éviter les variantes non paramétrées avec des données externes.

## Erreurs simples et sûres

- Gérer les cas attendus au plus près de la fonction ou route concernée : entrée invalide, ressource absente, accès interdit ou conflit. Renvoyer un statut HTTP et un message public compréhensible, sans mécanisme centralisé de traduction d'erreurs complexe.
- Utiliser la validation Fastify pour les erreurs de forme et les retours explicites pour les cas métier connus. Ne pas transformer toutes les erreurs en `200` ou en un message vague.
- Pour une erreur inattendue, conserver les détails côté serveur dans le logger Fastify et renvoyer au client un message générique avec un statut `500`. Ne pas exposer `error.message`, la requête SQL, les chemins locaux ou une stack trace.
- Un `try/catch` local est approprié lorsqu'il permet de convertir une erreur, journaliser le contexte utile ou nettoyer une ressource. Ne pas entourer chaque ligne de code d'un `try/catch`, avaler l'erreur ou la journaliser deux fois.
- Fastify intercepte déjà les erreurs levées dans les handlers async. Comme son gestionnaire par défaut peut renvoyer le message de l'erreur, traiter localement les erreurs susceptibles de contenir des détails internes : journaliser l'erreur côté serveur et répondre avec un message générique sûr. Ne pas ajouter de gestionnaire global ou de framework d'erreurs par défaut ; ne l'envisager que si une règle commune identifiée simplifie réellement le code.

## Références officielles

- [Fastify et TypeScript](https://fastify.dev/docs/latest/Reference/TypeScript/)
- [Validation et sérialisation Fastify](https://fastify.dev/docs/latest/Reference/Validation-and-Serialization/)
- [Erreurs Fastify](https://fastify.dev/docs/latest/Reference/Errors/)
- [Plugins et encapsulation Fastify](https://fastify.dev/docs/latest/Reference/Plugins/)
- [Types Prisma](https://www.prisma.io/docs/orm/fundamentals/types)
- [Tests Fastify](https://fastify.dev/docs/latest/Guides/Testing/)
