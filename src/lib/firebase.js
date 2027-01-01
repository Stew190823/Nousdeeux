import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from "firebase/firestore";

// Identifiants publics du projet. L'accès aux données est protégé par firestore.rules.
const firebaseConfig = {
  apiKey: "AIzaSyCanLILgOChVFbcITjJe2JdbOnRFq8cWGM",
  authDomain: "nousdeeux-ce98b.firebaseapp.com",
  projectId: "nousdeeux-ce98b",
  storageBucket: "nousdeeux-ce98b.firebasestorage.app",
  messagingSenderId: "290677739010",
  appId: "1:290677739010:web:cb93ef4eb4ab66d1d0e11b",
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
// Garde une copie sur le téléphone : l'appli s'ouvre et s'utilise aussi sans réseau.
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});
