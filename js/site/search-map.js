// ======================================================
// CĂUTARE
// ======================================================

let dateCautare = [];
let autoriHarta = [];
let hartaGlobalListenersInit = false;
let hartaRegiuneActivaCheie = "";
let autorPopupOrigineInapoi = null;

const numeRegiuni = {
    banat: "Banat",
    crisana: "Crișana",
    maramures: "Maramureș",
    transilvania: "Transilvania",
    oltenia: "Oltenia",
    muntenia: "Muntenia",
    dobrogea: "Dobrogea",
    moldova: "Moldova",
    bucovina: "Bucovina",
    "tara-romaneasca": "Țara Românească"
};

const hartaMapareIdRegiune = {
    "RO-BA": "banat",
    "RO-CR": "crisana",
    "RO-MA": "maramures",
    "RO-TR": "transilvania",
    "RO-OL": "oltenia",
    "RO-MU": "muntenia",
    "RO-DO": "dobrogea",
    "RO-MO": "moldova",
    "RO-BC": "bucovina"
};

const hartaAliasRegiune = {
    banat: ["banat"],
    crisana: ["crisana"],
    maramures: ["maramures"],
    transilvania: ["transilvania"],
    oltenia: ["oltenia"],
    muntenia: ["muntenia", "tara-romaneasca"],
    dobrogea: ["dobrogea"],
    moldova: ["moldova"],
    bucovina: ["bucovina"],
    "tara-romaneasca": ["tara-romaneasca"]
};

function normalizareRegiune(valoare) {
    return String(valoare || "")
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

function obtineCheieRegiune(regiune) {
    if (!regiune) {
        return "";
    }

    const cheie = normalizareRegiune(regiune);
    if (hartaMapareIdRegiune[regiune]) {
        return hartaMapareIdRegiune[regiune];
    }

    return cheie;
}

function obtineRegiuniCompatibile(regiune) {
    const cheie = normalizareRegiune(regiune);
    const directe = hartaAliasRegiune[cheie] || hartaAliasRegiune[obtineCheieRegiune(regiune)] || [cheie];
    return [...new Set(directe.flatMap(valoare => [valoare, normalizareRegiune(valoare)]).filter(Boolean))];
}

function inchideHartaPopup() {
    hartaRegiuneActivaCheie = "";
    const popup = document.getElementById("hartaPopup");
    document.querySelectorAll(".map-region-btn.is-active").forEach(regiune => {
        regiune.classList.remove("is-active");
        regiune.setAttribute("aria-pressed", "false");
    });

    if (popup) {
        popup.classList.add("is-empty");
        const titlu = document.getElementById("hartaPopupTitlu");
        const lista = document.getElementById("hartaPopupLista");
        if (titlu) titlu.textContent = "Fiecare regiune are o poveste";
        if (lista) lista.innerHTML = "<p>Selectează o regiune de pe hartă pentru a descoperi autorii și locurile în care <span class='harta-birth-phrase'>s-au născut.</span></p>";
    }
}

function deschideHartaPopup(regiune, element) {
    const popup = document.getElementById("hartaPopup");
    const titlu = document.getElementById("hartaPopupTitlu");
    const lista = document.getElementById("hartaPopupLista");
    const regiuneCheie = obtineCheieRegiune(regiune);
    const regiuniCompatibile = new Set(obtineRegiuniCompatibile(regiuneCheie));
    const autori = autoriHarta.filter(autor => {
        const autorRegiuni = obtineRegiuniCompatibile(autor.locul_nasterii);
        return autorRegiuni.some(regiuneAutor => regiuniCompatibile.has(regiuneAutor));
    });

    if (!popup || !titlu || !lista) {
        return;
    }

    document.querySelectorAll(".map-region-btn.is-active").forEach(regiuneActiva => {
        regiuneActiva.classList.remove("is-active");
        regiuneActiva.setAttribute("aria-pressed", "false");
    });

    if (element) {
        element.classList.add("is-active");
        element.setAttribute("aria-pressed", "true");
    }

    hartaRegiuneActivaCheie = regiuneCheie;
    titlu.textContent = numeRegiuni[regiuneCheie] || regiuneCheie;
    lista.innerHTML = autori.length > 0
        ? `<ul>${autori.map(autor => `<li><a href="#literatura" onclick='navigheazaLaAutor(${escapeHTML(JSON.stringify(autor.id))}, { fromMap: true, regionKey: ${escapeHTML(JSON.stringify(regiuneCheie))} }); return false;' style="text-decoration:none;color:inherit;cursor:pointer;"><strong style="text-decoration:underline">${escapeHTML(autor.nume)}</strong></a>${autor.localitate_nastere ? `<small>${escapeHTML(autor.localitate_nastere)}</small>` : ""}</li>`).join("")}</ul>`
        : "<p>Nu există încă autori înscriși în această regiune.</p>";
    popup.classList.remove("is-empty");
}

function reselecteazaRegiuneHarta(regiuneCheie) {
    if (!regiuneCheie) return;
    const btn = Array.from(document.querySelectorAll?.(".map-region-btn") || []).find(
        el => (el.dataset?.regiune || hartaMapareIdRegiune[el.id] || "") === regiuneCheie
    );
    if (btn) deschideHartaPopup(regiuneCheie, btn);
}
if (typeof window !== "undefined") {
    window.reselecteazaRegiuneHarta = reselecteazaRegiuneHarta;
}

function actualizeazaButonInapoiAutorPopup(origine) {
    autorPopupOrigineInapoi = (origine && origine.hash && origine.label) ? origine : null;
    const backBtn = document.getElementById?.("autorPopupBack");
    if (!backBtn) return;
    if (autorPopupOrigineInapoi) {
        backBtn.textContent = `← ${autorPopupOrigineInapoi.label}`;
        backBtn.classList?.remove("ascuns");
    } else {
        backBtn.textContent = "";
        backBtn.classList?.add("ascuns");
    }
}

function intoarceDinAutorPopup() {
    const origine = autorPopupOrigineInapoi;
    inchideAutorPopup();
    if (!origine || !origine.hash) return;
    if (typeof window !== "undefined" && typeof window.seteazaOrigineNavigare === "function") {
        window.seteazaOrigineNavigare({
            isBack: true,
            regionKey: origine.regionKey || ""
        });
    }
    if (window.location.hash !== origine.hash) {
        window.location.hash = origine.hash;
    } else if (typeof afiseazaPagina === "function") {
        afiseazaPagina(origine.hash);
    }
}

function navigheazaLaAutor(autorId, options = {}) {
    let origine = null;
    if (options && options.fromMap) {
        origine = {
            fromPageId: "pagina-harta",
            hash: "#harta",
            label: "Harta literară",
            regionKey: options.regionKey || hartaRegiuneActivaCheie || ""
        };
    } else if (options && options.fromSearch) {
        const activePageId = document.querySelector?.(".pagina.activ")?.id || "";
        if (activePageId && activePageId !== "pagina-literatura") {
            const info = typeof window !== "undefined" && typeof window.obtineInfoPaginaNavigare === "function"
                ? window.obtineInfoPaginaNavigare(activePageId)
                : { hash: "#acasa", label: "Acasă" };
            origine = {
                fromPageId: activePageId,
                hash: info.hash,
                label: info.label
            };
        }
    }

    inchideHartaPopup();
    if (typeof estePaginaAdmin !== "undefined" && estePaginaAdmin) {
        window.location.href = "index.html#autor-" + encodeURIComponent(String(autorId));
        return;
    }
    if (origine && typeof window !== "undefined" && typeof window.seteazaOrigineNavigare === "function") {
        window.seteazaOrigineNavigare(origine);
    }
    const deschide = () => window.requestAnimationFrame(() => {
        const autorCard = document.getElementById(`autor-${autorId}`);
        if (autorCard) {
            autorCard.scrollIntoView({ behavior: "instant", block: "start" });
            deschideAutorPopup(null, autorCard, origine);
            return;
        }
        const autor = autoriHarta.find(a => String(a.id) === String(autorId));
        if (autor) {
            const modal = document.getElementById("autorPopupModal");
            const content = document.getElementById("autorPopupContent");
            if (modal && content) {
                content.innerHTML = `
                    <div class="autor-descriere">
                        <h3 id="autorPopupTitlu" class="autor-nume">${escapeHTML(autor.nume)}</h3>
                        <p>${escapeHTML(autor.descriere || "Nu există încă o descriere pentru acest autor.")}</p>
                        <p>Nu există încă materiale publicate pentru acest autor.</p>
                    </div>`;
                actualizeazaButonInapoiAutorPopup(origine);
                modal.classList.remove("ascuns");
                document.body.style.overflow = "hidden";
            }
        }
    });
    if (window.location.hash !== "#literatura") {
        // Wait for the router's scroll reset before positioning the author.
        window.addEventListener('hashchange', deschide, { once: true });
        window.location.hash = "#literatura";
    } else {
        afiseazaPagina("#literatura");
        deschide();
    }
}


function deschideAutorPopup(event, autorCard, origine = null) {
    if (!autorCard || (event && event.target.closest("button, a, summary, input, select, textarea"))) {
        return;
    }

    const modal = document.getElementById("autorPopupModal");
    const content = document.getElementById("autorPopupContent");
    if (!modal || !content) {
        return;
    }

    content.innerHTML = autorCard.innerHTML;
    const heading = content.querySelector?.(".autor-nume, h3");
    if (heading) heading.id = "autorPopupTitlu";
    actualizeazaButonInapoiAutorPopup(origine);
    modal.classList.remove("ascuns");
    document.body.style.overflow = "hidden";
}

function inchideAutorPopup() {
    const modal = document.getElementById("autorPopupModal");
    const content = document.getElementById("autorPopupContent");
    actualizeazaButonInapoiAutorPopup(null);
    if (!modal || !content) {
        return;
    }

    modal.classList.add("ascuns");
    content.replaceChildren();
    document.body.style.overflow = "";
}

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        const pdfModal = document.getElementById("pdfPreviewModal");
        const loginModal = document.getElementById("loginModal");
        if ((pdfModal && !pdfModal.classList.contains("ascuns")) || (loginModal && !loginModal.classList.contains("ascuns"))) {
            return;
        }
        const autorPopup = document.getElementById("autorPopupModal");
        if (autorPopup && !autorPopup.classList.contains("ascuns")) {
            inchideAutorPopup();
        }
    }
});

function initializeazaHarta(autori) {
    autoriHarta = autori || [];

    document.querySelectorAll(".map-region-btn").forEach(regiune => {
        if (regiune.dataset.hartaInitializata) {
            return;
        }

        regiune.dataset.hartaInitializata = "true";
        const regiuneCheie = hartaMapareIdRegiune[regiune.id] || regiune.dataset.regiune || "";
        if (regiuneCheie) {
            regiune.dataset.regiune = regiuneCheie;
        }

        regiune.addEventListener("click", () => deschideHartaPopup(regiune.dataset.regiune || regiune.id, regiune));
        regiune.addEventListener("keydown", event => {
            if (event.key === "Enter" || event.key === " " || event.key === "Spacebar") {
                event.preventDefault();
                deschideHartaPopup(regiune.dataset.regiune || regiune.id, regiune);
            }
        });
    });

    const butonInchidere = document.querySelector(".harta-popup-inchide");
    if (butonInchidere && !butonInchidere.dataset.initializat) {
        butonInchidere.dataset.initializat = "true";
        butonInchidere.addEventListener("click", inchideHartaPopup);
    }

    if (!hartaGlobalListenersInit) {
        hartaGlobalListenersInit = true;

        document.addEventListener("keydown", event => {
            if (event.key === "Escape") {
                const popup = document.getElementById("hartaPopup");
                if (popup && !popup.classList.contains("is-empty")) {
                    inchideHartaPopup();
                }
            }
        });

        document.addEventListener("click", event => {
            const popup = document.getElementById("hartaPopup");
            const hartăCanvas = document.querySelector(".harta-canvas");
            if (!popup || !hartăCanvas || popup.classList.contains("is-empty")) {
                return;
            }

            const clicInPopup = popup.contains(event.target);
            const clicPeRegiune = event.target.closest(".map-region-btn");
            if (!clicInPopup && !clicPeRegiune) {
                inchideHartaPopup();
            }
        });
    }
}


function pregatesteDateCautare(autori, opere) {

    dateCautare = [];

    (autori || []).forEach(autor => {

        dateCautare.push({
            tip: "Autor",
            titlu: autor.nume || "",
            categorie: autor.categorie || "",
            autorId: autor.id
        });

    });


    (opere || []).forEach(opera => {

        const autor = (autori || []).find(
            a =>
                String(a.id) ===
                String(opera.autor_id)
        );

        dateCautare.push({
            tip: "Operă",
            titlu: opera.titlu || "",
            autorNume: autor
                ? autor.nume
                : "",
            categorie: autor
                ? autor.categorie
                : "",
            autorId: opera.autor_id,
            operaId: opera.id
        });

    });

}


function cautaSite(text) {

    const results =
        document.getElementById(
            "searchResults"
        );

    if (!results) {
        return;
    }


    const cautare =
        text
            .trim()
            .toLowerCase();


    if (!cautare) {

        results.innerHTML = "";
        results.classList.remove("activ");

        return;

    }


    const rezultate =
        dateCautare.filter(item => {

            const continut = [

                item.tip,
                item.titlu,
                item.autorNume,
                item.categorie

            ]
                .join(" ")
                .toLowerCase();

            return continut.includes(cautare);

        });


    if (rezultate.length === 0) {

        results.innerHTML = `
            <div class="search-no-results">
                🔍 Nu am găsit rezultate pentru
                „${escapeHTML(text)}”.
            </div>
        `;

        results.classList.add("activ");

        return;

    }


    results.innerHTML =
        rezultate
            .slice(0, 20)
            .map(item => `

                <div
                    class="search-result"
                    onclick='deschideRezultatCautare(
                        ${escapeHTML(JSON.stringify(String(item.tip || "")))},
                        ${escapeHTML(JSON.stringify(String(item.autorId ?? "")))},
                        ${escapeHTML(JSON.stringify(String(item.operaId ?? "")))}
                    )'>

                    <strong>
                        ${escapeHTML(item.titlu)}
                    </strong>

                    <small>
                        ${escapeHTML(item.tip)}
                        ${item.categorie
                    ? " • " +
                    escapeHTML(item.categorie)
                    : ""}
                        ${item.tip === "Operă" &&
                    item.autorNume
                    ? " • " +
                    escapeHTML(item.autorNume)
                    : ""}
                    </small>

                </div>

            `)
            .join("");


    results.classList.add("activ");

}


async function deschideRezultatCautare(
    tip,
    autorId,
    operaId
) {

    const input =
        document.getElementById(
            "searchInput"
        );

    const results =
        document.getElementById(
            "searchResults"
        );


    if (input) {
        input.value = "";
    }

    if (results) {
        results.classList.remove("activ");
        results.innerHTML = "";
    }


    document.querySelector(".search-container")?.classList.add("ascuns");
    document.getElementById("searchToggle")?.setAttribute("aria-expanded", "false");

    if (tip === "Autor") {
        navigheazaLaAutor(autorId, { fromSearch: true });
        return;
    }

    if (tip === "Operă") {
        const target = '#carte-' + encodeURIComponent(String(operaId));
        if (typeof estePaginaAdmin !== "undefined" && estePaginaAdmin) {
            window.location.href = "index.html" + target;
            return;
        }
        const activePageId = document.querySelector?.(".pagina.activ")?.id || "";
        if (activePageId && activePageId !== "pagina-carti" && typeof window !== "undefined" && typeof window.seteazaOrigineNavigare === "function") {
            const info = typeof window.obtineInfoPaginaNavigare === "function"
                ? window.obtineInfoPaginaNavigare(activePageId)
                : { hash: "#acasa", label: "Acasă" };
            window.seteazaOrigineNavigare({
                fromPageId: activePageId,
                hash: info.hash,
                label: info.label
            });
        }
        window.location.hash = target;
        afiseazaPagina(target);
    }
}
