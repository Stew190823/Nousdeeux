# Better Together

Appli privée à deux : agenda, courses, congélateur, lavage, messages. React + Vite, Firebase, Vercel.

## Mise en service

1. **Firebase > Paramètres du projet > Vos applications** : copier `firebaseConfig` dans `src/lib/firebase.js`.
2. **Firebase > Authentication** : activer « Adresse e-mail/Mot de passe » et créer les deux comptes.
3. **Firebase > Firestore > Règles** : coller `firestore.rules` avec les deux adresses e-mail (ne pas les mettre dans ce dépôt public).
4. **Vercel > Settings > Environment Variables** :
   - `FIREBASE_SERVICE_ACCOUNT` : contenu du fichier JSON (Firebase > Paramètres > Comptes de service). Secret.
   - `CRON_SECRET` : un long texte au hasard.

Les trois calendriers se lisent par abonnement (`/api/calendar`). Leur clé secrète est dans `config/calendar` ; la supprimer coupe les abonnements.

Les rappels du congélateur partent mardi et samedi vers 17 h (18 h en été). Le résumé du jour part chaque matin entre 7 h et 8 h.

`public/sw.js` garde l'appli sur le téléphone pour l'ouvrir sans réseau.
