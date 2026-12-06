// Menu mobile : ouverture / fermeture
const toggle = document.querySelector(".menu-toggle");
const nav = document.querySelector("#menu");

if (toggle && nav) {
  const setOpen = (open) => {
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
  };

  toggle.addEventListener("click", () => {
    setOpen(toggle.getAttribute("aria-expanded") !== "true");
  });

  // Ferme le menu quand on clique sur un lien
  nav.querySelectorAll("a").forEach((link) =>
    link.addEventListener("click", () => setOpen(false))
  );

  // Ferme le menu avec la touche Échap (et remet le focus sur le bouton)
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("is-open")) {
      setOpen(false);
      toggle.focus();
    }
  });

  // Ferme le menu si on touche en dehors
  document.addEventListener("click", (e) => {
    if (nav.classList.contains("is-open") && !nav.contains(e.target) && !toggle.contains(e.target)) {
      setOpen(false);
    }
  });

  // Ferme le menu si on agrandit la fenêtre au format ordinateur
  matchMedia("(min-width: 960px)").addEventListener("change", (e) => {
    if (e.matches) setOpen(false);
  });
}

// Ombre sous l'en-tête quand on fait défiler
const header = document.querySelector(".site-header");
if (header) {
  const majHeader = () => header.classList.toggle("is-scrolled", scrollY > 10);
  addEventListener("scroll", majHeader, { passive: true });
  majHeader();
}

// =========================================================
// ANIMATIONS AU DÉFILEMENT
// Les éléments apparaissent en fondu quand ils entrent à l'écran.
// =========================================================
const aAnimer = [
  ".hero-inner",
  ".section-head",
  ".service",
  ".gallery figure",
  ".review",
  ".about-photo",
  ".about-text",
  ".booking-form",
  ".contact-list li",
];

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entrees) => {
      entrees.forEach((entree) => {
        if (entree.isIntersecting) {
          const el = entree.target;
          el.classList.add("is-visible");
          observer.unobserve(el);
          // Une fois apparu, on rend la main aux effets de survol normaux
          el.addEventListener("transitionend", () => {
            el.classList.remove("reveal", "is-visible");
            el.style.removeProperty("--delay");
          }, { once: true });
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
  );

  aAnimer.forEach((selecteur) => {
    document.querySelectorAll(selecteur).forEach((el) => {
      // Petit décalage entre les éléments d'une même grille
      const index = [...el.parentElement.children].indexOf(el);
      el.style.setProperty("--delay", `${Math.min(index, 5) * 0.08}s`);
      el.classList.add("reveal");
      observer.observe(el);
    });
  });
} else {
  document.documentElement.classList.remove("js");
}

// =========================================================
// FORMULAIRE DE RÉSERVATION
// =========================================================

// ▼▼▼ COLLEZ ICI VOTRE IDENTIFIANT FORMSPREE (ex. "xyzabcde") ▼▼▼
const FORMSPREE_ID = "xnpvqvjj";
// ▲▲▲

const form = document.querySelector("#form-reservation");

if (form) {
  const confirmation = document.querySelector("#confirmation");
  const recap = document.querySelector("#recap");
  const champAdresse = document.querySelector("#champ-adresse");
  const inputAdresse = document.querySelector("#adresse");
  const inputDate = document.querySelector("#date");
  const inputTel = document.querySelector("#telephone");
  const submitBtn = form.querySelector('button[type="submit"]');
  const erreurEnvoi = document.querySelector("#erreur-envoi");

  // Date minimale = aujourd'hui (date locale, pas UTC)
  const aujourdhui = () => {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
  };
  inputDate.min = aujourdhui();

  // Afficher l'adresse seulement si « Chez moi (à domicile) »
  const majAdresse = () => {
    const lieu = form.querySelector('input[name="lieu"]:checked').value;
    const domicile = lieu.startsWith("Chez moi");
    champAdresse.hidden = !domicile;
    inputAdresse.required = domicile;
    if (!domicile) effacerErreur(inputAdresse);
  };
  form.querySelectorAll('input[name="lieu"]').forEach((r) => r.addEventListener("change", majAdresse));

  // Mise en forme automatique du téléphone : (000) 000-0000
  inputTel.addEventListener("input", () => {
    let chiffres = inputTel.value.replace(/\D/g, "");
    if (chiffres.length === 11 && chiffres.startsWith("1")) chiffres = chiffres.slice(1);
    chiffres = chiffres.slice(0, 10);
    let v = chiffres;
    if (chiffres.length > 6) v = `(${chiffres.slice(0, 3)}) ${chiffres.slice(3, 6)}-${chiffres.slice(6)}`;
    else if (chiffres.length > 3) v = `(${chiffres.slice(0, 3)}) ${chiffres.slice(3)}`;
    else if (chiffres.length > 0) v = `(${chiffres}`;
    inputTel.value = v;
  });

  // Règles de validation : renvoie un message d'erreur, ou "" si c'est bon
  const regles = {
    prestation: (v) => (v ? "" : "Veuillez choisir une prestation."),
    date: (v) => {
      if (!v) return "Veuillez choisir une date.";
      if (v < aujourdhui()) return "La date ne peut pas être dans le passé.";
      return "";
    },
    creneau: (v) => (v ? "" : "Veuillez choisir un créneau horaire."),
    adresse: (v) =>
      inputAdresse.required && v.trim().length < 6 ? "Veuillez indiquer votre adresse complète." : "",
    nom: (v) => (v.trim().length >= 2 ? "" : "Veuillez indiquer votre nom."),
    telephone: (v) =>
      /^\(\d{3}\) \d{3}-\d{4}$/.test(v) ? "" : "Numéro invalide. Format attendu : (000) 000-0000.",
    email: (v) =>
      /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? "" : "Adresse courriel invalide.",
  };

  function afficherErreur(input, message) {
    const zone = document.querySelector(`#${input.id}-error`);
    input.classList.add("is-invalid");
    input.setAttribute("aria-invalid", "true");
    input.setAttribute("aria-describedby", `${input.id}-error`);
    if (zone) zone.textContent = message;
  }

  function effacerErreur(input) {
    const zone = document.querySelector(`#${input.id}-error`);
    input.classList.remove("is-invalid");
    input.removeAttribute("aria-invalid");
    if (zone) zone.textContent = "";
  }

  function validerChamp(input) {
    const regle = regles[input.name];
    if (!regle) return true;
    const message = regle(input.value);
    message ? afficherErreur(input, message) : effacerErreur(input);
    return !message;
  }

  // Validation à la sortie du champ, puis en direct une fois l'erreur affichée
  Object.keys(regles).forEach((nom) => {
    const input = form.elements[nom];
    input.addEventListener("blur", () => validerChamp(input));
    input.addEventListener(input.tagName === "SELECT" || input.type === "date" ? "change" : "input", () => {
      if (input.classList.contains("is-invalid")) validerChamp(input);
    });
  });

  // Affiche le récapitulatif dans le message de confirmation
  function remplirRecap(donnees) {
    const lignes = [
      ["Prestation", donnees.prestation],
      ["Date", new Date(donnees.date + "T12:00").toLocaleDateString("fr-CA", {
        weekday: "long", day: "numeric", month: "long", year: "numeric",
      })],
      ["Heure", donnees.creneau],
      ["Lieu", donnees.lieu],
      ...(donnees.adresse ? [["Adresse", donnees.adresse]] : []),
      ["Nom", donnees.nom],
      ["Téléphone", donnees.telephone],
      ["Courriel", donnees.email],
      ...(donnees.remarques ? [["Remarques", donnees.remarques]] : []),
    ];
    recap.replaceChildren(
      ...lignes.flatMap(([label, valeur]) => {
        const dt = document.createElement("dt");
        const dd = document.createElement("dd");
        dt.textContent = label;
        dd.textContent = valeur;
        return [dt, dd];
      })
    );
  }

  // Envoi de la réservation par courriel via Formspree.
  async function envoyerReservation(donnees) {
    const nonConfigure = !FORMSPREE_ID || FORMSPREE_ID === "VOTRE_ID";

    if (nonConfigure) {
      // En test sur votre ordinateur : on simule l'envoi pour pouvoir essayer le formulaire.
      const enLocal = ["file:", ""].includes(location.protocol.replace("//", "")) ||
        ["localhost", "127.0.0.1"].includes(location.hostname);
      if (enLocal) {
        console.warn("Formspree n'est pas configuré : envoi SIMULÉ, aucune réservation transmise.");
        return new Promise((resolve) => setTimeout(resolve, 600));
      }
      // En ligne : on refuse plutôt que de perdre une réservation sans le savoir.
      throw new Error("Formspree non configuré");
    }

    const reponse = await fetch(`https://formspree.io/f/${FORMSPREE_ID}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        _subject: `Nouvelle réservation : ${donnees.prestation} · ${donnees.date} à ${donnees.creneau}`,
        ...donnees,
      }),
    });
    if (!reponse.ok) throw new Error(`Formspree a répondu ${reponse.status}`);
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    // Valide tous les champs et place le curseur sur la première erreur
    const invalides = Object.keys(regles)
      .map((nom) => form.elements[nom])
      .filter((input) => !validerChamp(input));
    if (invalides.length) {
      invalides[0].focus();
      return;
    }

    const donnees = Object.fromEntries(new FormData(form));
    if (!inputAdresse.required) delete donnees.adresse;

    // Anti-spam : ce champ invisible n'est rempli que par les robots
    if (donnees._gotcha) return;
    delete donnees._gotcha;

    erreurEnvoi.hidden = true;
    submitBtn.disabled = true;
    submitBtn.textContent = "Envoi en cours…";

    try {
      await envoyerReservation(donnees);
      remplirRecap(donnees);
      form.hidden = true;
      confirmation.hidden = false;
      confirmation.focus();
      confirmation.scrollIntoView({ behavior: "smooth", block: "center" });
    } catch (err) {
      console.error(err);
      erreurEnvoi.hidden = false;
      erreurEnvoi.focus();
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Envoyer ma demande";
    }
  });

  // Bouton « Faire une autre demande »
  document.querySelector("#nouvelle-demande").addEventListener("click", () => {
    form.reset();
    majAdresse();
    Object.keys(regles).forEach((nom) => effacerErreur(form.elements[nom]));
    confirmation.hidden = true;
    form.hidden = false;
    form.elements.prestation.focus();
  });
}

// Année automatique dans le pied de page
const annee = document.querySelector("#annee");
if (annee) annee.textContent = new Date().getFullYear();
