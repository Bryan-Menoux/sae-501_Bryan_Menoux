# Décisions produit

Choix arrêtés lors de la préparation du modèle de données (14 décembre 2026) puis complétés le 23 décembre 2026. Ils complètent le sujet, qui reste la référence pour les fonctionnalités obligatoires. Une décision inscrite ici n'est pas forcément déjà développée.

## Compte et profil

- Authentification classique par e-mail, mot de passe et session, sans Better Auth.
- L'inscription demande un nom affiché, un e-mail et un mot de passe, puis connecte directement.
- Après 10 mots de passe faux en 15 minutes, la connexion à ce compte est bloquée depuis cette adresse. Une connexion réussie remet le compteur à zéro.
- Les mots de passe sont hachés et les sessions conservées en base.
- Un mot de passe oublié se réinitialise par un lien temporaire envoyé par e-mail. Cette fonction sera développée en dernier (service d'envoi à choisir, Resend envisagé).
- Les préférences de voyage sont des choix prédéfinis et multiples : types d'activités, transports préférés et fourchette de budget total habituel en euros.
- La suppression du compte est possible après confirmation. La personne doit d'abord transférer ou supprimer les voyages dont elle est propriétaire.
- Les messages d'un compte supprimé restent visibles, avec un auteur anonymisé.

## Voyages et rôles

- Un voyage créé en solo peut accueillir des membres plus tard.
- Il a sa propre date de départ.
- Il peut avoir une photo et une bannière, modifiables par le propriétaire et les administrateurs.
- Les photos et les bannières, du profil comme des voyages, se recadrent avant l’envoi : on déplace et on zoome l’image dans le cadre. L’image d’origine est conservée, réduite à 3000 pixels au plus, avec le cadrage choisi : le bouton « Recadrer » permet de la replacer sans la renvoyer. Seules les personnes qui peuvent modifier l’image accèdent à l’originale.

| Rôle | Droits |
|---|---|
| Propriétaire (`OWNER`) | Un seul par voyage. Gère le voyage, désigne les administrateurs et est seul à pouvoir supprimer le voyage. |
| Administrateur (`ADMIN`) | Modifie l'itinéraire, les réservations, le budget commun et les suggestions d'équipement. Peut inviter et exclure un membre. |
| Membre (`MEMBER`) | Consulte le voyage et les réservations, écrit des messages, gère les tâches partagées, propose des locations et gère ses données personnelles. |

- Le propriétaire doit transférer la propriété avant de quitter le voyage.

## Quitter et rejoindre un voyage

- Une personne peut quitter un voyage puis le rejoindre.
- Il n'existe qu'une seule participation par personne et par voyage. Au départ, elle est marquée comme quittée ; au retour, elle est réactivée.
- Au retour, la personne retrouve ses données et redevient simple membre.
- Tant qu'elle n'est pas revenue, elle ne peut plus consulter le voyage ni son ancien budget.
- Il n'y a pas de purge automatique. Les données ne disparaissent qu'avec la suppression du voyage ou du compte.

## Couleur des membres

- Chaque membre a une couleur dans chaque voyage, donnée à son arrivée. Il peut la changer dans l'onglet Groupe.
- Il y a neuf couleurs proposées, et une dixième case « Au choix » pour prendre n'importe quelle autre couleur. Une couleur déjà prise par un autre membre ne peut pas être choisie, ni une couleur trop claire pour être visible.
- Au-delà de neuf membres, les nouveaux arrivants partagent une couleur jusqu'à ce qu'ils en choisissent une.
- La couleur est toujours accompagnée du nom : elle ne suffit jamais seule à reconnaître une personne.

## Exclure un membre

- Le propriétaire peut exclure n'importe quel autre participant.
- Un administrateur peut exclure un membre simple, mais ni le propriétaire ni un autre administrateur.
- La personne exclue ne peut pas revenir avec un lien tant que le propriétaire ou un administrateur ne l'a pas réautorisée.

## Invitations

- L'invitation est un lien à partager soi-même, notamment sur les réseaux sociaux. Aucun e-mail n'est envoyé.
- Le lien a la forme `/invitations/<jeton>`. Le jeton est stocké haché.
- Le propriétaire et les administrateurs peuvent créer et révoquer les liens.
- Il est créé à la demande, utilisable par plusieurs personnes, expire après une durée définie et peut être révoqué avant.
- La personne qui l'ouvre se connecte ou crée un compte, puis confirme qu'elle rejoint le voyage.
- La page propose « Partager » (partage natif, qui exige HTTPS) et « Copier le lien ».

## Itinéraire et carte

- L'itinéraire est unique et partagé par tous les membres.
- Une étape est un lieu placé dans un ordre : ville, adresse ou point sur la carte. Seul le lieu est obligatoire.
- Le lieu se choisit par une recherche, avec des suggestions pendant la saisie, ou un clic sur la carte. Les deux enregistrent ses coordonnées.
- Chaque étape peut avoir une date d'arrivée et une date de départ, facultatives.
- Activités et hébergements sont facultatifs : visiter une ville ne demande pas de créer une activité.
- Une étape peut être un simple passage, sans séjour. Un même lieu peut revenir plusieurs fois, sous forme d'étapes distinctes.
- Les étapes peuvent être réordonnées en les faisant glisser, avec des flèches ou en tapant leur nouveau numéro.
- La liste des étapes est paginée par 5. La carte affiche toujours toutes les étapes.
- Chaque étape montre ses activités et ses hébergements avec leurs détails (date, lieu, réservation, notes) : les 3 premiers de chaque, puis un lien vers la page de l'étape, qui les montre tous. La carte affiche toujours toutes les activités et tous les hébergements.
- Sur l'itinéraire, cliquer sur une activité ou un hébergement, dans la liste ou sur la carte, ouvre la page de son étape sur cet élément, encadré dans la liste et montré sur la carte.
- Cliquer sur une étape de l'itinéraire, ou sur un élément de la page d'une étape, déplace la carte dessus ; le survol ne fait rien. Sur mobile, la page remonte à la carte. « Tout voir », ou un second clic sur le même élément, revient à la vue d'ensemble.
- Le bouton « Ouvrir » d'une étape mène à sa page.
- La suppression d'une étape demande une confirmation, puis supprime aussi ses activités et hébergements.
- Les dates peuvent être ajoutées plus tard. Les informations manquantes sont signalées pendant la préparation, plus fortement à l'approche du départ, sans rien bloquer.
- Deux étapes qui se suivent sont reliées par un trajet, avec un ou plusieurs moyens de transport : avion, bus, train, ferry, taxi, véhicule ou marche.
- Après un réordonnancement, une confirmation précède la suppression des trajets devenus incohérents.
- Changer le lieu d'une étape conserve ses activités et hébergements, avec un avertissement.
- Une étape a zéro, une ou plusieurs activités, chacune avec sa date et son lieu.
- Une étape a zéro, un ou plusieurs hébergements.
- Pour une activité ou un hébergement, la carte s'ouvre sur l'étape concernée.
- Les coordonnées sont obligatoires pour les étapes, les activités et les hébergements.
- Tracé sur la carte : automatique en voiture et à pied, ligne indicative pour les autres transports. openrouteservice est la piste évoquée.

## Messages et tâches

- Les messages ont leur propre onglet, « Messages ». L'onglet « Organisation » réunit les tâches, l'équipement et les locations.
- Un voyage a une discussion de groupe, ouverte à tous ses membres, et une discussion à deux entre chaque paire de membres.
- Seules ses deux personnes peuvent lire une discussion à deux. Ni le propriétaire, ni les administrateurs, ni un autre membre n'y ont accès.
- Chacun peut modifier ou supprimer ses propres messages. La modification se fait dans la zone d'écriture de la discussion ; quand la discussion est fermée à l'écriture, seule la suppression est proposée.
- Une personne qui a quitté le voyage ou en a été exclue n'accède plus à ses discussions. L'autre personne peut relire leur discussion à deux, sans pouvoir y écrire. En cas de retour, la discussion reprend avec son historique.
- Une discussion à deux est effacée quand les deux comptes sont supprimés.
- Les messages non lus sont comptés par discussion et dans la navigation du voyage. Un message est lu quand il s'affiche à l'écran.
- Les nouveaux messages arrivent en direct. Si la connexion directe est impossible, ils sont relus toutes les 10 secondes environ.
- Une tâche se fait de l'une de ces trois façons, choisie à sa création :
  - « Une fois pour le groupe » : une seule coche vaut pour tous. Elle est attribuée à une ou plusieurs personnes, ou à personne ; dans ce cas, un membre peut la prendre avec « Je m'en occupe ».
  - « Chacun de son côté » : chaque personne concernée coche pour elle, et la tâche est finie quand toutes ont coché. Sans personne choisie, tout le groupe est concerné, arrivées et départs compris. Tout le monde voit qui a terminé.
  - « Moi seul » : la tâche n'est visible et modifiable que par son auteur.
- Une tâche partagée peut être créée et modifiée par tous les membres.
- Terminer une tâche du groupe attribuée uniquement à d'autres personnes demande une confirmation qui les nomme.
- Les tâches se filtrent par personne (groupe ou les siennes) et par état (toutes, à faire, faites).
- Une tâche concerne tout le voyage ou une étape.

## Budget personnel

- Chaque membre a un budget privé par voyage. Personne d'autre ne le voit, pas même le propriétaire ni les administrateurs.
- Une ligne a un montant prévu et, au besoin, un montant réel.
- Le grand total affiché est le coût réel du voyage pour la personne : le montant payé pour ce qui est payé, le montant prévu pour le reste. Un vol prévu à 600 € et payé 450 € fait baisser le budget de 150 €. L'écart avec le prévu reste indiqué.
- Elle peut être liée à un seul élément au maximum : activité, trajet, hébergement ou équipement.
- Si l'élément partagé est supprimé, la ligne est conservée et seul le lien disparaît.
- Les montants sont en euros. Chacun peut activer l'affichage d'une devise locale entre parenthèses, différente selon la ligne.
- La conversion utilise le dernier taux de [Frankfurter](https://frankfurter.dev/fr/). S'il est indisponible, les euros s'affichent avec un message.

## Catégories de budget

| Catégorie | Contenu |
|---|---|
| Transport | Vol, bus, train, ferry, taxi, véhicule (location et carburant) |
| Visa | |
| Assurance de voyage | |
| Équipement | Achats avant le voyage, affaires à emporter (budget possible à 0), location |
| Hébergement | Réservation, adresse, budget |
| Repas et restauration | |
| Activité | Culture, aventure, détente : visites réservées, musées, attractions |

## Budget commun

- C'est la page ouverte par défaut dans l'onglet Budget. Le budget personnel vient ensuite.
- C'est une estimation : chaque part y compte au prix prévu, même payée. Le prix réellement payé par une personne, avec une réduction par exemple, n'apparaît que dans son budget personnel. Si le prix change pour tout le monde, un organisateur modifie la dépense commune.
- Les dépenses, communes ou personnelles, se classent par catégorie ou par étape et se cherchent par nom, étape ou catégorie. Chaque groupe montre son nombre de dépenses, son total et ce qui est payé. La recherche ne change pas les totaux du budget.
- Une dépense peut être rattachée à une étape. Sans choix, l'étape de l'activité, de l'hébergement ou du trajet lié est reprise. Sans étape, la dépense concerne tout le voyage. Si l'étape est supprimée, la dépense est conservée.
- Dans « Mon budget », la part d'une dépense commune est rangée avec les autres dépenses, avec la mention « dépense commune ».
- Il distingue le budget estimé, ce que le groupe a déjà payé et ce qui reste à payer.
- Une dépense commune concerne tout le monde ou les personnes choisies, au moins deux. Une dépense pour une seule personne va dans son budget personnel. On saisit soit le total, partagé à parts égales, soit le prix pour une personne, multiplié par le nombre de personnes. Chaque part s'ajoute au budget personnel concerné.
- Une dépense pour tout le monde suit les arrivées et les départs. Avec un prix par personne, son total change aussi. Une personne qui a déjà payé reste comptée.
- Chacun coche sa propre part quand il l'a payée, depuis son budget personnel. Le montant prévu est repris et peut être corrigé avec le montant réel, sans changer le prévu.
- Tous les membres la voient ; le propriétaire et les administrateurs la modifient.
- Pour un équipement demandé à tout le groupe, les organisateurs estiment un prix par personne. Les membres qui le possèdent déjà sont retirés du total : pour quatre personnes à 50 € dont une équipée, 150 € au lieu de 200 €.
- Tout le groupe voit, pour chaque dépense commune, qui a payé sa part et le montant prévu de cette part. La barre a un morceau par personne, à sa couleur si elle a payé, gris sinon. Le nom et le montant s'affichent au survol, ou dans une liste ouverte en touchant la barre. Sans paiement noté, on écrit « N'a pas indiqué avoir payé », pas « N'a pas payé ».
- Les dépenses personnelles restent privées. Pour l'équipement demandé, seuls des totaux sont affichés, sans nom, car on verrait sinon qui possède déjà l'objet. Dans un petit groupe, la baisse du total peut toutefois le laisser deviner.
- Les autres choix et les coûts personnels ne modifient pas l'estimation commune. Un équipement demandé et payé compte dans le total payé par le groupe, à son prix estimé.

## Équipements

- L'équipement et les locations se trouvent dans l'onglet Organisation, à côté des tâches.
- Les tâches, l'équipement et les locations s'affichent par pages de 12, avec une recherche dès que la liste dépasse 10 éléments.
- Cocher un élément ne change pas sa place dans la liste. Avec un filtre d'état, il quitte la liste s'il ne correspond plus au filtre.
- Les locations se filtrent par état : en attente, acceptées ou refusées.
- Ces listes se trient par date d'ajout (la plus récente d'abord, par défaut, ou la plus ancienne), par dernière modification, par nom, par étape, ou avec ce qui reste à faire en premier.
- La date de modification change quand le contenu est modifié (nom, personnes, étape, prix, notes). Cocher, choisir une solution ou accepter une location ne la change pas.
- Les organisateurs proposent des suggestions pour tout le voyage, une étape ou plusieurs étapes, en précisant quoi et où acheter ou louer.
- Chaque objet demandé apparaît automatiquement dans la liste et le budget personnels de chaque membre concerné.
- Un objet demandé est soit « un par personne », soit « un seul pour le groupe », comme une voiture.
  - Un par personne : chaque membre choisit et coche pour lui, sans effet sur les autres.
  - Un seul pour le groupe : dès qu'une personne le coche, c'est valable pour tous, avec son nom affiché. N'importe quel membre peut changer ce choix. Le prix, prévu ou payé, est partagé à parts égales entre les membres.
  - Passer de l'un à l'autre remet les choix à zéro, pour ne pas montrer au groupe un choix privé.
- Chaque membre choisit une solution par objet : je l'ai déjà, je l'achète ou je le loue. Il peut aussi ajouter ses propres objets à sa liste privée.
- Un choix s'annule : décocher un objet possédé le remet à choisir, décocher un achat ou une location le remet à acheter ou à louer et efface le prix payé après confirmation.
- La liste « Tous » réunit les objets demandés au groupe et ceux ajoutés par la personne ; deux autres listes les séparent. Un filtre montre tout, ce qui reste à préparer ou ce que l'on a déjà.
- « Déjà possédé » retire le montant de son budget personnel et du budget commun. Tant qu'aucun choix n'est fait, le montant estimé reste compté.
- États possibles : à acheter, acheté, déjà possédé, à louer, loué, à préparer, prêt.
- Un objet acheté reste dans le montant prévu, et son coût réel est compté comme dépensé.
- Si une suggestion est supprimée, les choix personnels sont conservés et la suggestion est indiquée comme retirée.
- Un membre peut proposer une location à une étape. La proposition est visible par tous, en attente, puis acceptée ou refusée par un organisateur. Acceptée, elle devient une suggestion d'équipement. Une proposition refusée reste visible. Il n'y a pas de vote.

## Bonus

- Seule la carte interactive est retenue.
- La copie privée d'un voyage et le suivi en temps réel ne sont pas prévus.
