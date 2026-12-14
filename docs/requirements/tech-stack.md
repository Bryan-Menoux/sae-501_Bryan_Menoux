# Stack et technologies

> Extraits du PDF *Planificateur de voyage personnel - 2026*.

## Technologies citées dans le PDF

> Afficher le plan d’itinéraires sur une carte (interactive avec des Pins) (voir leaflet.js une librairie en javascript)

Le PDF cite **JavaScript** dans la mention de Leaflet.js et propose **Leaflet.js** pour la carte interactive.

## Stack choisie pour le projet

- Astro ([documentation officielle](https://docs.astro.build/en/))
- Tailwind CSS ([guide officiel d’intégration avec Astro](https://tailwindcss.com/docs/installation/framework-guides/astro))
- shadcn/ui ([guide officiel pour Astro](https://ui.shadcn.com/docs/installation/astro))
- GSAP ([documentation officielle](https://gsap.com/docs/v3/GSAP/))
- TypeScript ([Handbook officiel](https://www.typescriptlang.org/docs/handbook/intro))
- Node.js ([documentation officielle](https://nodejs.org/docs/latest/api/))
- PostgreSQL ([documentation officielle, version courante](https://www.postgresql.org/docs/current/))
- Prisma ([documentation officielle de démarrage](https://www.prisma.io/docs/getting-started))
- Fastify ([guide officiel de démarrage](https://fastify.dev/docs/latest/Guides/Getting-Started/))
- Leaflet ([guide de démarrage officiel](https://leafletjs.com/examples/quick-start/))
- Authentification classique par e-mail et mot de passe.
- WebSocket pour la communication temps réel ([API WebSocket côté navigateur, MDN](https://developer.mozilla.org/en-US/docs/Web/API/WebSocket) ; [prise en charge sur Vercel Functions](https://vercel.com/kb/guide/do-vercel-serverless-functions-support-websocket-connections))
- Vercel, hébergement envisagé pour une première version ([guide Astro officiel de déploiement sur Vercel](https://docs.astro.build/en/guides/deploy/vercel/) ; [guide Fastify de Vercel](https://vercel.com/docs/frameworks/backend/fastify))

## Éléments techniques demandés sans technologie précisée

> L’évaluation pour cette compétence prendra en compte le développement d’une base de données et d’un serveur web avec les API nécessaires pour le bon fonctionnement du site

> Configurez une base de données pour stocker les informations sur les utilisateurs, leurs voyages, et les différents informations précise pour chaque voyage planifié.

Le PDF ne précise pas de stack complète. Les technologies listées dans « Stack choisie pour le projet » sont les choix du projet, et non des exigences attribuées au PDF.

## Point de déploiement à garder en tête

Vercel documente les connexions WebSocket sur ses Functions. Les connexions établies restent attachées à une Function pendant leur durée maximale, sans garantie que les connexions futures soient dirigées vers la même Function. Vercel recommande Redis pour l’état partagé durable entre connexions. Ce point est à prendre en compte pour la présence des membres et le suivi de position en temps réel.
