
// Import the functions you need from the SDKs you need
import { initializeApp, getApps } from "firebase/app";
import { getAuth } from "firebase/auth";
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from "firebase/firestore";

// Your web app's Firebase configuration
const firebaseConfig = {
    projectId: "monapp-pyyf6",
    appId: "1:917297956047:web:019b80a7490d7b5012e3ba",
    storageBucket: "monapp-pyyf6.firebasestorage.app",
    apiKey: "AIzaSyDR4l7vuiy8PXzP7a2GPKwS6eoGLdmaYY0",
    authDomain: "monapp-pyyf6.firebaseapp.com",
    messagingSenderId: "917297956047"
};

// Initialize Firebase
let app;
if (!getApps().length) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApps()[0];
}

export const auth = getAuth(app);

// Initialisation de Firestore avec persistance des données activée
// Cela permet de faire fonctionner l'appli même sans réseau (Offline Mode)
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({
    tabManager: persistentMultipleTabManager()
  })
});
