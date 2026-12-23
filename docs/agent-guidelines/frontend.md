# Méthodes de développement frontend

Ce guide décrit les méthodes générales à suivre dans `apps/web`. Les règles visuelles sont dans `docs/agent-guidelines/design-system.md` et l'organisation des composants dans `docs/agent-guidelines/project-organization.md`.

## Astro et rendu

- Garder Astro comme rendu par défaut. Utiliser du HTML et des composants `.astro` tant qu'une île interactive ou un framework client n'est pas nécessaire.
- Garder le code exécuté uniquement par le serveur dans le frontmatter Astro, le middleware ou les endpoints serveur. Envoyer au navigateur uniquement les données nécessaires à l'interface.
- N'ajouter une directive d'hydratation (`client:*`) qu'à un composant qui a réellement besoin d'état ou de comportement dans le navigateur. Choisir le mode de chargement le moins coûteux qui répond au besoin ; ne pas hydrater une page entière pour une petite interaction.
- Examiner les conséquences du mode statique ou rendu à la demande avant d'utiliser cookies, sessions, données personnalisées ou secrets. Les pages qui doivent lire une session à chaque requête doivent être servies à la demande avec un adaptateur compatible et ne pas être pré-rendues.
- Vérifier l'adaptateur et la cible de déploiement réellement configurés avant d'ajouter des capacités SSR. Le choix de Vercel reste à confirmer ; ne pas en déduire une configuration sans demande.
- Les valeurs calculées à partir d'une requête doivent rester propres à cette requête. Ne pas conserver un utilisateur, une session ou des données personnelles dans une variable de module partagée.

## Authentification par middleware Astro

- Utiliser le middleware Astro pour résoudre la session côté serveur sur les routes qui en ont besoin, placer les informations typées dans `context.locals` et les lire ensuite via `Astro.locals`. Initialiser ces valeurs de façon cohérente, y compris pour un visiteur anonyme.
- Résoudre la session auprès de l’API serveur en transmettant seulement les cookies nécessaires. Limiter la réponse aux informations utiles au rendu et préserver les renouvellements de session lorsqu’ils sont requis. Ne jamais accepter un identifiant utilisateur fourni par le navigateur comme preuve d’authentification.
- Garder le middleware mince : déterminer la session, protéger les routes privées concernées et laisser les routes publiques accessibles. Éviter les appels de données métier ou les décisions d'autorisation fines dans le middleware frontend.
- Une redirection après connexion doit être limitée à une destination interne sûre. Ne jamais accepter sans validation une URL de redirection complète fournie par le client.
- Le middleware Astro protège le rendu des pages ; il ne sécurise pas les routes Fastify. Chaque API et chaque opération temps réel doit vérifier elle-même l'authentification et l'autorisation.
- Ne pas faire dépendre le code de propriétés ajoutées à `Astro.locals` sans les déclarer dans les types globaux Astro prévus à cet effet.

## Données et appels réseau

- Utiliser des fonctions `fetch` explicites et typées pour communiquer avec l'API. Traiter séparément les statuts HTTP d'échec, les erreurs réseau et le décodage du corps.
- Une réponse décodée avec `response.json()` n'est pas validée par TypeScript. Faire confiance au contrat de l'API seulement quand il est maintenu comme source de vérité partagée ou vérifier les réponses externes/dynamiques à l'exécution.
- Ne jamais envoyer de secrets, de clés privées ou de détails internes dans le HTML rendu, les propriétés hydratées, les variables `PUBLIC_` ou les bundles client.
- Pour le chargement serveur, transmettre uniquement les en-têtes utiles et nécessaires. Ne pas relayer aveuglément tous les en-têtes de la requête vers un autre service.
- Prévoir des états de chargement, d'absence et d'erreur adaptés à l'interface ; ne pas cacher un échec réseau derrière une donnée vide qui semble valide.

## Accessibilité et bibliothèques navigateur

- Conserver les éléments HTML sémantiques, le clavier, les libellés accessibles, le focus visible et le comportement de réduction du mouvement ; suivre le guide de design system.
- Initialiser GSAP, Leaflet ou toute API DOM après le rendu navigateur, isoler leur cycle de vie dans le composant qui les utilise et nettoyer les écouteurs, animations et instances à sa destruction.
- Ne pas accéder à `window`, `document`, `localStorage` ou `navigator` au niveau module si le code peut être évalué pendant le rendu serveur.
- Éviter les bibliothèques client pour une interaction couverte par quelques lignes de JavaScript natif ou par Astro, sauf si elles réduisent réellement la complexité.

## Vérification visuelle

- Après toute modification d'une page, d'un composant ou d'un style dans `apps/web`, capturer la page réelle (desktop et mobile) et l'ouvrir pour l'analyser avant de répondre. Un build ou un lint ne prouve pas le rendu.
- Pour une page connectée, utiliser un compte de test, supprimé ensuite, et ne jamais arrêter le serveur Astro de développement pour faire la capture.
- Vérifier au minimum : titres à l'intérieur de leurs conteneurs, texte sans troncature, espacements réguliers, cibles cliquables assez grandes et libellés de formulaire visibles.
- Signaler dans la réponse ce qui a été capturé et ce qui ne l'a pas été.

## Images et médias

- Convertir en WebP toute image fournie par l'utilisateur dans la conversation (JPEG, PNG ou autre) avant de l'utiliser, dans `apps/web/src/assets/img/` pour une image importée par Vite, ou `apps/web/public/` pour une URL directe. Ne jamais référencer le fichier original.
- Qualité WebP : 80 à 82 pour les photos. Ne pas descendre sous 75, sous peine de voir les artefacts sur les zones de brume et de feuillage.
- Dimensions : garder la taille source jusqu'à 2000 px de large. Au-delà, redimensionner à 2000 px de large pour une image de fond, en conservant le ratio.
- Poids cible : moins de 400 Ko pour une image de fond plein écran. Si le fichier dépasse, réduire la qualité par paliers de 5 jusqu'à 75 minimum, puis redimensionner. Vérifier le poids final et le signaler dans la réponse.
- Outil : utiliser `sharp`, déjà installé dans `apps/api`, en script ponctuel sans le committer. Ne pas ajouter de dépendance pour la conversion.
- Nommer le fichier par son rôle (`road-drive-desktop.webp`), jamais par son nom d'origine.
- Convertir en WebM toute vidéo fournie par l'utilisateur (MP4, MOV, GIF animé ou autre), avec les mêmes règles de chemin, de nommage et de poids cible de 400 Ko pour une vidéo de fond plein écran.
- Encodage WebM : VP9 avec `ffmpeg -c:v libvpx-vp9 -crf 35 -b:v 0 -an`, en retirant le son si la vidéo est un fond. Si le poids dépasse, augmenter le CRF par paliers de 3 jusqu'à 41 maximum, puis redimensionner à 2000 px de large. Ne jamais descendre sous CRF 41 sans validation. Vérifier le poids final et le signaler dans la réponse.
- Outil vidéo : `ffmpeg` installé sur le poste, en script ponctuel. Ne pas l'ajouter comme dépendance du projet.

## Références officielles

- [Astro middleware](https://docs.astro.build/en/guides/middleware/)
- [Rendu Astro à la demande](https://docs.astro.build/en/guides/on-demand-rendering/)
- [Variables d'environnement Astro](https://docs.astro.build/en/guides/environment-variables/)
