# Organisation du projet et découpage du code

Ce guide donne une méthode pour décider où placer le code au fil des fonctionnalités. Il ne prédéfinit ni le modèle métier, ni le MCD, ni les domaines fonctionnels, ni une arborescence complète. L'agent déduit l'organisation nécessaire à la tâche à partir des exigences disponibles et du code existant.

## Méthode de décision

Avant d'ajouter ou de déplacer du code :

1. **Délimiter la tâche.** Lire la demande et les exigences produit concernées. Distinguer les comportements explicitement demandés des hypothèses et des détails encore inconnus.
2. **Explorer l'existant.** Examiner l'arborescence réelle, les fichiers proches, les conventions déjà utilisées, les imports et les frontières techniques. Ne pas imposer une structure théorique qui contredit le projet existant.
3. **Repérer les responsabilités.** Identifier le comportement, les données et les écrans réellement concernés. Regrouper ce qui change ensemble et séparer ce qui a des responsabilités ou des cycles de vie distincts.
4. **Choisir la structure la plus simple qui convient.** Placer le code près de son usage tant qu'il reste local. Créer une frontière ou un dossier lorsque plusieurs fichiers liés, une logique métier propre, une responsabilité distincte ou une réutilisation réelle le justifie.
5. **Éviter les engagements prématurés.** Ne pas créer de dossiers vides, couches génériques, domaines, abstractions ou conventions pour des fonctionnalités hypothétiques. Ne pas déplacer largement le code sans nécessité pour la tâche.
6. **Rendre les décisions importantes visibles.** Si une décision d'organisation est durable ou affecte plusieurs parties du projet, expliquer brièvement le critère retenu et consigner la convention lorsqu'elle devient stable. Garder les hypothèses provisoires locales à la tâche, sans les transformer en règles générales.

L'agent choisit l'organisation du code en fonction de ces éléments ; il ne demande pas à l'utilisateur de choisir des noms de dossiers ou des couches techniques. Il demande une précision seulement lorsqu'une ambiguïté de besoin produit bloque une décision nécessaire ou risque de fixer un comportement métier erroné.

## Modèle métier et base de données

- Ne pas déduire le MCD, les entités Prisma, leurs relations ou leurs règles de cycle de vie à partir des seuls noms de pages, composants ou fonctionnalités envisagées.
- Établir le modèle nécessaire à partir des exigences explicites, des décisions déjà prises et des opérations réellement demandées. Vérifier les règles de propriété, cardinalité, suppression et partage lorsqu'elles influencent la conception.
- Ne pas ajouter de champs, tables, relations ou mécanismes de persistance « au cas où ». Une donnée qui n'a pas encore de besoin établi ne justifie pas une structure anticipée.
- Si une tâche nécessite une décision métier persistante qui ne peut pas être déduite des exigences, isoler le point non résolu et demander la précision correspondante avant de figer le schéma. Les choix ordinaires de placement et de découpage restent à la charge de l'agent.
- Garder le schéma Prisma et ses migrations dans l'emplacement déjà configuré du projet. Examiner les conventions et la version Prisma installée avant de les modifier.

## Responsabilités et frontières

- Un fichier porte une responsabilité identifiable. Un dossier regroupe des fichiers liés et n'est créé que lorsqu'il améliore réellement la recherche ou l'évolution du code.
- Organiser par responsabilité cohérente lorsque la taille du code le justifie ; ne pas forcer d'emblée une organisation par domaine, par couche ou par type de fichier à tout le projet.
- Garder les règles métier près de la fonctionnalité qui les possède. Extraire un élément transversal seulement lorsque plusieurs responsabilités l'utilisent réellement et partagent le même contrat.
- Ne pas ajouter de service, repository, adapter, hook ou utilitaire qui ne fait que transmettre un appel. Introduire une couche quand elle porte une règle, isole une variation réelle ou clarifie une frontière utile.
- Employer des noms anglais pour le code et les symboles, cohérents avec les concepts validés du projet. La documentation du projet et le contenu visible restent en français lorsque c'est approprié.

## Composants d'interface

- Créer un composant UI partagé lorsqu'un même élément, avec le même rôle et le même comportement, est réellement utilisé à au moins deux endroits distincts.
- Un élément utilisé une seule fois reste dans sa page ou près de sa fonctionnalité. Ne pas l'extraire uniquement pour raccourcir un fichier ou parce qu'il forme un bloc visuel distinct.
- Une différence visuelle seule ne justifie pas une variante partagée. Une variante exprime un rôle ou un état cohérent, utile à ses usages.
- Une interface interactive complexe peut être isolée même avec un seul appelant si cela clarifie son état, ses effets navigateur ou son cycle de vie. La garder privée à son contexte plutôt que d'en faire une abstraction globale.
- Ne pas anticiper des réutilisations hypothétiques. Si un deuxième usage réel apparaît, réexaminer alors l'extraction du motif commun.

## Repères liés à la stack

Ces repères sont des contraintes des outils utilisés, pas une arborescence métier imposée :

- **Astro :** les fichiers de route suivent le routage par fichiers dans `apps/web/src/pages/`. Garder une composition propre à une seule page dans cette page. Le code navigateur (GSAP, DOM) vit dans des modules sous `apps/web/src/scripts/`, appelés depuis la page. Partager un layout lorsqu'il sert réellement plusieurs pages.
- **Astro et React :** `.astro` est le choix par défaut. Utiliser un composant React `.tsx` seulement si l'intégration React est configurée et si l'interactivité côté client le justifie. Vérifier la configuration réelle avant de l'importer.
- **Ressources web :** respecter le rôle existant de `public/` pour les fichiers référencés par URL directe et de `src/assets/` pour les ressources importées et traitées par Vite. Les médias propres à une fonctionnalité peuvent rester près de celle-ci si la convention du projet le permet.
- **Fastify :** garder le démarrage et l'enregistrement des plugins/routes conformes au point d'entrée existant. Séparer handlers HTTP et règles métier lorsque la logique devient substantielle ou est utilisée ailleurs ; ne pas imposer une couche de service à chaque route.
- **Prisma :** suivre la configuration réelle du projet pour le schéma, les migrations et le client. Le découpage du code applicatif ne dicte pas automatiquement le découpage des modèles de données.
- **Styles :** suivre `docs/agent-guidelines/design-system.md`. Garder les styles locaux près du markup et extraire les règles réellement partagées dans leur source commune.

## Documentation et évolution des conventions

- Les exigences produit restent dans `docs/requirements/` et décrivent le comportement attendu, pas l'organisation du code.
- Ce guide contient les critères de décision généraux. Il ne doit pas devenir un inventaire de dossiers ou de fonctionnalités supposés.
- Documenter une convention d'architecture propre au projet seulement après qu'une décision concrète a été prise et qu'elle est utile pour les tâches suivantes. Indiquer son périmètre et mettre à jour ce guide plutôt que créer des instructions contradictoires ailleurs.
- Pour une nouvelle fonctionnalité, faire évoluer la structure au besoin sans renommer ou déplacer en masse le code existant.
