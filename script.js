// ========================================
// NAVIGATION ENTRE LES PAGES
// ========================================

function afficherPage(page) {

    // Chaque page correspond à une section dans le HTML.
    const cible = document.getElementById(page);
    if (!cible) return;

    document.querySelectorAll("main > section").forEach(section => {
        section.hidden = section !== cible;
    });

    if (page === "dashboard") afficherTableau();

    // Met en évidence le bouton de la page ouverte.
    document.querySelectorAll("nav button").forEach(bouton => {
        if (bouton.getAttribute("onclick") === "afficherPage('" + page + "')") {
            bouton.setAttribute("aria-current", "page");
        } else {
            bouton.removeAttribute("aria-current");
        }
    });
}

// ========================================
// ANCIEN STOCKAGE LOCAL · LECTURE POUR IMPORTATION UNIQUEMENT
// ========================================

// Relit les données existantes, sans les écraser si la lecture échoue.
const lecturesEnErreur = new Set();

function lireListe(cle) {
    try {
        const texte = localStorage.getItem(cle);
        if (texte === null) return [];
        const liste = JSON.parse(texte);
        if (!Array.isArray(liste)) throw new Error("Liste invalide");
        return liste;
    } catch (erreur) {
        lecturesEnErreur.add(cle);
        alert("Lecture impossible : " + cle + ". Les données d'origine sont conservées.");
        return [];
    }
}

// ========================================
// GESTION DES PATRONS
// ========================================

// Mémorise le patron en cours de modification
let patronEnEdition = null;

// Ouvre le popup pour ajouter ou modifier un patron
function ouvrirPatron(patron = null) {
    if (ecriturePatron) return;

    // Mémorise le patron sélectionné
    patronEnEdition = patron;

    // Récupère le popup
    const popup = document.getElementById("popupPatron");

    // Change le titre selon l'action
    popup.querySelector("h2").textContent =
        patron ? "Modifier le patron" : "Ajouter un patron";

    // Remplit les champs si on modifie un patron
    document.getElementById("titrePatron").value =
        patron ? patron.titre : "";

    document.getElementById("notesPatron").value =
        patron ? patron.notes : "";

    // Les fichiers retirés ici ne sont effacés qu’après Enregistrer.
    fichiersEnEdition = [...(patron?.fichiers ?? [])];
    document.getElementById("fichiersPatron").value = "";
    afficherFichiersEnEdition();
    popup.showModal();
    popup.scrollTop = 0;
}

//Ferme la fenetre d'ajout
function fermerPatron() {
    document.getElementById("popupPatron").close();
}

// ========================================
// SAUVEGARDE DES PATRONS
// ========================================

// Récupère les patrons déjà enregistrés
// Sinon, crée une liste vide
let patrons = [];

// Fonction pour enregistrer un patron
async function enregistrerPatron() {
    if (ecriturePatron) return;

    // Récupère les valeurs des champs du formulaire
    const titre = document.getElementById("titrePatron").value.trim();
    const notes = document.getElementById("notesPatron").value.trim();

    // Verifie que le titre est rempli
    if (titre === "") {
        alert("Veuillez entrer un titre pour le patron.");
        return;
    }

    // ========================================
    // VÉRIFICATION DES DOUBLONS
    // ========================================

    // Ignore les majuscules et les espaces inutiles
    const normaliser = texte =>
        texte.trim().replace(/\s+/g, " ").toLowerCase();

    // Vérifie si un autre patron possède déjà ce titre
    const doublon = patrons.some(patron =>
        normaliser(patron.titre) === normaliser(titre) &&
        patron !== patronEnEdition
    );

    // Bloque la sauvegarde si un doublon existe
    if (doublon) {
        alert("Un patron avec ce nom existe déjà.");
        return;
    }

    // Les pièces sont privées et lues à la demande.
    const precedent = patronEnEdition;
    if (precedent && !patrons.includes(precedent)) return atelierJo.stale();
    const fiche = {
        ...precedent, id: precedent?.id ?? crypto.randomUUID(), titre, notes,
        fichiers: fichiersEnEdition.map(atelierJo.metadata)
    };
    const liste = precedent
        ? patrons.map(p => p === precedent ? fiche : p)
        : [...patrons, fiche];
    const ajouts = fichiersEnEdition.filter(f => f.blob);
    const retraits = (precedent?.fichiers ?? []).filter(f =>
        !fiche.fichiers.some(a => a.id === f.id)
    );

    if (!await validerPatrons(liste, ajouts, retraits)) return;
    patronEnEdition = null;

    // vide les champs du formulaire
    document.getElementById("titrePatron").value = "";
    document.getElementById("notesPatron").value = "";

    // Ferme la fenêtre d'ajout
    fermerPatron();

    // Actualise la liste des patrons affichée
    afficherPatrons();
}

// ========================================
// AFFICHAGE DES PATRONS
// ========================================

function afficherPatrons() {

    // Recupere la zone d'affichage
    const liste = document.getElementById("listePatrons");

    // Vide la liste pour eviter les doublons
    liste.innerHTML = "";

    // Cree une carte pour chaque patron
    patrons.forEach(patron => {

        const carte = document.createElement("div");
        carte.className = "carte-patron";

        // Ajoute le titre
        const titre = document.createElement("h3");
        titre.textContent = patron.titre;

        // ========================================
        // APERÇU DES NOTES DU PATRON
        // ========================================

        // Ajoute le titre à la carte
        carte.append(titre);

        // Recupere les notes du patron
        const texte = (patron.notes || "").trim();

        // Verifie si des notes existent
        if (texte) {

            // Conserve les trois premieres lignes
            // avec un maximun de 100 caracteres
            const extrait = texte
                .split("\n")
                .slice(0, 3)
                .join("\n")
                .slice(0, 100);

            // Verifie si les notes sont trop longues
            const long = extrait.length < texte.length;

            // Cree le paragraphe des notes
            const notes = document.createElement("p");

            // Ajoute les trois petits si necessaire
            notes.textContent = long
                ? extrait.trimEnd() + "..."
                : texte;

            // Ajoute les notes a la carte
            carte.append(notes);

            // Affiche le bouton seulement si necessaire
            if (long) {
                const lire = boutonAction(

                    "Lire la suite",

                    "lire-notes",

                    () => {

                        // Affiche le nom du patron
                        document.getElementById("titreLecture")
                            .textContent = patron.titre;

                        // Affiche les notes completes
                        document.getElementById("texteLecture")
                            .textContent = texte;

                        // Recupere la fenetre
                        const popup =
                            document.getElementById("lectureNotes");

                        // Ouvre la fenetre
                        popup.showModal();

                        // Remonte au debut des notes
                        popup.scrollTop = 0;
                    }
                );

                // Ajoute le bouton a la carte
                carte.append(lire);
            }
        }

        // Affiche les fichiers associés au patron
        afficherDocuments(carte, patron);

        // Crée le bouton Modifier
        const btnModifier = document.createElement("button");
        btnModifier.textContent = "Modifier";
        btnModifier.className = "btn-modifier";
        btnModifier.onclick = () => ouvrirPatron(patron);

        // Crée le bouton Supprimer
        const btnSupprimer = document.createElement("button");
        btnSupprimer.textContent = "Supprimer";
        btnSupprimer.className = "btn-supprimer";
        btnSupprimer.onclick = () => supprimerPatron(patron);

        // Ajoute les deux boutons à la carte
        carte.append(btnModifier, btnSupprimer);

        // Affiche la carte sur la page
        liste.appendChild(carte);
    });
}

// ========================================
// SUPPRESSION DES PATRONS
// ========================================

async function supprimerPatron(patron) {
    if (ecriturePatron) return;
    const liee = creations.find(c => c.patron === patron.id);
    if (liee) {
        alert("Retirez d’abord ce patron de la création « " + liee.nom + " ».");
        return;
    }
    if (!confirm("Supprimer le patron « " + patron.titre + " » et ses fichiers ?")) return;
    const liste = patrons.filter(p => p !== patron);
    if (await validerPatrons(liste, [], patron.fichiers ?? [])) afficherPatrons();
}

// ========================================
// DOCUMENTS DES PATRONS
// ========================================

// Les photos et PDF peuvent dépasser la petite capacité de localStorage.
// IndexedDB permet de conserver les fichiers directement dans le navigateur.
let fichiersEnEdition = [];
let ecriturePatron = false;
let urlDocument = null;
let numeroLecture = 0;

function ouvrirBaseDocuments() {
    return new Promise((resolve, reject) => {
        const demande = indexedDB.open("jo.documents", 1);
        demande.onupgradeneeded = () => demande.result.createObjectStore("fichiers");
        demande.onsuccess = () => resolve(demande.result);
        demande.onerror = () => reject(demande.error);
    });
}

// L’ancien stockage est ouvert en lecture seule pour une importation volontaire.
async function documentsBD(action, fichiers) {
    const base = await ouvrirBaseDocuments();
    try {
        return await new Promise((resolve, reject) => {
            const lecture = base.transaction("fichiers", "readonly").objectStore("fichiers").get(fichiers[0].id);
            lecture.onsuccess = () => resolve(lecture.result);
            lecture.onerror = () => reject(lecture.error);
        });
    } finally { base.close(); }
}

async function validerPatrons(liste, ajouts, retraits) {
    ecriturePatron = true;
    try {
        return await atelierJo.sauver({patrons: liste}, ajouts, retraits);
    } finally { ecriturePatron = false; }
}

const dialoguePatron = document.getElementById("popupPatron");
dialoguePatron.addEventListener("cancel", event => {
    if (ecriturePatron) event.preventDefault();
});
dialoguePatron.addEventListener("close", () => {
    if (!dialoguePatron.open) fichiersEnEdition = [];
});

// Le type d'aperçu dépend du format. Les documents Word restent téléchargeables.
const typesPatron = {
    pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg",
    png: "image/png", webp: "image/webp", doc: "application/msword",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
};
document.getElementById("fichiersPatron").addEventListener("change", event => {
    for (const fichier of event.target.files) {
        const extension = fichier.name.split(".").pop().toLowerCase();
        if (!Object.hasOwn(typesPatron, extension) || !fichier.size) {
            alert("Fichier vide ou format non pris en charge : " + fichier.name);
            continue;
        }
        if (fichiersEnEdition.some(f => f.nom === fichier.name)) {
            alert("Ce nom de fichier existe déjà. Retirez l’ancien fichier pour le remplacer.");
            continue;
        }
        const type = typesPatron[extension];
        fichiersEnEdition.push({
            id: crypto.randomUUID(), nom: fichier.name, type,
            blob: fichier.slice(0, fichier.size, type)
        });
    }
    event.target.value = "";
    afficherFichiersEnEdition();
});

// Fabrique un bouton sans interpréter les noms de fichiers comme du HTML.
function boutonAction(texte, classe, action) {
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.textContent = texte;
    bouton.className = classe;
    bouton.onclick = action;
    return bouton;
}

function afficherFichiersEnEdition() {
    const zone = document.getElementById("piecesPatron");
    zone.replaceChildren();
    afficherDocuments(zone, { fichiers: fichiersEnEdition }, true);
}

function afficherDocuments(zone, patron, edition = false) {
    for (const fichier of patron?.fichiers ?? []) {
        const ligne = document.createElement("div");
        ligne.className = "piece-jointe";
        ligne.append(boutonAction(fichier.nom, "lien-document", () => lireDocument(fichier)));
        if (edition) {
            ligne.append(boutonAction("Retirer", "btn-supprimer", () => {
                fichiersEnEdition = fichiersEnEdition.filter(f => f.id !== fichier.id);
                afficherFichiersEnEdition();
            }));
        }
        zone.append(ligne);
    }
}

// Dans l’inventaire, le choix d’un patron donne accès à ses fichiers.
function afficherDocumentsCreation() {
    const zone = document.getElementById("documentsCreation");
    const id = document.getElementById("patronCreation").value;
    zone.replaceChildren();
    afficherDocuments(zone, patrons.find(p => p.id === id));
}
document.getElementById("patronCreation").addEventListener("change", afficherDocumentsCreation);

async function lireDocument(fichier) {
    const lecteur = document.getElementById("lecteurPatron");
    const contenu = document.getElementById("contenuDocument");
    const lien = document.getElementById("telechargerDocument");
    const ouvrir = document.getElementById("ouvrirDocument");
    const numero = ++numeroLecture;
    document.getElementById("nomDocument").textContent = fichier.nom;
    contenu.textContent = "Ouverture du document…";
    lien.hidden = ouvrir.hidden = true;
    lecteur.showModal();
    try {
        const blob = fichier.blob ?? await atelierJo.documentPartage(fichier);
        if (numero !== numeroLecture || !lecteur.open) return;
        if (!blob) throw new Error("Document introuvable");
        urlDocument = URL.createObjectURL(blob);
        lien.href = urlDocument;
        lien.download = fichier.nom;
        lien.hidden = false;
        const image = fichier.type.startsWith("image/");
        if (image || fichier.type === "application/pdf") {
            ouvrir.href = urlDocument;
            ouvrir.hidden = false;
            const apercu = document.createElement(image ? "img" : "iframe");
            apercu.title = fichier.nom;
            apercu.alt = fichier.nom;
            apercu.src = urlDocument;
            contenu.replaceChildren(apercu);
        } else {
            contenu.textContent = "Téléchargez le fichier pour le lire dans Word.";
        }
    } catch {
        if (numero === numeroLecture) contenu.textContent = "Ce fichier est indisponible dans ce navigateur.";
    }
}

function fermerDocument() {
    document.getElementById("lecteurPatron").close();
}

// Échap et le bouton Fermer libèrent tous les deux la mémoire de l'aperçu.
document.getElementById("lecteurPatron").addEventListener("close", () => {
    if (document.getElementById("lecteurPatron").open) return;
    numeroLecture++;
    document.getElementById("contenuDocument").replaceChildren();
    if (urlDocument) URL.revokeObjectURL(urlDocument);
    urlDocument = null;
});

// ========================================
// GESTION DE LA LAINE
// ========================================

// ========================================
// DONNÉES DES LAINES
// ========================================

// Récupère les laines enregistrées
let laines = [];

// Mémorise la laine en modification
let laineEnEdition = null;

// Ouvre le popup d'ajout ou de modification
function ouvrirLaine(laine = null) {

    // Mémorise la laine sélectionnée
    laineEnEdition = laine;

    const popup = document.getElementById("popupLaine");

    // Change le titre du popup
    popup.querySelector("h2").textContent =
        laine ? "Modifier la laine" : "Ajouter une laine";

    // Remplit ou vide les champs
    document.getElementById("marqueLaine").value = laine?.marque ?? "";
    document.getElementById("nomLaine").value = laine?.nom ?? "";
    document.getElementById("couleurLaine").value = laine?.couleur ?? "";
    document.getElementById("categorieLaine").value = laine?.categorie ?? "";
    document.getElementById("poidsLaine").value = laine?.poids ?? "";
    document.getElementById("prixLaine").value = laine?.prix ?? "";
    document.getElementById("magasinLaine").value = laine?.magasin ?? "";

    document.getElementById("descriptionLaine").value = laine?.description ?? "";

    preparerPhoto("Laine", laine?.photo);

    // Ouvre le popup au début du formulaire.
    popup.showModal();
    popup.scrollTop = 0;
}

// Ferme la fenetre d'ajout
function fermerLaine() {
    document.getElementById("popupLaine").close();
}

// ========================================
// GESTION DE LA CAMÉRA
// ========================================

// Mémorise la caméra et la photo
let fluxCamera = null;
let photoActuelle = null;

// Ces compteurs empêchent une ancienne demande de remplacer la photo en cours.
let demandeCamera = 0;
let demandePhoto = 0;

// Active la caméra seulement à la demande, sans microphone.
async function ouvrirCamera() {
    fermerCamera();
    const numero = demandeCamera;
    const bouton = document.getElementById("btnCamera");
    bouton.disabled = true;

    try {
        const flux = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: "environment" } },
            audio: false
        });

        // Si la fenêtre a été fermée entre-temps, coupe ce flux immédiatement.
        if (numero !== demandeCamera || !document.getElementById("popup" + ciblePhoto).open) {
            flux.getTracks().forEach(piste => piste.stop());
            return;
        }

        fluxCamera = flux;
        const camera = document.getElementById("camera");
        camera.srcObject = flux;
        camera.hidden = false;
        document.getElementById("controleCamera").hidden = false;
    } catch (erreur) {
        if (numero !== demandeCamera) return;
        fermerCamera();
        alert("Caméra inaccessible. Vérifiez la permission ou choisissez une photo.");
    }
}

// Arrête la caméra, y compris lorsqu'on annule une demande d'accès.
function fermerCamera() {
    demandeCamera++;
    if (fluxCamera) {
        fluxCamera.getTracks().forEach(piste => piste.stop());
        fluxCamera = null;
    }
    const camera = document.getElementById("camera");
    camera.srcObject = null;
    camera.hidden = true;
    document.getElementById("controleCamera").hidden = true;
    document.getElementById("btnCamera").disabled = false;
}

// Le même module passe du formulaire Laine au formulaire Création.
let ciblePhoto = "Laine";

function attendrePhoto(enCours) {
    document.getElementById("btnSauver" + ciblePhoto).disabled = enCours;
}

function effacerPhoto() {
    demandePhoto++;
    fermerCamera();
    attendrePhoto(false);
    photoActuelle = null;
    document.getElementById("photoLaine").value = "";
    const image = document.getElementById("apercuPhoto");
    image.hidden = true;
    image.removeAttribute("src");
    document.getElementById("retirerPhoto").hidden = true;
}

function preparerPhoto(cible, photo) {
    ciblePhoto = cible;
    const zone = document.getElementById("photo" + cible + "Zone");
    zone.appendChild(document.getElementById("modulePhoto"));
    effacerPhoto();
    if (photo) {
        photoActuelle = photo;
        afficherPhoto();
    }
}

// Coupe la caméra même si on ferme la fenêtre avec Échap.
for (const cible of ["Laine", "Creation"]) {
    const fenetre = document.getElementById("popup" + cible);
    fenetre.addEventListener("close", () => {
        if (ciblePhoto === cible && !fenetre.open) effacerPhoto();
    });
}
window.addEventListener("pagehide", fermerCamera);

// ========================================
// CAPTURE ET APERÇU DES PHOTOS
// ========================================

// Réduit les photos à 800 pixels sur le côté le plus long pour économiser l'espace.
function redimensionnerPhoto(source, largeur, hauteur) {
    const ratio = Math.min(1, 800 / Math.max(largeur, hauteur));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(largeur * ratio));
    canvas.height = Math.max(1, Math.round(hauteur * ratio));
    const contexte = canvas.getContext("2d");
    contexte.fillStyle = "white";
    contexte.fillRect(0, 0, canvas.width, canvas.height);
    contexte.drawImage(source, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.8);
}

// Prend une photo à partir de la vidéo en direct.
function capturerPhoto() {
    const camera = document.getElementById("camera");
    if (!camera.videoWidth || camera.readyState < 2) return;
    demandePhoto++;
    attendrePhoto(false);
    photoActuelle = redimensionnerPhoto(camera, camera.videoWidth, camera.videoHeight);
    afficherPhoto();
    fermerCamera();
}

// Importe une photo depuis le téléphone ou l'ordinateur.
async function chargerPhoto(event) {
    const fichier = event.target.files[0];
    event.target.value = "";
    if (!fichier) return;
    fermerCamera();
    const numero = ++demandePhoto;
    attendrePhoto(true);
    const url = URL.createObjectURL(fichier);

    try {
        const image = new Image();
        image.src = url;
        await image.decode();
        if (numero !== demandePhoto) return;
        photoActuelle = redimensionnerPhoto(image, image.naturalWidth, image.naturalHeight);
        afficherPhoto();
    } catch (erreur) {
        if (numero === demandePhoto) alert("Image illisible. Essayez une photo JPEG ou PNG.");
    } finally {
        // Libère le fichier temporaire, même si la lecture a échoué.
        URL.revokeObjectURL(url);
        if (numero === demandePhoto) attendrePhoto(false);
    }
}

// Montre la photo dans le formulaire.
function afficherPhoto() {
    const apercu = document.getElementById("apercuPhoto");
    apercu.src = photoActuelle;
    apercu.hidden = false;
    document.getElementById("retirerPhoto").hidden = false;
}

// ========================================
// ENREGISTREMENT DES LAINES
// ========================================

async function enregistrerLaine() {

    // Récupère les informations du formulaire
    const marque = document.getElementById("marqueLaine").value.trim();
    const nom = document.getElementById("nomLaine").value.trim();
    const couleur = document.getElementById("couleurLaine").value.trim();
    const description = document.getElementById("descriptionLaine").value.trim();
    const categorie = document.getElementById("categorieLaine").value;
    const poids = document.getElementById("poidsLaine").valueAsNumber;
    const prix = document.getElementById("prixLaine").valueAsNumber;
    const magasin = document.getElementById("magasinLaine").value.trim();

    // Vérifie les champs obligatoires
    if (!marque || !nom || !couleur || categorie === "") {
        alert("Veuillez remplir les champs obligatoires.");
        return;
    }

    // Applique les bornes et les décimales définies dans le HTML.
    for (const champ of document.querySelectorAll('#popupLaine input[type="number"]')) {
        if (!champ.reportValidity()) return;
    }

    // Vérifie le poids et le prix
    if (!Number.isFinite(poids) || poids <= 0 ||
        !Number.isFinite(prix) || prix < 0) {

        alert("Veuillez vérifier le poids et le prix.");
        return;
    }

    // Ignore les majuscules et les espaces inutiles
    const normaliser = texte =>
        texte.trim().replace(/\s+/g, " ").toLowerCase();

    // Vérifie les doublons
    const doublon = laines.some(laine =>
        normaliser(laine.marque) === normaliser(marque) &&
        normaliser(laine.nom) === normaliser(nom) &&
        normaliser(laine.couleur) === normaliser(couleur) &&
        laine !== laineEnEdition
    );

    // Bloque les doublons
    if (doublon) {
        alert("Cette laine existe déjà.");
        return;
    }

    if (laineEnEdition && !laines.includes(laineEnEdition)) return atelierJo.stale();

    // Prépare les informations de la laine
    const nouvelleLaine = {
        id: laineEnEdition?.id ?? crypto.randomUUID(),
        marque: marque,
        nom: nom,
        couleur: couleur,
        description: description,
        categorie: categorie,
        poids: poids,
        prix: prix,
        magasin: magasin,
        photo: photoActuelle,
        prixGramme: prix / poids
    };

    // Prépare la nouvelle liste
    let nouvelleListe;

    if (laineEnEdition) {

        // Remplace la laine existante
        nouvelleListe = laines.map(laine =>
            laine === laineEnEdition ? nouvelleLaine : laine
        );

    } else {

        // Ajoute une nouvelle laine
        nouvelleListe = [...laines, nouvelleLaine];
    }

    // Garde le formulaire ouvert si la sauvegarde échoue.
    if (!await atelierJo.sauver({laines: nouvelleListe})) return;

    // Réinitialise le mode modification
    laineEnEdition = null;

    // Ferme le popup
    fermerLaine();

    // Actualise les cartes
    afficherLaines();
}

// ========================================
// AFFICHAGE DES LAINES
// ========================================

// Affiche les dollars canadiens avec la virgule décimale.
const dollars = new Intl.NumberFormat("fr-CA", {
    style: "currency", currency: "CAD"
});

function afficherLaines() {
    const liste = document.getElementById("listeLaines");
    liste.replaceChildren();

    laines.forEach(laine => {
        const carte = document.createElement("article");
        carte.className = "carte-laine";

        // Affiche la photo quand elle existe.
        if (laine.photo) {
            const image = document.createElement("img");
            image.src = laine.photo;
            image.alt = laine.nom + " — " + laine.couleur;
            image.loading = "lazy";
            carte.appendChild(image);
        }

        // Ajoute le texte sans interpréter les caractères HTML tapés par l'utilisateur.
        const titre = document.createElement("h3");
        titre.textContent = laine.marque + " — " + laine.nom;
        carte.appendChild(titre);

        function ajouterLigne(texte) {
            const ligne = document.createElement("p");
            ligne.textContent = texte;
            carte.appendChild(ligne);
        }

        ajouterLigne(laine.couleur + " · Catégorie " + laine.categorie);
        if (laine.description) ajouterLigne(laine.description);
        ajouterLigne(laine.poids + " g · " + dollars.format(laine.prix));
        const cout = (laine.prix / laine.poids).toLocaleString("fr-CA", {
            minimumFractionDigits: 4, maximumFractionDigits: 4
        });
        ajouterLigne(cout + " $/g");
        if (laine.magasin) ajouterLigne(laine.magasin);

        // Réutilise les mêmes styles de boutons que pour les patrons.
        const modifier = document.createElement("button");
        modifier.className = "btn-modifier";
        modifier.textContent = "Modifier";
        modifier.onclick = () => ouvrirLaine(laine);

        const supprimer = document.createElement("button");
        supprimer.className = "btn-supprimer";
        supprimer.textContent = "Supprimer";
        supprimer.onclick = () => supprimerLaine(laine);

        carte.append(modifier, supprimer);
        liste.appendChild(carte);
    });
}

// Supprime seulement la fiche choisie, après confirmation.
async function supprimerLaine(laine) {
    // Une laine utilisée doit rester disponible pour les calculs.
    const liee = creations.find(c => c.materiaux?.some(m => m.id === laine.id));
    if (liee) {
        alert("Retirez d’abord cette laine de la création « " + liee.nom + " ».");
        return;
    }
    const nom = laine.marque + " — " + laine.nom + " (" + laine.couleur + ")";
    if (!confirm("Supprimer la laine « " + nom + " » ?")) return;
    const nouvelleListe = laines.filter(element => element !== laine);
    if (!await atelierJo.sauver({laines: nouvelleListe})) return;
    afficherLaines();
}

// ========================================
// GESTION DE L'INVENTAIRE
// ========================================

// Recupere les creations enregistrees
let creations = [];

// Memorise la creation en modification
let creationEnEdition = null;

// Ferme la fenetre d'ajout
function fermerCreation() {
    document.getElementById("popupCreation").close();
}

// ========================================
// OUVERTURE D'UNE CRÉATION
// ========================================

function ouvrirCreation(creation = null) {

    // Mémorise la création sélectionnée
    creationEnEdition = creation;

    const popup = document.getElementById("popupCreation");

    // Change le titre
    popup.querySelector("h2").textContent =
        creation ? "Modifier la création" : "Ajouter une création";

    // Charge les patrons
    const selection = document.getElementById("patronCreation");

    selection.innerHTML = "";

    selection.appendChild(new Option("Sans patron", ""));

    patrons.forEach(patron => {
        selection.appendChild(new Option(patron.titre, patron.id));
    });

    // Remplit les informations enregistrées
    document.getElementById("nomCreation").value = creation?.nom ?? "";
    selection.value = creation?.patron ?? "";
    afficherDocumentsCreation();
    preparerPhoto("Creation", creation?.photo);

    document.getElementById("outilCreation").value = creation?.outil ?? "";
    document.getElementById("tailleCreation").value = creation?.taille ?? "";
    document.getElementById("tauxCreation").value = creation?.taux ?? "";
    document.getElementById("prixCreation").value = creation?.prix ?? "";
    document.getElementById("quantiteCreation").value = creation?.quantite ?? "";

    // Recharge le prix de vente en boutique
    zone("prixBoutique").value =
        creation?.prixBoutique ?? "";

    // Recharge les informations du calculateur
    document.getElementById("modeCalcul").value =
        creation?.modeCalcul ?? "unite";

    document.getElementById("piecesLot").value =
        creation?.piecesLot ?? "";

    document.getElementById("autresCouts").value =
        creation?.autresCouts ?? "";

    document.getElementById("margeCreation").value = creation?.marge ?? "";

    // ========================================
    // APPLICATION DES TARIFS PAR DÉFAUT
    // ========================================

    // Applique les paramètres seulement lorsqu'on
    // ajoute une nouvelle création
    if (!creation) {

        // Tarif horaire
        zone("tauxCreation").value =
            tarifsJo.taux ?? "";

        // Marge de profit
        zone("margeCreation").value =
            tarifsJo.marge ?? "";

    }

    // Réinitialise les lignes de laine
    const liste = document.getElementById("lignesLaine");

    liste.replaceChildren();

    // Recharge les laines enregistrées
    creation?.materiaux?.forEach(materiau => {

        ajouterLigneLaine(materiau);
    });

    // Recharge le chronomètre
    seances = [...(creation?.seances ?? [])];
    debutChrono = creation?.debutChrono ?? null;

    // Actualise les calculs
    calculerLaines();
    actualiserBoutonsChrono();

    // Ouvre la fenêtre
    popup.showModal();
    popup.scrollTop = 0;
}

// ========================================
// DÉSACTIVER LA ROULETTE SUR LES NOMBRES
// ========================================

// Empêche la modification accidentelle des nombres
document.addEventListener("wheel", function (event) {

    // Verifie si on survole un champ numerique actif
    if (event.target.matches('input[type="number"]:focus')
        && !event.ctrlKey) {

        // Empêche le défilement de la page
        event.preventDefault();
    }
}, { passive: false });

// ========================================
// PLACEHOLDERS DES CHAMPS
// ========================================

const placeholders = {

    // Page Patrons
    titrePatron: "Ex. petite tortue",
    notesPatron: "Ajouter des notes sur le patron...",

    // Page Laine
    marqueLaine: "Ex. Bernat",
    nomLaine: "Ex. Blanket",
    couleurLaine: "Ex. rose pâle",
    descriptionLaine: "Description de la laine...",
    categorieLaine: "Ex. 6",
    poidsLaine: "Ex. 300",
    prixLaine: "Ex. 12.99",
    magasinLaine: "Ex. Michaels",

    // Page Inventaire
    nomCreation: "Ex. Tortue verte",
    tailleCreation: "Ex. 4.5 mm",
    tauxCreation: "Ex. 15.00",
    prixCreation: "Ex. 35.00",
    quantiteCreation: "Ex. 5"
};

// Applique les placeholders automatiquement
Object.entries(placeholders).forEach(([id, texte]) => {

    // Recherche le champ correspondant
    const champ = document.getElementById(id);

    // Ajoute l’exemple si le champ existe
    if (champ) {
        champ.placeholder = texte;
    }
});

// ========================================
// AJOUT DES LAINES DANS L'INVENTAIRE
// ========================================

function ajouterLigneLaine(materiau = null) {
    const liste = document.getElementById("lignesLaine");
    const utilisees = Array.from(liste.querySelectorAll("select"), champ => champ.value);
    const disponible = laines.find(l => !utilisees.includes(l.id));
    if (!materiau && !disponible) {
        alert(laines.length ? "Toutes les laines sont déjà sélectionnées." : "Enregistrez d’abord une laine.");
        return;
    }

    const ligne = document.createElement("div");
    ligne.className = "ligne-laine";
    const choix = document.createElement("select");
    choix.setAttribute("aria-label", "Laine utilisée");
    laines.forEach(l => choix.appendChild(new Option(
        [l.marque, l.nom, l.couleur].join(" – "), l.id
    )));
    // Signale les anciennes références manquantes sans les retirer en silence.
    if (materiau && !laines.some(l => l.id === materiau.id)) {
        choix.appendChild(new Option("Laine introuvable – à remplacer", ""));
    }
    choix.value = materiau ? materiau.id : disponible.id;
    if (choix.selectedIndex < 0) choix.value = "";

    const grammes = document.createElement("input");
    grammes.type = "number";
    grammes.min = grammes.step = "0.01";
    grammes.required = true;
    grammes.setAttribute("aria-label", "Grammes utilisés");
    grammes.placeholder = "Grammes";
    grammes.value = materiau?.grammes ?? "";

    const cout = document.createElement("span");
    cout.className = "cout-laine";
    const retirer = boutonAction("×", "retirer-laine", () => {
        ligne.remove();
        calculerLaines();
    });
    retirer.setAttribute("aria-label", "Retirer cette laine");
    choix.onchange = grammes.oninput = calculerLaines;
    ligne.append(choix, grammes, cout, retirer);
    liste.appendChild(ligne);
    if (!materiau) calculerLaines();
}

let coutLaineActuel = 0;
let erreurLaine = "";

// Le poids indiqué ici sert seulement à calculer le coût de la création.
function calculerLaines() {
    let poids = 0;
    coutLaineActuel = 0;
    erreurLaine = "";
    const lignes = Array.from(document.querySelectorAll(".ligne-laine"));
    const selections = lignes.map(l => l.querySelector("select").value);
    for (const ligne of lignes) {
        const choix = ligne.querySelector("select");
        for (const option of choix.options) {
            option.disabled = option.value !== choix.value && selections.includes(option.value);
        }
        const laine = laines.find(l => l.id === choix.value);
        const champ = ligne.querySelector("input");
        const grammes = champ.valueAsNumber;
        const tarif = Number(laine?.prixGramme ?? (laine?.prix / laine?.poids));
        let cout = 0;
        if (!laine || !Number.isFinite(tarif) || tarif < 0) {
            erreurLaine = "Vérifiez la laine sélectionnée et son prix.";
        } else if (!champ.validity.valid || !(grammes > 0)) {
            erreurLaine = "Indiquez les grammes utilisés pour chaque laine.";
        } else {
            cout = grammes * tarif;
            poids += grammes;
            coutLaineActuel += cout;
        }
        ligne.querySelector(".cout-laine").textContent = dollars.format(cout);
    }
    if (new Set(selections).size !== lignes.length) erreurLaine = "Une laine est sélectionnée deux fois.";
    document.getElementById("totalLaine").textContent =
        "Total : " + poids.toLocaleString("fr-CA") + " g — " + dollars.format(coutLaineActuel);
    actualiserPrix();
    return coutLaineActuel;
}

// ========================================
// SAUVEGARDE DES CRÉATIONS
// ========================================
let seances = [];
let debutChrono = null;
let intervalleChrono = null;

function valeur(id) {
    return document.getElementById(id).value;
}

async function memoriserCreation(fiche) {
    if (creationEnEdition && !creations.includes(creationEnEdition)) return atelierJo.stale();
    if (fiche.patron && !patrons.some(p => p.id === fiche.patron)) return atelierJo.stale();
    if (fiche.materiaux?.some(m => m.id && !laines.some(l => l.id === m.id))) return atelierJo.stale();
    const liste = creationEnEdition
        ? creations.map(c => c.id === fiche.id ? fiche : c)
        : [...creations, fiche];
    if (!await atelierJo.sauver({creations: liste})) return false;
    creationEnEdition = fiche;
    afficherCreations();
    return true;
}

// Une création garde son identifiant, sa photo et son propre tarif.
async function enregistrerCreation(fermer = true, terminee = creationEnEdition?.terminee ?? false, chrono = false) {
    const nom = valeur("nomCreation").trim();
    const normaliser = texte => texte.trim().replace(/\s+/g, " ").toLowerCase();
    calculerLaines();
    const doublon = creations.some(c =>
        c.id !== creationEnEdition?.id && normaliser(c.nom) === normaliser(nom)
    );
    let erreur = erreurPrix();
    if (document.getElementById("btnSauverCreation").disabled) erreur = "Attendez la fin du chargement de la photo.";
    if (doublon) erreur = "Cette création existe déjà.";
    if (!nom) erreur = "Entrez un nom pour la création.";
    if (erreur && chrono && creationEnEdition) {
        // Pendant la saisie, une erreur de prix ne doit jamais bloquer Pause.
        const ok = await memoriserCreation({ ...creationEnEdition, seances: [...seances], debutChrono });
        if (ok) alert("Temps sauvegardé. Pour enregistrer les autres modifications, corrigez ce point. " + erreur);
        return ok;
    }
    if (erreur) {
        alert(erreur);
        return false;
    }

    const materiaux = Array.from(document.querySelectorAll(".ligne-laine"), ligne => ({
        id: ligne.querySelector("select").value,
        grammes: ligne.querySelector("input").value
    }));

    const fiche = {
        ...creationEnEdition,
        id: creationEnEdition?.id ?? crypto.randomUUID(),
        nom, photo: photoActuelle, materiaux, coutLaine: coutLaineActuel,
        patron: valeur("patronCreation"),
        outil: valeur("outilCreation"),
        taille: valeur("tailleCreation"),
        taux: valeur("tauxCreation"),
        prix: valeur("prixCreation"),
        // Prix de vente en boutique
        prixBoutique: valeur("prixBoutique"),
        quantite: valeur("quantiteCreation"),
        modeCalcul: valeur("modeCalcul"),
        piecesLot: valeur("piecesLot"),
        autresCouts: valeur("autresCouts"),
        commission: String(COMMISSION_BOUTIQUE),
        marge: valeur("margeCreation"),
        seances: [...seances], debutChrono, terminee
    };
    if (!await memoriserCreation(fiche)) return false;
    if (fermer) fermerCreation();
    return true;
}

// Sur une fiche existante, le chrono peut toujours être mis en pause,
// même si un autre champ du formulaire est en cours de modification.
// Sauvegarde le temps sans modifier le statut
// de la création
function enregistrerTemps() {

    return enregistrerCreation(
        false,
        creationEnEdition?.terminee ?? false,
        true
    );
}

async function supprimerCreation(creation) {

    // Vérifie si la création possède une vente active
    if (ventes.some(v =>
        !v.annulee &&
        v.lignes.some(l => l.id === creation.id)
    )) {

        alert(
            "Cette création est liée à une vente. " +
            "Mets son stock à zéro pour la retirer de la vente."
        );

        return;
    }

    const avertissement = creation.debutChrono != null ? "Le chronomètre est en marche. " : "";
    if (!confirm(avertissement + "Supprimer « " + creation.nom + " », sa photo et toutes ses séances ?")) return;
    const liste = creations.filter(c => c.id !== creation.id);
    if (!await atelierJo.sauver({creations: liste})) return;
    if (creationEnEdition?.id === creation.id) {
        clearInterval(intervalleChrono);
        creationEnEdition = null;
        debutChrono = null;
        seances = [];
    }
    afficherCreations();
}

function afficherCreations() {
    const liste = document.getElementById("listeCreations");
    liste.replaceChildren();
    for (const creation of creations) {
        const carte = document.createElement("article");
        carte.className = "carte-patron carte-creation";
        if (creation.photo) {
            const image = document.createElement("img");
            image.src = creation.photo;
            image.alt = creation.nom;
            image.loading = "lazy";
            carte.append(image);
        }
        const titre = document.createElement("h3");
        titre.textContent = creation.nom;
        const statut = document.createElement("p");
        if (creation.terminee) statut.textContent = "✓ Terminée";
        else if (creation.debutChrono != null) statut.textContent = "▶ En fabrication";
        else if (creation.seances?.length) statut.textContent = "Ⅱ En pause";
        else statut.textContent = "Non commencée";
        carte.append(titre, statut);

        const infos = [];
        if (creation.prix != null && creation.prix !== "") infos.push((creation.prixBoutique ? "Marché / Facebook " : "") + dollars.format(creation.prix));
        if (creation.prixBoutique) infos.push("Boutique " + dollars.format(creation.prixBoutique));
        if (creation.quantite != null && creation.quantite !== "") infos.push("Stock : " + creation.quantite);
        if (infos.length) {
            const detail = document.createElement("p");
            detail.textContent = infos.join(" · ");
            carte.append(detail);
        }
        carte.append(
            boutonAction("Ouvrir", "btn-modifier", () => ouvrirCreation(creation)),
            boutonAction("Supprimer", "btn-supprimer", () => supprimerCreation(creation))
        );
        liste.append(carte);
    }
}

// ========================================
// CHRONOMÈTRE ET TEMPS CUMULÉ
// ========================================
function calculerTempsTotal() {
    // On additionne les millisecondes avant de convertir le total en secondes.
    let total = seances.reduce((somme, s) => somme + (s.fin - s.debut), 0);
    if (debutChrono !== null) total += Math.max(0, Date.now() - debutChrono);
    return Math.floor(total / 1000);
}

function formaterTemps(total) {
    const heures = Math.floor(total / 3600);
    const minutes = Math.floor(total / 60) % 60;
    return [heures, minutes, total % 60].map(n => String(n).padStart(2, "0")).join(":");
}

function actualiserChrono() {
    document.getElementById("tempsCumule").textContent = formaterTemps(calculerTempsTotal());
    actualiserPrix();
}

async function demarrerChrono() {
    if (debutChrono !== null || creationEnEdition?.terminee) return;
    const actif = creations.find(c => c.debutChrono != null && c.id !== creationEnEdition?.id);
    if (actif) {
        alert("Mettez d’abord en pause « " + actif.nom + " ».");
        return;
    }
    debutChrono = Date.now();
    if (!await enregistrerTemps()) debutChrono = null;
    actualiserBoutonsChrono();
}

// Si une écriture échoue, le chrono et son journal reprennent leur état précédent.
async function pauseChrono(terminer = false) {
    if (debutChrono === null && !terminer) return;
    const depart = debutChrono;
    const avant = seances;
    const fin = Date.now();
    if (depart !== null && fin > depart) seances = [...avant, { debut: depart, fin }];
    debutChrono = null;
    const succes = await (terminer ? enregistrerCreation(true, true) : enregistrerTemps());
    if (!succes) {
        debutChrono = depart;
        seances = avant;
    }
    actualiserBoutonsChrono();
}

function terminerCreation() {
    if (creationEnEdition?.terminee) {
        if (confirm("Rouvrir cette création ?")) enregistrerCreation(true, false);
    } else if (confirm("Terminer cette création et enregistrer le travail ?")) {
        pauseChrono(true);
    }
}

function actualiserBoutonsChrono() {
    clearInterval(intervalleChrono);
    const actif = debutChrono !== null;
    const terminee = creationEnEdition?.terminee ?? false;
    const depart = document.getElementById("btnDemarrer");
    depart.disabled = actif || terminee;
    depart.textContent = seances.length ? "▶ Reprendre" : "▶ Démarrer";
    document.getElementById("btnPause").disabled = !actif || terminee;
    document.getElementById("btnTerminer").textContent = terminee ? "↩ Rouvrir" : "✓ Terminer";

    // Active le bouton d'ajout manuel des séances
    const ajouter = document.getElementById("ajouterSeance");

    ajouter.disabled = false;
    ajouter.onclick = () => ouvrirSeance();

    document.getElementById("infoChrono").textContent = terminee
        ? "Rouvrez la création pour corriger les séances."
        : actif ? "Le chrono continue même après fermeture. Mettez-le en pause pour corriger les séances."
            : "Chaque action du chrono sauvegarde la fiche. Après une modification manuelle, cliquez sur Enregistrer.";
    if (actif) intervalleChrono = setInterval(actualiserChrono, 1000);
    actualiserChrono();
    afficherJournal();
}

// Fermer la fenêtre arrête seulement le rafraîchissement de l'écran.
document.getElementById("popupCreation").addEventListener("close", () => {
    if (!document.getElementById("popupCreation").open) clearInterval(intervalleChrono);
});

// ========================================
// AJOUT, CORRECTION ET RETRAIT DES SÉANCES
// ========================================
let indexSeance = -1;
const fenetreSeance = document.getElementById("popupSeance");

function afficherJournal() {
    const journal = document.getElementById("journal");
    journal.replaceChildren();
    seances.forEach((s, index) => {
        const ligne = document.createElement("div");
        ligne.className = "seance";
        const heure = document.createElement("span");
        heure.textContent = new Date(s.debut).toLocaleString("fr-CA") + " → " +
            new Date(s.fin).toLocaleString("fr-CA");
        const duree = document.createElement("strong");
        duree.textContent = formaterTemps(Math.floor((s.fin - s.debut) / 1000));
        ligne.append(heure, duree);
        if (debutChrono === null && !creationEnEdition?.terminee) {
            const actions = document.createElement("div");
            actions.append(
                boutonAction("Modifier", "btn-modifier", () => ouvrirSeance(index)),
                boutonAction("Supprimer", "btn-supprimer", () => supprimerSeance(index))
            );
            ligne.append(actions);
        }
        journal.append(ligne);
    });
}

// Un champ datetime-local représente l’heure locale, sans suffixe UTC.
function dateLocale(ms) {
    const date = new Date(ms);
    return new Date(ms - date.getTimezoneOffset() * 60000).toISOString().slice(0, 19);
}

// ========================================
// OUVERTURE D'UNE SÉANCE MANUELLE
// ========================================

function ouvrirSeance(index = -1) {

    // Empêche de modifier une ancienne séance
    // pendant que le chrono fonctionne
    if (index >= 0 && (debutChrono !== null ||
        creationEnEdition?.terminee)) return;

    // Vérifie que la création possède un nom
    if (!valeur("nomCreation").trim()) {

        alert("Veuillez entrer un nom de création.");

        document.getElementById("nomCreation").focus();

        return;
    }

    // Mémorise la séance sélectionnée
    indexSeance = index;

    const s = seances[index];

    // Utilise l'heure actuelle ou le début du chrono
    const finProposee = debutChrono ?? Date.now();

    // Modifie le titre de la fenêtre
    document.getElementById("titreSeance").textContent =
        s ? "Modifier la séance" : "Ajouter une séance";

    // Remplit la date de début
    document.getElementById("debutSeance").value =
        s ? dateLocale(s.debut) : "";

    // Remplit la date de fin
    document.getElementById("finSeance").value =
        dateLocale(s?.fin ?? finProposee);

    // Vérifie les informations
    verifierSeance();

    // Ouvre la fenêtre
    fenetreSeance.showModal();
}

function fermerSeance() {
    fenetreSeance.close();
}

// Conserve les fractions de seconde du chrono si l’heure n’a pas été modifiée.
function lireHeure(id, originale) {
    const texte = valeur(id);
    if (!texte) return NaN;
    const instant = new Date(texte).getTime();
    if (!Number.isFinite(instant)) return NaN;
    if (originale != null && dateLocale(instant) === dateLocale(originale)) return originale;
    return instant;
}

function verifierSeance() {
    const ancienne = seances[indexSeance];
    const debut = lireHeure("debutSeance", ancienne?.debut);
    const fin = lireHeure("finSeance", ancienne?.fin);
    let erreur = "";
    if (!Number.isFinite(debut) || !Number.isFinite(fin)) erreur = "Complétez les deux dates et heures.";
    else if (fin <= debut) erreur = "La fin doit être après le début.";
    else if (fin > Date.now()) erreur = "La séance ne peut pas se terminer dans le futur.";
    // Empêche une séance de chevaucher le chrono actif
    else if (debutChrono !== null && fin > debutChrono) {

        erreur = "Cette séance chevauche le chronomètre en marche.";
    }
    else if (seances.some((s, i) => i !== indexSeance && debut < s.fin && fin > s.debut)) {
        erreur = "Cette période chevauche une autre séance.";
    }
    const info = document.getElementById("dureeSeance");
    info.textContent = erreur || "Durée : " + formaterTemps(Math.floor((fin - debut) / 1000));
    info.className = erreur ? "avertissement" : "";
    return erreur ? null : { debut, fin };
}

for (const id of ["debutSeance", "finSeance"]) {
    document.getElementById(id).addEventListener("input", verifierSeance);
}

async function remplacerSeances(liste) {
    const avant = seances;
    seances = liste.sort((a, b) => a.debut - b.debut);
    const ok = await enregistrerTemps();
    if (!ok) seances = avant;
    actualiserBoutonsChrono();
    return ok;
}

// ========================================
// ENREGISTREMENT D'UNE SÉANCE
// ========================================

async function enregistrerSeance() {

    // Vérifie les dates et les heures
    const s = verifierSeance();

    // Arrête si les informations sont invalides
    if (!s) return;

    // Protège les séances existantes
    if (indexSeance >= 0 && (debutChrono !== null ||
        creationEnEdition?.terminee)) return;

    // Copie les séances existantes
    const liste = [...seances];

    // Ajoute ou modifie une séance
    if (indexSeance < 0) {
        liste.push(s);
    } else {
        liste[indexSeance] = s;
    }

    // Sauvegarde et ferme la fenêtre
    if (await remplacerSeances(liste)) {
        fermerSeance();
    }
}

function supprimerSeance(index) {
    if (debutChrono !== null || creationEnEdition?.terminee) return;
    if (!confirm("Supprimer uniquement cette séance et recalculer le temps ?")) return;
    remplacerSeances(seances.filter((s, i) => i !== index));
}

// ========================================
// TARIF HORAIRE ET PRIX DE VENTE PAR UNITÉ
// ========================================
// Le lieu de vente détermine la commission, même pour une ancienne fiche.
// Les montants sont en cents. On arrondit une seule fois par vente.
const COMMISSION_BOUTIQUE = 30;
function partBoutique(montant) {
    return Math.round(montant * COMMISSION_BOUTIQUE / 100);
}

let prixSuggere = null;

// Prix suggéré sans commission
let prixMarcheSuggere = null;

// Champs qui déclenchent un nouveau calcul
const champsPrix = [
    "modeCalcul",
    "piecesLot",
    "tauxCreation",
    "autresCouts",
    "margeCreation",
    "prixCreation",
    "prixBoutique",
    "quantiteCreation"
];

function erreurPrix() {

    // Vérifie qu'un prix habituel existe
    // lorsqu'un prix boutique est indiqué
    if (valeur("prixBoutique") &&
        !(Number(valeur("prixCreation")) > 0)) {

        return "Entre aussi le prix habituel.";
    }

    if (erreurLaine) return erreurLaine;
    const lot = valeur("modeCalcul") === "lot";
    if (lot && !valeur("piecesLot")) return "Entrez le nombre de pièces du lot.";
    for (const id of champsPrix) {
        if (id === "piecesLot" && !lot) continue;
        if (!document.getElementById(id).validity.valid) {
            const nom = document.querySelector('label[for="' + id + '"]').textContent.trim();
            return "Valeur à vérifier : " + nom;
        }
    }
    return "";
}

function cents(montant) {
    return Math.round(montant * 100 + 1e-8);
}

// Le stock ne change jamais le prix. Seul le nombre de pièces du lot
// répartit les frais et le temps de fabrication entre les articles.
function calculerPrix(totalSecondes, coutLaine, autres, pieces, taux, commission, marge) {
    const secondes = totalSecondes / pieces;
    const travail = secondes / 3600 * taux;
    const materiaux = (coutLaine + autres) / pieces;

    // Les deux pourcentages portent sur le prix payé par le client.
    // On arrondit le prix conseillé au cent supérieur, une seule fois.
    const partDisponible = 1 - (commission + marge) / 100;
    // Si les deux montants affichés sont arrondis vers le haut, on les couvre aussi.
    const base = Math.max((materiaux + travail) * 100, cents(materiaux) + cents(travail));
    // Avec une marge de 70 % ou plus, seule la suggestion directe est possible.
    const prix = partDisponible > 0 ? Math.ceil(base / partDisponible - 1e-8) / 100 : null;
    return { secondes, travail, materiaux, prix };
}

function actualiserPrix() {
    const lot = valeur("modeCalcul") === "lot";
    document.getElementById("zoneLot").hidden = !lot;
    const bilan = document.getElementById("bilanCreation");
    const bouton = document.getElementById("btnPrixSuggere");
    const unique = document.getElementById("btnPrixUnique");
    unique.disabled = true;
    const erreur = erreurPrix();
    if (erreur) {
        bilan.textContent = erreur;
        prixMarcheSuggere = null;
        prixSuggere = null;
        bouton.disabled = true;
        return;
    }

    const pieces = lot ? Number(valeur("piecesLot")) : 1;
    const taux = Number(valeur("tauxCreation"));
    const autres = Number(valeur("autresCouts"));
    const commission = COMMISSION_BOUTIQUE;
    const marge = Number(valeur("margeCreation"));
    const temps = calculerTempsTotal();
    const calcul = calculerPrix(temps, coutLaineActuel, autres, pieces, taux, commission, marge);
    prixSuggere = calcul.prix;
    prixMarcheSuggere = calculerPrix(temps, coutLaineActuel, autres, pieces, taux, 0, marge).prix;
    bouton.disabled = !(prixSuggere > 0);
    unique.disabled = !(Number(valeur("prixCreation")) > 0 || prixMarcheSuggere > 0);
    bilan.replaceChildren();

    // Les montants affichés et soustraits ici sont arrondis au cent.
    const argent = montant => dollars.format(montant / 100);
    const travail = cents(calcul.travail);
    const depenses = cents(calcul.materiaux);

    function resultat(nom, texte, classe = "") {
        const ligne = document.createElement("div");
        ligne.className = "ligne-prix " + classe;
        const etiquette = document.createElement("span");
        etiquette.textContent = nom;
        const montant = document.createElement("strong");
        montant.textContent = texte;
        ligne.append(etiquette, montant);
        bilan.append(ligne);
    }

    resultat("Laine / unité", dollars.format(coutLaineActuel / pieces));
    resultat("Autres coûts / unité", dollars.format(autres / pieces));
    resultat("Total des dépenses / unité", argent(depenses));
    resultat("Temps / unité", formaterTemps(Math.round(calcul.secondes)));
    resultat("Travail facturé à " + dollars.format(taux) + "/h", argent(travail));
    if (temps > 0 && !taux) {
        resultat("Tarif horaire vide ou nul", "Temps non facturé", "alerte-tarif");
    }
    resultat("Prix habituel suggéré", dollars.format(prixMarcheSuggere), "prix-suggere");

    // Sans prix en boutique, le même prix sert aux deux calculs.
    const habituel = valeur("prixCreation");
    const direct = cents(Number(habituel || prixMarcheSuggere));
    const prixSpecial = valeur("prixBoutique");
    const boutique = prixSpecial ? cents(Number(prixSpecial)) : direct;
    const frais = partBoutique(boutique);

    function gain(titre, montant) {
        resultat(titre, argent(montant), montant >= 0 ? "profit-positif" : "profit-negatif");
    }

    resultat("Marché et Facebook", argent(direct), "lieu-prix");
    resultat("Commission · 0 %", argent(0));
    gain("Pour Jo après dépenses", direct - depenses);

    resultat(prixSpecial ? "Boutique · prix personnalisé" : "Boutique · même prix",
        argent(boutique), "lieu-prix");
    resultat("Part de la boutique · 30 %", argent(frais));
    resultat("Part de Jo · 70 %", argent(boutique - frais));
    gain("Pour Jo après dépenses", boutique - frais - depenses);

    // Cette option ne modifie aucun prix tant que Jo ne la sélectionne pas.
    if (prixSuggere === null) {
        resultat("Option boutique", "Marge de 70 % ou plus impossible avec la commission.", "option-prix");
    } else if (prixSuggere > 0 && cents(prixSuggere) !== boutique) {
        const ajuste = cents(prixSuggere);
        resultat("Prix boutique suggéré · facultatif", argent(ajuste), "option-prix");
        resultat("Pour Jo à ce prix après commission et dépenses",
            argent(ajuste - partBoutique(ajuste) - depenses), "detail-option");
    }
}

function personnaliserPrix() {
    const champ = document.getElementById("prixCreation");
    champ.scrollIntoView({ block: "center" });
    champ.focus();
    champ.select();
}

function appliquerPrixSuggere(deuxPrix) {
    actualiserPrix();
    if (prixMarcheSuggere === null) return;
    if (deuxPrix) {
        if (!(prixSuggere > 0)) return;
        zone("prixCreation").value = prixMarcheSuggere.toFixed(2);
        zone("prixBoutique").value = prixSuggere.toFixed(2);
    } else {
        if (!(Number(valeur("prixCreation")) > 0)) {
            if (!(prixMarcheSuggere > 0)) return;
            zone("prixCreation").value = prixMarcheSuggere.toFixed(2);
        }
        zone("prixBoutique").value = "";
    }
    actualiserPrix();
}

for (const id of champsPrix) {
    document.getElementById(id).addEventListener("input", actualiserPrix);
}

// Recharge les fiches une fois tous les éléments du site initialisés.
afficherPatrons();
afficherLaines();
afficherCreations();

// ========================================
// GESTION DES VENTES
// ========================================

// Clé de sauvegarde des ventes
const cleVentes = "jo.ventes.v1";

// Récupère les ventes enregistrées
let ventes = [];

// Raccourci pour récupérer un élément HTML
const zone = id => document.getElementById(id);

// Convertit les cents en dollars canadiens
const argentVente = n => dollars.format(n / 100);

// Mémorise les articles du panier
let panier = [];

// Ferme la fenêtre de vente
function fermerVente() {
    zone("popupVente").close();
}

// ========================================
// OUVERTURE D'UNE NOUVELLE VENTE
// ========================================

function ouvrirVente() {

    // ========================================
    // RÉINITIALISATION DU FORMULAIRE DE VENTE
    // ========================================

    // Vide le panier
    panier = [];

    // Supprime les anciennes lignes
    zone("panierVente").replaceChildren();

    // Réinitialise le type de vente
    zone("typeVente").value = "Marché";

    // Réinitialise le paiement
    zone("paiementVente").value = "Comptant";

    // Réinitialise les informations du client
    zone("clientVente").value = "";
    zone("courrielVente").value = "";

    // Réinitialise les ajustements du prix
    zone("rabaisVente").value = "";
    zone("livraisonVente").value = "";

    // Parcourt les créations de l'inventaire
    for (const c of creations) {

        // Ignore les articles sans stock ou sans prix
        if (!(Number(c.quantite) > 0 &&
            Number(c.prix) > 0)) continue;

        // Crée une ligne pour chaque article
        const ligne = document.createElement("label");

        const info = document.createElement("span");
        ligne.append(info);

        // Crée le champ de quantité
        const champ = document.createElement("input");

        champ.type = "number";
        champ.min = "1";
        champ.max = c.quantite;
        champ.step = "1";
        champ.placeholder = "Qté";

        // Recalcule le total lors d'un changement
        champ.oninput = totalPanier;

        // Ajoute le champ à la ligne
        ligne.append(champ);

        // Ajoute la ligne au panier
        zone("panierVente").append(ligne);

        // Mémorise la création et son champ
        panier.push({ c, champ, info });
    }

    // Vérifie si des articles sont disponibles
    if (!panier.length) {

        alert("Ajoutez un prix et du stock dans Inventaire.");

        return;
    }

    // Calcule le total initial
    totalPanier();

    // Ouvre la fenêtre
    zone("popupVente").showModal();

    // Remonte automatiquement au début du formulaire
    zone("popupVente").scrollTop = 0;
}

// ========================================
// CALCUL AUTOMATIQUE DU PANIER
// ========================================

function totalPanier() {

    // Liste des articles sélectionnés
    const lignes = [];

    // Initialise les montants
    let total = 0;
    let frais = 0;
    let profit = 0;

    // Vérifie si la vente est en boutique
    const boutique =
        valeur("typeVente") === "Boutique";

    zone("aideVente").textContent = boutique
        ? "La boutique reçoit 30 % du prix des articles avant rabais, hors livraison."
        : "Vente directe · Jo garde 100 % du prix des articles avant ses dépenses.";

    // Désactive le bouton au départ
    const bouton = zone("validerVente");

    bouton.disabled = true;

    // Actualise les prix sans perdre les quantités.
    for (const article of panier) {
        const c = article.c;
        const prix = boutique && c.prixBoutique ? c.prixBoutique : c.prix;
        article.prix = cents(Number(prix));
        article.info.textContent = c.nom + " · " + argentVente(article.prix) + " · Stock " + c.quantite;
    }

    for (const { c, champ, prix } of panier) {
        // Vérifie que la quantité est valide
        if (!champ.validity.valid) {

            zone("totalVente").textContent =
                "Vérifie la quantité de " + c.nom;

            return;
        }

        // Récupère la quantité
        const q = Number(champ.value);

        // Ignore les articles non sélectionnés
        if (!q) continue;

        // Prix total de cet article
        const montant = prix * q;

        // Vérifie si la création provient d'un lot
        const pieces = c.modeCalcul === "lot"
            ? Number(c.piecesLot)
            : 1;

        // Seules les dépenses réelles sont retirées du prix.
        const depenses = cents((Number(c.coutLaine || 0) +
            Number(c.autresCouts || 0)) / pieces);

        // Enregistre les informations de l'article
        lignes.push({
            id: c.id,
            nom: c.nom,
            q: q,
            prix: prix
        });

        // Additionne les montants
        total += montant;

        profit += montant - q * depenses;
    }

    // ========================================
    // CALCUL DU RABAIS ET DE LA LIVRAISON
    // ========================================

    // Conserve le montant avant les ajustements
    const sousTotal = total;

    // Récupère le rabais en cents
    const rabais = cents(
        Number(valeur("rabaisVente"))
    );

    // Récupère la livraison en cents
    const livraison = cents(
        Number(valeur("livraisonVente"))
    );

    // Vérifie les montants
    if (!zone("rabaisVente").validity.valid ||
        !zone("livraisonVente").validity.valid ||
        rabais > sousTotal) {

        zone("totalVente").textContent =
            "Vérifie le rabais et la livraison.";

        return;
    }

    // Calcule le montant final de la facture
    total = sousTotal - rabais + livraison;

    // La livraison est refacturée au coût. Le rabais réduit le gain de Jo.
    frais = boutique ? partBoutique(sousTotal) : 0;
    profit -= rabais + frais;

    // Active le bouton si le panier contient un article
    bouton.disabled = !lignes.length;

    // Affiche les résultats
    zone("totalVente").textContent =
        "À payer  " + argentVente(total) +
        (boutique ? "\nCommission boutique · 30 %  " : "\nCommission · 0 %  ") + argentVente(frais) +
        "\nPour Jo, salaire inclus  " + argentVente(profit);

    // Retourne toutes les informations du panier
    return {
        lignes,
        total,
        frais,
        profit,
        sousTotal,
        rabais,
        livraison
    };
}

// ========================================
// MISE À JOUR DU STOCK
// ========================================

async function sauverVente(liste, lignes, sens) {

    // Prépare le nouvel inventaire
    const stock = creations.map(c => {

        // Recherche la création dans la transaction
        const ligne = lignes.find(l => l.id === c.id);

        // Modifie uniquement les articles concernés
        return ligne ? {

            ...c,

            // -1 pour vendre
            // +1 pour remettre en stock
            quantite: String(
                Number(c.quantite) + sens * ligne.q
            )

        } : c;

    });

    if (lignes.some(l => !creations.some(c => c.id === l.id)) ||
        stock.some(c => Number(c.quantite) < 0)) return atelierJo.stale();
    // Un seul enregistrement pour la vente et le stock.
    if (!await atelierJo.sauver({ventes:liste, creations:stock})) return false;
    return true;
}

// ========================================
// ENREGISTREMENT D'UNE VENTE
// ========================================

async function enregistrerVente() {

    // Empêche une deuxième sauvegarde après fermeture
    if (!zone("popupVente").open) return;

    // Vérifie le format du courriel si un courriel est entré
    if (!zone("courrielVente").reportValidity()) {
        return;
    }

    // Récupère le contenu du panier
    const ticket = totalPanier();

    // Vérifie que le panier contient des articles
    if (!ticket?.lignes.length) return;

    if (panier.some(a => Number(a.champ.value) && !creations.includes(a.c))) {
        alert("Le stock ou le prix a changé. Rouvre la vente et vérifie les quantités.");
        return;
    }
    // Crée la transaction
    const vente = {

        // Récupère les calculs du panier
        ...ticket,
        salaireInclus: true,

        // Génère le numéro de facture
        numero: ventes.reduce((max,v) => Math.max(max, Number(v.numero)), 0) + 1,

        // Date automatique
        date: new Date().toLocaleDateString("fr-CA"),

        // Enregistre uniquement le type de vente
        lieu: valeur("typeVente"),

        // Informations du client
        client: valeur("clientVente").trim(),
        courriel: valeur("courrielVente").trim(),


        // Méthode de paiement
        paiement: valeur("paiementVente")
    };

    // Sauvegarde et retire les articles du stock
    if (await sauverVente([vente, ...ventes], vente.lignes, -1)) {

        fermerVente();
    }
}

// ========================================
// ANNULATION D'UNE VENTE
// ========================================

async function annulerVente(v) {

    // Empêche d'annuler deux fois la même vente
    if (v.annulee || !ventes.includes(v)) return;

    // Demande confirmation
    if (!confirm(
        "Annuler la vente nº " + v.numero +
        " et remettre les articles en stock ?"
    )) return;

    // Marque la transaction comme annulée
    const liste = ventes.map(x =>

        x === v

            ? { ...x, annulee: true }

            : x
    );

    // Remet les articles en inventaire
    await sauverVente(liste, v.lignes, 1);
}

// ========================================
// CRÉATION DES CARTES DE VENTE
// ========================================

function carteVente(v) {

    // Crée la carte
    const carte = document.createElement("article");

    carte.className = "carte-patron ticketJo";

    // Génère un numéro de facture professionnel
    // Exemple : JO-2026-0001
    const numero =
        "JO-" +
        v.date.slice(0, 4) +
        "-" +
        String(v.numero).padStart(4, "0");

    // Prépare la liste des articles vendus
    const articles = v.lignes.map(l =>
        l.q + " × " + l.nom
    ).join(" · ");

    // Fonction pour ajouter une ligne à la carte
    function ligne(classe, texte) {

        const element = document.createElement("div");

        element.className = classe;

        element.textContent = texte;

        carte.append(element);
    }

    // Numéro de facture
    ligne("refJo", numero);

    // Montant total
    ligne("montantJo", argentVente(v.total));

    // Date et lieu
    ligne("metaJo", v.date + " · " + v.lieu);

    // Affiche le client si disponible
    if (v.client) {
        ligne("metaJo", v.client);
    }

    // Articles achetés
    ligne("articlesJo", articles);

    if (!v.annulee && v.salaireInclus) {
        ligne("revenuJo", "Pour Jo, salaire inclus · " + argentVente(v.profit));
    }

    // Affiche le statut de la transaction
    ligne(
        v.annulee ? "annuleJo" : "payeJo",

        v.annulee
            ? "Annulée"
            : "Payée · " + v.paiement
    );

    // Boutons des ventes actives
    if (!v.annulee) {

        if (v.frais > 0) {
            ligne("fraisJo", (v.versee ? "Commission versée · " : "Commission à verser · ") +
                argentVente(v.frais));
            carte.append(boutonAction(
                v.versee ? "Remettre à verser" : "Marquer comme versée",
                "btn-modifier suiviJo", () => basculerCommission(v)
            ));
        }

        // Ouvre la facture dans un nouvel onglet
        carte.append(

            boutonAction(
                "Voir la facture",
                "btn-modifier",

                () => {

                    window.location.href = "facture.html?id=" + encodeURIComponent(v.numero);
                }
            )
        );

        // Bouton pour annuler la transaction
        carte.append(

            boutonAction(
                "Annuler la vente",
                "btn-supprimer",
                () => annulerVente(v)
            )
        );
    }

    // Retourne la carte terminée
    return carte;
}

// ========================================
// AFFICHAGE DE L'HISTORIQUE DES VENTES
// ========================================

function afficherVentes() {

    // Récupère les zones d'affichage
    const historique = zone("historiqueVentes");
    const totaux = zone("totauxVentes");

    // Vide les anciens résultats
    historique.replaceChildren();
    totaux.replaceChildren();

    afficherCommissions();
    // Prépare les statistiques
    const groupes = new Map();

    // Parcourt les transactions
    for (const v of ventes) {

        // Affiche la nouvelle carte
        historique.append(carteVente(v));

        // Ignore les ventes annulées dans les statistiques
        if (v.annulee) continue;

        // Regroupe les transactions par journée et lieu
        const titre = v.date + " · " + v.lieu;

        const cle = titre.toLowerCase();

        // Initialise les statistiques
        const g = groupes.get(cle) || {

            titre: titre,
            total: 0,
            profit: 0,
            Comptant: 0,
            Virement: 0,
            Carte: 0
        };

        // Additionne les méthodes de paiement
        g[v.paiement] += v.total;

        // Additionne les revenus et profits
        g.total += v.total;
        if (v.salaireInclus) {
            g.profit += v.profit;
            g.avecSalaire = true;
        } else {
            // Le détail des dépenses au jour de ces ventes n'a pas été conservé.
            g.ancien = true;
        }

        groupes.set(cle, g);
    }

    // Message lorsqu'il n'y a aucune vente
    if (!groupes.size) {

        totaux.textContent = "Aucune vente active.";
    }

    // Affiche les statistiques
    for (const g of groupes.values()) {

        const p = document.createElement("p");

        p.textContent =

            g.titre +

            "\nVentes " + argentVente(g.total) +

            (g.avecSalaire ? " · Pour Jo, salaire inclus " + argentVente(g.profit) : "") +
            (g.ancien ? "\nLe gain pour Jo exclut les anciennes ventes. Le total des ventes les inclut." : "") +

            "\nComptant " + argentVente(g.Comptant) +

            " · Virement " + argentVente(g.Virement) +

            " · Carte " + argentVente(g.Carte);

        totaux.append(p);
    }
}
// Recharge les ventes au démarrage du site
afficherVentes();

// ========================================
// GESTION DES PARAMÈTRES
// ========================================

// cle de sauvegarder des tarifs
const cleTarifs = "jo.tarifs.v1";

// Recupere le formulaire des tarifs
const formTarifs = zone("formTarifs");

// Recupere les tarif enregistres
// Sinon, utilis un objet vide
let tarifsJo = {};

// ========================================
// CHARGEMENT DES TARIFS
// ========================================

// Recharge le tarif horaire
zone("tauxDefaut").value =
    tarifsJo.taux ?? "";

// Recharge la marge de profit
zone("margeDefaut").value =
    tarifsJo.marge ?? "";

// Aperçu automatique des tarifs
function apercuTarifs() {

    // Récupère les champs du formulaire
    const champTaux = zone("tauxDefaut");
    const champMarge = zone("margeDefaut");

    // Récupère la zone du résultat
    const exemple = zone("exempleTarifs");

    // Efface la confirmation précédente
    zone("etatTarifs").textContent = "";

    // Vérifie les champs numériques
    if (!champTaux.validity.valid ||
        !champMarge.validity.valid) {

        exemple.textContent =
            "Vérifie les valeurs saisies.";

        return false;
    }

    // Convertit les valeurs en nombres
    const taux = Number(champTaux.value);

    const marge = Number(champMarge.value);

    const commission = COMMISSION_BOUTIQUE;

    // ========================================
    // EXEMPLE DE FABRICATION
    // ========================================

    // Une heure de fabrication
    const temps = 3600;

    // Dix dollars de laine
    const laine = 10;

    // Aucun autre coût
    const autresCouts = 0;

    // Une seule création
    const quantite = 1;

    // Utilise le calculateur de l'inventaire
    const calcul = calculerPrix(
        temps,
        laine,
        autresCouts,
        quantite,
        taux,
        commission,
        marge
    );

    const marche = calculerPrix(temps, laine, autresCouts, quantite, taux, 0, marge);
    const prix = cents(marche.prix);
    const cout = cents(laine);
    exemple.textContent =
        "Exemple pour 1 h de travail et 10 $ de laine" +
        "\nMême prix partout · " + argentVente(prix) +
        "\nPour Jo au marché et sur Facebook · " + argentVente(prix - cout) +
        "\nPour Jo en boutique · " + argentVente(prix - partBoutique(prix) - cout) +
        (calcul.prix === null ? "\nMarge de 70 % ou plus impossible en boutique."
            : "\nPrix boutique facultatif · " + dollars.format(calcul.prix));

    return true;
}

// Recalcule lorsque les valeur changent
formTarifs.addEventListener("input", apercuTarifs);

// Affiche le calcul au demarage du site
apercuTarifs();

// ========================================
// SAUVEGARDE DES TARIFS PAR DÉFAUT
// ========================================

formTarifs.addEventListener("submit", async event => {

    // Empeche le rechargement de la page
    event.preventDefault();

    // Verifie les informations
    if (!apercuTarifs()) return;

    // Prepare les nauveaux parametres
    const nouveau = {

        taux: valeur("tauxDefaut"),

        marge: valeur("margeDefaut"),

        commission: String(COMMISSION_BOUTIQUE)
    };

    if (!atelierJo.verifierTarifs()) return;
    if (!await atelierJo.sauver({parametres: [nouveau]})) return;

    // Affiche une confirmation 
    zone("etatTarifs").textContent =
        "✓ Tarifs enregistrés";
});
// Suivi manuel, sans transfert bancaire.
async function basculerCommission(v) {
    if (v.annulee || !v.frais || !ventes.includes(v)) return;
    const action = v.versee ? "Remettre à verser" : "Marquer la commission comme versée";
    if (!confirm(action + " · " + argentVente(v.frais) + " ?")) return;
    const liste = ventes.map(x => x === v ? { ...x, versee: !x.versee } : x);
    if (!await atelierJo.sauver({ventes: liste})) return;
    afficherVentes();
}

function afficherCommissions() {
    const zoneJo = zone("commissionsJo");
    zoneJo.replaceChildren();
    const mois = new Map();
    for (const v of ventes) {
        if (v.annulee || !v.frais) continue;
        const cle = v.date.slice(0, 7);
        const m = mois.get(cle) || { paye: 0, reste: 0 };
        if (v.versee) m.paye += v.frais;
        else m.reste += v.frais;
        mois.set(cle, m);
    }
    zone("suiviCommissions").hidden = !mois.size;
    if (!mois.size) {
        zoneJo.textContent = "Aucune commission. Les ventes en boutique avec commission apparaîtront ici.";
        return;
    }

    const formatMois = new Intl.DateTimeFormat("fr-CA", { month: "long", year: "numeric" });
    for (const cle of [...mois.keys()].sort().reverse()) {
        const m = mois.get(cle);
        const [annee, numero] = cle.split("-").map(Number);
        const date = new Date(annee, numero - 1, 1);
        const carte = document.createElement("article");
        carte.className = "carte-commission";
        const titre = document.createElement("h3");
        titre.textContent = Number.isFinite(date.getTime()) ? formatMois.format(date) : cle;
        carte.append(titre);

        function ligne(libelle, montant, classe) {
            const p = document.createElement("p");
            p.className = classe;
            const label = document.createElement("span");
            label.textContent = libelle;
            const prix = document.createElement("strong");
            prix.textContent = argentVente(montant);
            p.append(label, prix);
            carte.append(p);
        }
        ligne("Total des commissions", m.paye + m.reste, "commission-total");
        ligne("Déjà versé", m.paye, "commission-payee");
        ligne("À verser", m.reste, m.reste ? "commission-due" : "commission-reglee");
        zoneJo.append(carte);
    }
}

// ========================================
// TABLEAU DE BORD
// ========================================
// Les dates de vente sont locales. Les séances sont stockées en millisecondes.
// Une période nulle suit le mois courant, même si la page reste ouverte.
let periodeJo = null;
let dernierMoisJo = "";
const formatMoisJo = new Intl.DateTimeFormat("fr-CA", {month: "long", year: "numeric"});
const formatCourtJo = new Intl.DateTimeFormat("fr-CA", {month: "short"});

function moisJo(date, decalage = 0) {
    return new Date(date.getFullYear(), date.getMonth() + decalage, 1);
}

function cleMoisJo(date) {
    return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0");
}

function quantiteJo(n, nom) {
    return n.toLocaleString("fr-CA") + " " + nom + (n > 1 ? "s" : "");
}

function changerMoisJo(decalage) {
    const actuel = moisJo(new Date(Date.now()));
    const suivant = moisJo(periodeJo || actuel, decalage);
    if (suivant.getFullYear() < 1900) return;
    periodeJo = suivant < actuel ? suivant : null;
    afficherTableau();
}

zone("moisPrecedent").addEventListener("click", () => changerMoisJo(-1));
zone("moisSuivant").addEventListener("click", () => changerMoisJo(1));

// On utilise le prix et les dépenses inscrits le jour de la vente.
// Une modification du prix actuel ne change donc pas un mois passé.
function bilanVentesJo(liste, mois) {
    const bilan = {
        total: 0, gain: 0, nombre: 0, articles: 0, anciennes: 0,
        frais: 0, verse: 0, solde: 0,
        lieux: new Map(), classement: new Map(), historique: new Map()
    };
    for (const v of liste) {
        if (v.annulee) continue;
        const montant = Number(v.total) || 0;
        const frais = Number(v.frais) || 0;
        if (!v.versee) bilan.solde += frais;
        const cle = String(v.date).slice(0, 7);
        bilan.historique.set(cle, (bilan.historique.get(cle) || 0) + montant);
        if (cle !== mois) continue;
        bilan.nombre++;
        bilan.total += montant;
        bilan.frais += frais;
        if (v.versee) bilan.verse += frais;
        if (v.salaireInclus && Number.isFinite(v.profit)) bilan.gain += v.profit;
        else bilan.anciennes++;

        const lieu = String(v.lieu || "").split(" · ")[0].trim().toLowerCase();
        bilan.lieux.set(lieu, (bilan.lieux.get(lieu) || 0) + montant);
        for (const ligne of v.lignes || []) {
            const q = Number(ligne.q);
            if (!(q > 0)) continue;
            bilan.articles += q;
            const id = ligne.id ?? ligne.nom;
            const fiche = bilan.classement.get(id) || { nom: ligne.nom, q: 0 };
            fiche.q += q;
            bilan.classement.set(id, fiche);
        }
    }
    return bilan;
}

// Les deux bornes correspondent aux minuits locaux. Une séance traversant
// minuit le dernier jour d'un mois est répartie entre les deux mois.
function tempsTravailJo(fiche, debut, fin, maintenant) {
    let duree = 0;
    let nombre = 0;
    function ajouter(a, b) {
        const intervalle = Math.min(b, fin, maintenant) - Math.max(a, debut);
        if (intervalle > 0) {
            duree += intervalle;
            nombre++;
        }
    }
    for (const s of fiche.seances || []) ajouter(s.debut, s.fin);
    if (fiche.debutChrono != null) ajouter(fiche.debutChrono, maintenant);
    return { duree, nombre };
}

function afficherTempsJo(debut, maintenant) {
    const fin = moisJo(debut, 1).getTime();
    let millisecondes = 0;
    let seancesMois = 0;
    for (const fiche of creations) {
        const temps = tempsTravailJo(fiche, debut.getTime(), fin, maintenant);
        millisecondes += temps.duree;
        seancesMois += temps.nombre;
    }
    const actif = !periodeJo && creations.some(c => c.debutChrono != null);
    zone("heuresMois").textContent = formaterTemps(Math.floor(millisecondes / 1000));
    zone("detailTemps").textContent = quantiteJo(seancesMois, "séance") +
        (actif ? " · Chrono actif" : "");
}

function elementJo(tag, texte, classe = "") {
    const el = document.createElement(tag);
    el.textContent = texte;
    el.className = classe;
    return el;
}

// Chaque colonne donne le montant exact et permet de consulter le mois.
function graphiqueVentesJo(mois, historique) {
    const graphe = zone("graphiqueJo");
    graphe.replaceChildren();
    const periode = Array.from({length: 6}, (_, i) => moisJo(mois, i - 5));
    const valeurs = periode.map(d => historique.get(cleMoisJo(d)) || 0);
    const maximum = Math.max(1, ...valeurs);
    graphe.className = valeurs.some(n => n > 0) ? "" : "graphe-vide";
    const court = d => formatCourtJo.format(d) + " " + d.getFullYear();
    zone("periodeVentes").textContent = court(periode[0]) + " – " + court(mois);

    periode.forEach((date, i) => {
        const montant = valeurs[i];
        const colonne = boutonAction("", "colonne-jo", () => {
            if (i === 5) return;
            changerMoisJo(i - 5);
            zone("graphiqueJo").children[5].focus();
        });
        const nom = formatMoisJo.format(date) + " · " + argentVente(montant);
        colonne.setAttribute("aria-label", nom);

        if (i === 5) colonne.setAttribute("aria-current", "true");
        const piste = elementJo("span", "", "piste-jo");
        const barre = elementJo("span", "", "barre-jo");
        barre.style.height = (montant / maximum * 100) + "%";
        if (montant > 0) barre.style.minHeight = "3px";
        piste.append(barre);
        const libelle = elementJo("span", formatCourtJo.format(date), "mois-jo");
        colonne.append(piste, libelle, elementJo("span", nom, "info-barre-jo"));
        graphe.append(colonne);
    });
}

function afficherClassementJo(classement) {
    const top = zone("topCreations");
    top.replaceChildren();
    const cinq = [...classement.values()].sort((a,b) =>
        b.q - a.q || String(a.nom).localeCompare(String(b.nom), "fr-CA")
    ).slice(0, 5);
    zone("topVide").hidden = cinq.length > 0;
    cinq.forEach((article, i) => {
        const ligne = elementJo("li", "");
        ligne.append(elementJo("span", i + 1, "rang-jo"),
            elementJo("span", article.nom || "Création"),
            elementJo("strong", quantiteJo(article.q, "unité")));
        top.append(ligne);
    });
}

function afficherAtelierJo(maintenant) {
    let stock = 0;
    let modeles = 0;
    const projets = [];
    for (const fiche of creations) {
        const q = Number(fiche.quantite);
        if (q > 0) { stock += q; modeles++; }
        if (!fiche.terminee && (fiche.debutChrono != null || fiche.seances?.length)) {
            projets.push(fiche);
        }
    }
    zone("stockActuel").textContent = stock.toLocaleString("fr-CA");
    zone("detailStock").textContent = quantiteJo(modeles, "modèle") + " en stock";
    zone("projetsVides").hidden = projets.length > 0;
    const liste = zone("projetsEnCours");
    liste.replaceChildren();
    projets.sort((a,b) => Number(b.debutChrono != null) - Number(a.debutChrono != null));
    for (const fiche of projets) {
        const actif = fiche.debutChrono != null;
        const ligne = boutonAction("", "projet-jo", () => {
            afficherPage("inventaire");
            ouvrirCreation(fiche);
        });
        const titre = elementJo("span", fiche.nom);
        const temps = tempsTravailJo(fiche, 0, maintenant, maintenant);
        const statut = actif ? "Chrono actif" : "En pause · " + formaterTemps(Math.floor(temps.duree / 1000));
        ligne.append(titre, elementJo("small", statut, actif ? "actif-jo" : ""), elementJo("b", "›"));
        liste.append(ligne);
    }
}

function afficherTableau() {
    const maintenant = Date.now();
    const actuel = moisJo(new Date(maintenant));
    dernierMoisJo = cleMoisJo(actuel);
    const debut = periodeJo || actuel;
    const bilan = bilanVentesJo(ventes, cleMoisJo(debut));
    const nom = formatMoisJo.format(debut);
    zone("libelleMois").textContent = nom[0].toUpperCase() + nom.slice(1);
    zone("moisSuivant").disabled = !periodeJo;
    zone("moisPrecedent").disabled = debut.getFullYear() <= 1900 && debut.getMonth() === 0;
    zone("revenuMois").textContent = argentVente(bilan.total);
    zone("quantitesMois").textContent = quantiteJo(bilan.nombre, "vente") + " · " + quantiteJo(bilan.articles, "article");

    const sansGain = bilan.anciennes > 0 && bilan.anciennes === bilan.nombre;
    const gain = zone("gainMois");
    gain.textContent = sansGain ? "—" : argentVente(bilan.gain);
    gain.className = bilan.gain < 0 ? "perte-jo" : "";
    zone("detailGain").textContent = sansGain ? "Gain inconnu" :
        (bilan.anciennes ? "Gain partiel · salaire inclus" : "Après dépenses · salaire inclus");
    zone("noteAnciennes").hidden = !bilan.anciennes;
    zone("noteAnciennes").textContent = "Les anciennes ventes comptent dans les ventes du mois. Leur gain ne peut pas être recalculé avec le salaire inclus.";
    zone("montantMarche").textContent = argentVente(bilan.lieux.get("marché") || 0);
    zone("montantFacebook").textContent = argentVente(bilan.lieux.get("facebook") || 0);
    zone("montantBoutique").textContent = argentVente(bilan.lieux.get("boutique") || 0);
    zone("fraisDuMois").textContent = argentVente(bilan.frais);
    zone("verseDuMois").textContent = argentVente(bilan.verse);
    zone("duMois").textContent = argentVente(bilan.frais - bilan.verse);
    zone("soldeBoutique").textContent = argentVente(bilan.solde);

    graphiqueVentesJo(debut, bilan.historique);
    afficherClassementJo(bilan.classement);
    afficherTempsJo(debut, maintenant);
    afficherAtelierJo(maintenant);
}

afficherTableau();
setInterval(() => {
    if (document.hidden || zone("dashboard").hidden) return;
    const maintenant = Date.now();
    const date = new Date(maintenant);
    if (cleMoisJo(date) !== dernierMoisJo) afficherTableau();
    else if (!periodeJo && creations.some(c => c.debutChrono != null)) {
        afficherTempsJo(moisJo(date), maintenant);
    }
}, 1000);

// ========================================
// PARTAGE EN DIRECT DE L'ATELIER
// ========================================
// Un seul index léger indique les fiches modifiées. Les fichiers des
// patrons sont lus sur demande. Les anciennes données locales restent intactes.
const atelierJo = (() => {
    let fs, db, auth, uid, reference, quitter;
    let version = -1, dernier = null, occupe = false, lecture = false;
    let index = new Map(), fiches = new Map();
    let tarifsModifies = false, baseTarifs, connecte = false, bloque = false;
    const conflit = "Modification reçue d’un autre appareil. Rien n’a été écrasé. Vérifie les dernières données avant de réessayer.";
    const cheminValide = /^(?:(?:patrons|laines|creations)\/[A-Za-z0-9_-]+|ventes\/[1-9]\d*|parametres\/tarifs)$/;
    const taille = valeur => new TextEncoder().encode(JSON.stringify(valeur)).length;
    const cleFiche = (type, f) => type + "/" + (type === "ventes" ? f.numero : f.id);
    const ici = () => auth?.currentUser?.uid === uid && !!uid;
    const verifier = (valide, message) => { if (!valide) throw new Error(message); };
    const erreurTexte = e => e.code === "permission-denied"
        ? "Accès refusé par les règles Firestore."
        : e.code ? "Erreur Firebase (" + e.code + "). Vérifie ta connexion." : e.message;

    const etat = document.querySelector(".statut-connexion") || document.createElement("p");
    etat.id = "etatPartageJo";
    etat.setAttribute("role", "status");
    etat.style.cssText = "font-size:13px;font-weight:bold;line-height:1.4;margin:8px 0;overflow-wrap:anywhere";
    if (!etat.parentElement) (document.querySelector(".section-compte") || document.querySelector("nav")).append(etat);
    const principal = document.querySelector("main");
    const importer = document.createElement("button");
    importer.type = "button";
    importer.className = "btn-ajouter";
    importer.textContent = "Importer les données de ce navigateur";
    importer.hidden = true;
    zone("parametres").append(importer);
    let anciennes = null;
    function signal(texte, erreur = false) {
        etat.textContent = texte;
        etat.style.color = erreur ? "#852343" : "#175f43";
    }
    function statut() {
        if (bloque) return;
        if (occupe) signal("Enregistrement…");
        else if (!connecte) signal("En attente du serveur · sauvegarde suspendue", true);
        else if (lecture || version < 0) signal("Mise à jour…");
        else signal("● En direct");
    }
    function echec(e) {
        bloque = true;
        principal.inert = true;
        signal(erreurTexte(e) + " Recharge la page.", true);
        console.error("Partage", e.code || e.message);
    }
    function stale() {
        alert("Cette fiche a changé sur un autre appareil. Ferme-la et rouvre-la avant de la modifier.");
        return false;
    }
    function majTarifs() {
        zone("tauxDefaut").value = tarifsJo.taux ?? "";
        zone("margeDefaut").value = tarifsJo.marge ?? "";
        apercuTarifs();
        baseTarifs = tarifsJo;
        tarifsModifies = false;
    }
    formTarifs.addEventListener("input", () => { tarifsModifies = true; });
    function verifierTarifs() {
        if (tarifsModifies && baseTarifs !== tarifsJo) {
            if (confirm("Les tarifs ont changé ailleurs. Recharger les valeurs partagées et abandonner ta saisie ?")) majTarifs();
            return false;
        }
        return true;
    }
    function appliquer(numero, catalogue, objets, local = false) {
        const valeurs = type => Array.from(catalogue.keys())
            .filter(p => p.startsWith(type + "/")).map(p => objets.get(p));
        const different = (a,b) => a.length !== b.length || a.some((x,i) => x !== b[i]);
        const p = valeurs("patrons"), l = valeurs("laines"), c = valeurs("creations");
        const v = valeurs("ventes").sort((a,b) => b.numero - a.numero);
        const t = objets.get("parametres/tarifs");
        const tarifsChanges = version < 0 || t !== fiches.get("parametres/tarifs");
        const debut = version < 0;
        version = numero;
        index = catalogue;
        fiches = objets;
        if (debut || different(p, patrons)) { patrons = p; afficherPatrons(); }
        if (debut || different(l, laines)) { laines = l; afficherLaines(); }
        if (debut || different(c, creations)) { creations = c; afficherCreations(); }
        if (debut || different(v, ventes)) { ventes = v; afficherVentes(); }
        if (tarifsChanges) {
            tarifsJo = t || {};
            if (local || !tarifsModifies) majTarifs();
            else zone("etatTarifs").textContent = "Tarifs modifiés sur un autre appareil.";
        }
        afficherTableau();
        principal.inert = occupe;
        importer.hidden = !anciennes || version !== 0;
    }

    // Les révisions inchangées réutilisent la même fiche, même pendant une saisie.
    async function recevoir() {
        if (bloque || occupe || lecture || !dernier || dernier.version <= version || !ici()) return;
        lecture = true;
        statut();
        try {
            while (!bloque && dernier.version > version && ici()) {
                const etape = dernier;
                const catalogue = new Map(), objets = new Map(), manquants = [];
                for (const ligne of etape.fiches) {
                    const { chemin, revision } = ligne;
                    verifier(cheminValide.test(chemin) && !catalogue.has(chemin) && Number.isSafeInteger(revision),
                        "Index partagé invalide.");
                    catalogue.set(chemin, revision);
                    if (index.get(chemin) === revision) objets.set(chemin, fiches.get(chemin));
                    else manquants.push(chemin);
                }
                let depasse = false;
                const lire = async () => {
                    while (manquants.length && !depasse && dernier === etape) {
                        const chemin = manquants.pop();
                        const snap = await fs.getDocFromServer(fs.doc(db, chemin));
                        const data = snap.data();
                        if (data?.revisionJo !== catalogue.get(chemin)) { depasse = true; return; }
                        const { revisionJo, ...fiche } = data;
                        objets.set(chemin, fiche);
                    }
                };
                await Promise.all(Array.from({length: Math.min(8, manquants.length)}, lire));
                if (dernier !== etape || !ici() || bloque) continue;
                if (depasse) {
                    const frais = (await fs.getDocFromServer(reference)).data();
                    if (frais?.version > etape.version) {
                        if (frais.version > dernier.version) dernier = frais;
                        continue;
                    }
                    throw new Error("Une fiche partagée est introuvable.");
                }
                appliquer(etape.version, catalogue, objets);
            }
        } catch (e) {
            if (e.code === "unavailable" || e.code === "deadline-exceeded") {
                connecte = false;
                setTimeout(() => { if (ici() && !bloque) recevoir(); }, 3500);
            } else echec(e);
        } finally { lecture = false; statut(); }
    }

    // Pièces jointes privées en blocs, sous les mêmes règles que les paramètres.
    const bloc = 480 * 1024;
    const morceau = (id, n) => fs.doc(db, "parametres", "piece_" + id + "_" + n);
    async function documentPartage(fichier) {
        verifier(Number.isInteger(fichier.blocs) && fichier.blocs > 0 && fichier.blocs <= 16, "Fichier non partagé.");
        const parties = [];
        for (let i = 0; i < fichier.blocs; ++i) {
            const doc = await fs.getDocFromServer(morceau(fichier.id, i));
            verifier(doc.exists() && ici(), "Pièce introuvable.");
            parties.push(doc.data().contenu.toUint8Array());
        }
        return new Blob(parties, { type: fichier.type });
    }

    // Toutes les modifications d’une vente et de son stock sont indivisibles.
    async function sauver(modifs, ajouts = [], retraits = [], migration = false) {
        if (bloque || !connecte || lecture || occupe || version < 0 || !ici() || dernier?.version > version) {
            alert("Attends la mention « En direct » et réessaie. Rien n’a été enregistré.");
            return false;
        }
        const avant = version;
        occupe = true;
        principal.inert = true;
        const ouverts = Array.from(document.querySelectorAll("dialog[open]"));
        ouverts.forEach(d => d.inert = true);
        statut();
        try {
            const catalogue = new Map(index), objets = new Map(fiches);
            const changements = new Map();
            for (const [type, liste] of Object.entries(modifs)) {
                const garder = new Set();
                for (const fiche of liste) {
                    const chemin = type === "parametres" ? "parametres/tarifs" : cleFiche(type, fiche);
                    verifier(cheminValide.test(chemin) && !garder.has(chemin) && !chemin.endsWith("/undefined"),
                        "Identifiant manquant ou en double.");
                    garder.add(chemin);
                    if (fiches.get(chemin) === fiche) continue;
                    const copie = JSON.parse(JSON.stringify(fiche));
                    const valeur = { ...copie, revisionJo: avant + 1 };
                    verifier(taille(valeur) < 970000, "Fiche trop volumineuse. Réduis la photo ou le texte.");
                    changements.set(chemin, valeur);
                    catalogue.set(chemin, avant + 1);
                    objets.set(chemin, fiche);
                }
                for (const chemin of index.keys()) {
                    if (chemin.startsWith(type + "/") && !garder.has(chemin)) {
                        changements.set(chemin, null);
                        catalogue.delete(chemin);
                        objets.delete(chemin);
                    }
                }
            }
            const prochain = { version: avant + 1, fiches: Array.from(catalogue, ([chemin, revision]) => ({chemin, revision})) };
            verifier(taille(prochain) < 700000, "L’index de l’atelier est plein.");
            const poids = ajouts.reduce((s,f) => s + f.blob.size, 0) + taille(prochain)
                + Array.from(changements.values()).reduce((s,v) => s + taille(v), 0);
            verifier(poids < 7500000, "Envoi trop gros. Réduis les pièces jointes ou ajoute-les en plusieurs fois (7 Mo par envoi).");
            const blocs = [];
            for (const f of ajouts) {
                for (let i = 0; i * bloc < f.blob.size; i++) {
                    const octets = await f.blob.slice(i*bloc, (i+1)*bloc).arrayBuffer();
                    blocs.push([morceau(f.id, i), { contenu: fs.Bytes.fromUint8Array(new Uint8Array(octets)) }]);
                }
            }
            for (const f of retraits) {
                for (let i=0; i < (f.blocs || 0); i++) blocs.push([morceau(f.id, i), null]);
            }
            verifier(changements.size + blocs.length < 480, "Trop d’éléments pour une seule opération.");
            await fs.runTransaction(db, async transaction => {
                const actuel = await transaction.get(reference);
                verifier(ici() && (actuel.exists() ? actuel.data().version : 0) === avant, conflit);
                // Un document créé en dehors de l’atelier ne doit pas être remplacé.
                for (const chemin of changements.keys()) {
                    if (!index.has(chemin)) {
                        const autre = await transaction.get(fs.doc(db, chemin));
                        verifier(!autre.exists(), "Une fiche existe déjà dans Firestore. Importation ou création suspendue.");
                    }
                }
                for (const [chemin, valeur] of changements) {
                    const ref = fs.doc(db, chemin);
                    if (valeur) transaction.set(ref, valeur);
                    else transaction.delete(ref);
                }
                for (const [ref, contenu] of blocs) {
                    if (contenu) transaction.set(ref, contenu);
                    else transaction.delete(ref);
                }
                transaction.set(reference, prochain);
            });
            if (!ici()) return false;
            try {
                appliquer(prochain.version, catalogue, objets, true);
            } catch (e) {
                echec(e);
                alert("Enregistré sur le serveur. Recharge la page pour actualiser l’affichage.");
                return true;
            }
            if (migration) alert("Importation terminée. Les originaux locaux sont conservés.");
            return true;
        } catch (e) {
            alert("Sauvegarde impossible. " + erreurTexte(e));
            return false;
        } finally {
            occupe = false;
            principal.inert = bloque || version < 0;
            ouverts.forEach(d => d.inert = false);
            statut();
            setTimeout(recevoir, 0);
        }
    }
    function metadata(f) {
        return {id:f.id, nom:f.nom, type:f.type, blocs:f.blob ? Math.ceil(f.blob.size / bloc) : f.blocs};
    }
    // Ne jamais publier automatiquement les essais du navigateur ou les réimporter après suppression.
    function chercherArchives() {
        const ancien = {patrons:lireListe("patrons"), laines:lireListe("laines"),
            creations:lireListe("jo.creations.v1"), ventes:lireListe(cleVentes), parametres:lireListe(cleTarifs)};
        if (lecturesEnErreur.size || !Object.values(ancien).some(a => a.length)) return;
        anciennes = ancien;
        importer.onclick = async () => {
            if (version !== 0 || occupe) return;
            if (!confirm("Partager avec les deux comptes les données de ce navigateur, y compris les coordonnées des clients et les documents ? Les originaux seront conservés.")) return;
            importer.disabled = true;
            try {
                const copie = structuredClone(ancien), ajouts = [];
                for (const p of copie.patrons) {
                    p.id ??= crypto.randomUUID();
                    const docs = [];
                    for (const f of p.fichiers || []) {
                        const blob = await documentsBD("lire", [f]);
                        verifier(blob?.size, "Pièce locale introuvable. Importation annulée.");
                        ajouts.push({...f, blob});
                        docs.push(metadata({...f, blob}));
                    }
                    p.fichiers = docs;
                }
                if (version !== 0) return alert(conflit);
                await sauver(copie, ajouts, [], true);
            } catch(e) { alert(erreurTexte(e)); }
            finally { importer.disabled = false; }
        };
    }
    async function demarrer() {
        principal.inert = true;
        signal("Connexion à l’atelier…");
        try {
            // Le navigateur réutilise le module déjà chargé par index.html.
            const config = await import("./firebase-config.js");
            db = config.db;
            auth = config.auth;
            uid = auth.currentUser?.uid;
            verifier(!!uid, "Connecte-toi à ton compte.");
            fs = await import("https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js");
            reference = fs.doc(db, "parametres", "suiviV1");
            chercherArchives();
            quitter = fs.onSnapshot(reference, {includeMetadataChanges:true}, snap => {
                if (snap.metadata.hasPendingWrites || !ici()) return;
                connecte = !snap.metadata.fromCache;
                if (!connecte) { statut(); return; }
                const nouveau = snap.exists() ? snap.data() : {version:0, fiches:[]};
                if (!Number.isSafeInteger(nouveau.version) || !Array.isArray(nouveau.fiches)) {
                    echec(new Error("État de l’atelier incohérent.")); return;
                }
                if (nouveau.version < version) { statut(); return; }
                if (!dernier || dernier.version < nouveau.version) dernier = nouveau;
                recevoir();
                statut();
            }, echec);
            window.addEventListener("pagehide", () => quitter(), {once:true});
            window.addEventListener("beforeunload", e => {
                if (occupe) { e.preventDefault(); e.returnValue = ""; }
            });
            document.addEventListener("cancel", e => { if (occupe) e.preventDefault(); }, true);
        } catch(e) { echec(e); }
    }
    return { demarrer, sauver, stale, metadata, documentPartage, verifierTarifs };
})();
atelierJo.demarrer();
