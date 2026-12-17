// ========================================
// CONFIGURATION DE FIREBASE
// ========================================

// Importe la bibliothèque principale de Firebase
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";

// Importe les fonctions d'authentification Firebase
import {
    getAuth,
    GoogleAuthProvider,
    signInWithPopup,
    signOut,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

// ========================================
// IMPORTATION DE FIRESTORE
// ========================================

import {
    getFirestore,
    doc,
    getDocFromServer,
    setDoc,
    updateDoc,
    deleteDoc,
    collection,
    onSnapshot
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

// Configuration du projet Les tricots de Jo

const firebaseConfig = {
    apiKey: "AIzaSyCgftiGxUT3Dr6LaoGzKS9_W8twdgwvcOc",
    authDomain: "les-tricot-de-jo.firebaseapp.com",
    projectId: "les-tricot-de-jo",
    storageBucket: "les-tricot-de-jo.firebasestorage.app",
    messagingSenderId: "680431441485",
    appId: "1:680431441485:web:a7c20d3de5734da4372e04",
    measurementId: "G-PW2G9V16T1"
};

// Initialise Firebase avec notre configuration
export const app = initializeApp(firebaseConfig);

// ========================================
// INITIALISATION DE FIRESTORE
// ========================================

// Initialise la base de données
export const db = getFirestore(app);

// Confirme l'initialisation de Firestore
console.log("✅ Firestore initialisé avec succès!");

// Confirme le chargement de Firebase
console.log("✅ Firebase initialisé avec succès!");

// ========================================
// AUTHENTIFICATION GOOGLE
// ========================================

// Initialise le service d'authentification
const auth = getAuth(app);

// Configure Google comme fournisseur de connexion
const fournisseurGoogle = new GoogleAuthProvider();

// Permet de choisir le compte Google
fournisseurGoogle.setCustomParameters({
    prompt: "select_account"
});

// Récupère les éléments du menu
const btnConnexion = document.getElementById("btnConnexion");
const btnDeconnexion = document.getElementById("btnDeconnexion");
const infoUtilisateur = document.getElementById("infoUtilisateur");
const nomUtilisateur = document.getElementById("nomUtilisateur");


// ========================================
// CONNEXION
// ========================================

btnConnexion.addEventListener("click", async () => {

    try {

        // Ouvre la fenêtre de connexion Google
        await signInWithPopup(auth, fournisseurGoogle);

        console.log("✅ Connexion réussie!");

    } catch (erreur) {

        console.error("Erreur de connexion", erreur);

        if (erreur.code !== "auth/popup-closed-by-user") {
            alert("Erreur de connexion : " + erreur.message);
        }
    }
});


// ========================================
// DÉCONNEXION
// ========================================

btnDeconnexion.addEventListener("click", async () => {

    try {

        // Déconnecte l'utilisateur
        await signOut(auth);

        console.log("✅ Déconnexion réussie!");

    } catch (erreur) {

        console.error("Erreur de déconnexion", erreur);
    }
});


// ========================================
// SURVEILLANCE DE LA CONNEXION
// ========================================

onAuthStateChanged(auth, (utilisateur) => {

    // Si un utilisateur est connecté
    if (utilisateur) {

        // Affiche son nom
        nomUtilisateur.textContent =
            utilisateur.displayName || utilisateur.email;

        // Affiche ses informations
        infoUtilisateur.hidden = false;

        // Change les boutons visibles
        btnConnexion.hidden = true;
        btnDeconnexion.hidden = false;

    } else {

        // Efface les informations de l'utilisateur
        nomUtilisateur.textContent = "";
        infoUtilisateur.hidden = true;

        // Change les boutons visibles
        btnConnexion.hidden = false;
        btnDeconnexion.hidden = true;
    }
});



// ========================================
// TEST DE CONNEXION À FIRESTORE
// ========================================

onAuthStateChanged(auth, async (utilisateur) => {

    // Attend que l'utilisateur soit connecté
    if (!utilisateur) {
        console.log("⏳ En attente de connexion Google...");
        return;
    }

    try {

        // Référence les paramètres du site
        const reference = doc(db, "parametres", "tarifs");

        // Vérifie les permissions directement sur le serveur
        const resultat = await getDocFromServer(reference);

        console.log("✅ Accès à Firestore autorisé!");

        // Vérifie si des paramètres existent déjà
        if (resultat.exists()) {

            console.log("✅ Paramètres trouvés!");

        } else {

            console.log("📁 Aucun paramètre enregistré pour le moment.");

        }

    } catch (erreur) {

        console.error("❌ Erreur Firestore :", erreur.code, erreur.message);

    }
});    