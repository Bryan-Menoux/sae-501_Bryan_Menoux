# Méthodes de sécurité

Appliquer ces règles aux pages, endpoints, sessions, données, WebSockets et configurations de déploiement. La sécurité se vérifie à chaque frontière de confiance ; une interface ou un type TypeScript ne remplace jamais une vérification serveur.

## Authentification et autorisation

- Pour une authentification par mot de passe, stocker uniquement un hachage résistant aux attaques par force brute, avec sel et paramètres adaptés ; ne jamais stocker de mot de passe en clair. Utiliser une implémentation reconnue et maintenue.
- Distinguer authentification (qui est connecté ?) et autorisation (a-t-il le droit d'effectuer cette opération sur cette ressource ?).
- Protéger chaque route API et chaque opération WebSocket côté serveur. Un contrôle Astro middleware améliore l'accès aux pages et le rendu, mais ne constitue pas un contrôle d'accès pour l'API.
- Vérifier les droits à chaque requête, y compris lecture, modification, suppression et actions temps réel. Appliquer le refus par défaut et ne jamais se fier à un `userId`, rôle ou statut fourni par le client.
- Lier les requêtes de ressources aux droits de l'utilisateur authentifié au moment de la requête. Ne pas charger une ressource par son identifiant puis supposer que le fait de connaître cet identifiant donne le droit d'y accéder.
- Pour WebSocket, authentifier avant l'upgrade quand c'est possible puis valider les droits et la forme de chaque message dans le gestionnaire de message. Après l'upgrade, les hooks de cycle HTTP ne valident plus les messages.

## Entrées, sorties et navigateur

- Valider côté serveur toutes les données venant du navigateur, de l'URL, des en-têtes, des fichiers, des cookies et des messages WebSocket. Vérifier type, format, taille et valeurs permises.
- Encoder les données selon leur contexte d'affichage. Ne pas injecter de HTML fourni par l'utilisateur sans assainissement adapté ; préférer le rendu échappé d'Astro.
- Ne jamais utiliser un endpoint `GET` pour modifier l’état. Pour les actions utilisant des cookies de session, vérifier les protections d’origine et CSRF ; `SameSite` seul ne suffit pas.
- Configurer CORS seulement si les origines sont réellement différentes. Autoriser les origines exactes nécessaires ; ne jamais combiner des credentials avec une origine wildcard. Restreindre méthodes et headers au besoin.
- Ne pas révéler par les réponses si des ressources privées existent quand cette distinction facilite leur énumération. Choisir 401, 403 ou 404 selon le contrat et le risque de fuite d'information.

## Sessions, secrets et configuration

- Configurer les cookies de session avec `HttpOnly`, `Secure` en production et un `SameSite` adapté. Ne pas désactiver la validation d’origine pour contourner un problème CORS.
- Garder les clés, secrets et identifiants en variables serveur. Dans Astro, seules les variables explicitement publiques peuvent être exposées au client ; ne jamais donner le préfixe public à un secret.
- Ne pas inclure de secrets dans le code, la documentation, les réponses API, les logs, les captures d'écran ou les commits. Ne jamais afficher le contenu d'un fichier `.env`.
- Si l'application est derrière un proxy, ne faire confiance aux en-têtes `X-Forwarded-*` que lorsque le proxy est connu et que le serveur les remplace ou les filtre. Ne pas laisser un client usurper son IP via ces en-têtes.
- Définir une expiration et une révocation effectives des sessions ; examiner les conséquences de tout cache ou renouvellement.

## Réseau et données

- Limiter taille des payloads et formats acceptés. Appliquer une limitation de débit aux opérations exposées à l'abus, en particulier l'authentification, selon les capacités déjà présentes.
- Utiliser Prisma ou des requêtes paramétrées. Ne jamais concaténer directement une valeur utilisateur dans une requête SQL.
- Ne journaliser ni mots de passe, cookies, tokens, clés, contenu privé de voyage ou corps complets de requêtes par défaut. Journaliser un contexte borné, utile au diagnostic, sans donnée sensible.
- Sur les erreurs, garder l'information technique côté serveur et ne renvoyer qu'un message sûr. Ne pas exposer stack traces, requêtes, chemins de fichiers, variables d'environnement ou détails de fournisseurs.
- Pour toute nouvelle intégration externe, vérifier les entrées, limiter les données transmises et ne conserver que ce qui est nécessaire à la fonctionnalité demandée.

## Références officielles

- [OWASP REST Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html)
- [OWASP Authorization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)
- [OWASP CSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)
- [OWASP Logging Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html)
- [Fastify WebSocket](https://github.com/fastify/fastify-websocket)
