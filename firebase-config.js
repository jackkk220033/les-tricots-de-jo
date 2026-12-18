// ========================================
// IMPORTATION DE FIREBASE
// ========================================

import { initializeApp }
    from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";

import {
    getAuth,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    sendPasswordResetEmail,
    setPersistence,
    browserLocalPersistence,
    browserSessionPersistence
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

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


// ========================================
// CONFIGURATION DE FIREBASE
// ========================================

// CONSERVE TON BLOC DE CONFIGURATION ACTUEL ICI

const firebaseConfig = {
    apiKey: "AIzaSyCgftiGxUT3Dr6LaoGzKS9_W8twdgwvcOc",
    authDomain: "les-tricot-de-jo.firebaseapp.com",
    projectId: "les-tricot-de-jo",
    storageBucket: "les-tricot-de-jo.firebasestorage.app",
    messagingSenderId: "680431441485",
    appId: "1:680431441485:web:a7c20d3de5734da4372e04",
    measurementId: "G-PW2G9V16T1"
};


// ========================================
// INITIALISATION
// ========================================

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

console.log("✅ Firebase initialisé!");
console.log("✅ Firestore initialisé!");


// ========================================
// VÉRIFICATION DES AUTORISATIONS
// ========================================

export function suivreAcces(ouvrir, fermer) {

    onAuthStateChanged(auth, async utilisateur => {

        // Aucun utilisateur connecté
        if (!utilisateur) {
            fermer();
            return;
        }

        try {

            // Vérifie les permissions Firestore
            const reference = doc(db, "parametres", "tarifs");

            await getDocFromServer(reference);

        } catch (erreur) {

            if (auth.currentUser === utilisateur) {
                fermer(erreur);
            }

            return;
        }

        // Confirme que le compte est toujours connecté
        if (auth.currentUser === utilisateur) {
            ouvrir(utilisateur);
        }
    });
}


// ========================================
// ÉLÉMENTS DE LA PAGE DE CONNEXION
// ========================================

const el = id => document.getElementById(id);

const formulaire = el("formConnexion");

if (formulaire) {

    const email = el("emailConnexion");
    const motDePasse = el("motDePasseConnexion");
    const bouton = el("btnSeConnecter");
    const message = el("messageConnexion");

    let siteOuvert = false;


    // ========================================
    // AFFICHAGE DES MESSAGES
    // ========================================

    function afficherMessage(texte, classe = "erreur") {

        message.textContent = texte;
        message.className = classe;
    }


    // ========================================
    // AFFICHER OU MASQUER LE MOT DE PASSE
    // ========================================

    el("btnAfficherMotDePasse").onclick = function () {

        const visible = motDePasse.type === "password";

        motDePasse.type = visible ? "text" : "password";

        this.setAttribute(
            "aria-label",
            visible
                ? "Masquer le mot de passe"
                : "Afficher le mot de passe"
        );
    };


    // ========================================
    // CONNEXION PAR COURRIEL
    // ========================================

    formulaire.addEventListener("submit", async event => {

        event.preventDefault();

        if (bouton.disabled) return;

        bouton.disabled = true;
        bouton.textContent = "Connexion en cours...";

        afficherMessage("");

        try {

            // Vérifie si la case est cochée
            const souvenir = el("seSouvenir").checked;

            // Définit la durée de la connexion
            await setPersistence(
                auth,
                souvenir
                    ? browserLocalPersistence
                    : browserSessionPersistence
            );

            // Connecte l'utilisateur
            await signInWithEmailAndPassword(
                auth,
                email.value.trim(),
                motDePasse.value
            );

            motDePasse.value = "";
            motDePasse.type = "password";

            console.log("✅ Connexion réussie!");

        } catch (erreur) {

            console.error(erreur.code);

            switch (erreur.code) {

                case "auth/invalid-credential":
                case "auth/wrong-password":
                case "auth/user-not-found":

                    afficherMessage(
                        "Courriel ou mot de passe incorrect."
                    );
                    break;

                case "auth/invalid-email":

                    afficherMessage(
                        "Adresse courriel invalide."
                    );
                    break;

                case "auth/too-many-requests":

                    afficherMessage(
                        "Trop de tentatives. Réessaie plus tard."
                    );
                    break;

                case "auth/network-request-failed":

                    afficherMessage(
                        "Impossible de joindre Firebase."
                    );
                    break;

                default:

                    afficherMessage(
                        "Erreur de connexion : " + erreur.code
                    );
            }

            bouton.disabled = false;
            bouton.textContent = "Se connecter";
        }
    });


    // ========================================
    // MOT DE PASSE OUBLIÉ
    // ========================================

    el("btnMotDePasseOublie").onclick = async () => {

        if (!email.reportValidity()) return;

        try {

            await sendPasswordResetEmail(
                auth,
                email.value.trim()
            );

            afficherMessage(
                "Si le compte existe, un courriel de réinitialisation a été envoyé.",
                "succes"
            );

        } catch (erreur) {

            console.error(erreur.code);

            afficherMessage(
                "Impossible d'envoyer le courriel. Réessaie plus tard."
            );
        }
    };


    // ========================================
    // DÉCONNEXION
    // ========================================

    el("btnDeconnexion").onclick = async () => {

        try {

            await signOut(auth);

        } catch (erreur) {

            console.error(erreur.code);

            alert("Impossible de se déconnecter.");
        }
    };


    // ========================================
    // SURVEILLANCE DE LA CONNEXION
    // ========================================

    suivreAcces(

        // Utilisateur connecté et autorisé
        utilisateur => {

            if (siteOuvert) {
                location.reload();
                return;
            }

            siteOuvert = true;

            console.log("✅ Accès à Firestore autorisé!");

            // Affiche le courriel dans le menu
            el("nomUtilisateur").textContent =
                utilisateur.email;

            el("infoUtilisateur").hidden = false;

            el("btnDeconnexion").hidden = false;

            // Charge le site après autorisation
            const script = document.createElement("script");

            script.src = "./script.js";

            script.onload = () => {

                el("pageConnexion").hidden = true;

                console.log("✅ Site chargé!");
            };

            script.onerror = () => {

                afficherMessage(
                    "Impossible de charger script.js."
                );
            };

            document.body.append(script);
        },

        // Utilisateur déconnecté ou accès refusé
        async erreur => {

            if (siteOuvert) {

                location.reload();
                return;
            }

            if (erreur) {

                console.error(erreur.code);

                afficherMessage(
                    erreur.code === "permission-denied"
                        ? "Accès refusé. Vérifie les autorisations Firestore."
                        : "Impossible de joindre Firestore."
                );

                await signOut(auth);
            }

            bouton.disabled = false;
            bouton.textContent = "Se connecter";
        }
    );
}

// Vérifie à nouveau la session après un retour en arrière
window.addEventListener("pageshow", event => {

    if (event.persisted) {
        location.reload();
    }
});