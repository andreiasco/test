// INITIALIZARE
// ======================================================

let paginaActivaCurenta = null;
let origineInapoiInAsteptare = null;
const suprascrieriInapoi = new Map();

function obtineInfoPaginaNavigare(paginaId) {
    const etichete = {
        "pagina-acasa": { hash: "#acasa", label: "Acasă" },
        "pagina-elevi": { hash: "#elevi", label: "Biblioteca elevului" },
        "pagina-profesori": { hash: "#profesori", label: "Biblioteca profesorului" },
        "pagina-scoala-altfel": { hash: "#scoala-altfel", label: "Școala Altfel" },
        "pagina-profesor-ai": { hash: "#profesor-ai", label: "Profesor AI" },
        "pagina-abonamente": { hash: "#abonamente", label: "Acces la biblioteci" },
        "pagina-ajutor": { hash: "#ajutor", label: "Cum folosești EDU ALMA" },
        "pagina-contact": { hash: "#contact", label: "Contribuții la revistă" },
        "pagina-limba": { hash: "#limba", label: "Limba română" },
        "pagina-literatura": { hash: "#literatura", label: "Autori" },
        "pagina-carti": { hash: "#carti", label: "Opere literare" },
        "pagina-quiz": { hash: "#jocuri", label: "Jocuri și quiz-uri" },
        "pagina-harta": { hash: "#harta", label: "Harta literară" },
        "pagina-revista": { hash: "#revista", label: "Reviste digitale" },
        "pagina-numere-publicate": { hash: "#numere-publicate", label: "Numere publicate" },
        "pagina-informatii-adeverinte": { hash: "#informatii-adeverinte", label: "Adeverințe de publicare" },
        "pagina-reguli-publicare": { hash: "#reguli-publicare", label: "Regulament editorial" }
    };
    if (etichete[paginaId]) return etichete[paginaId];
    const key = String(paginaId || "").replace(/^pagina-/, "");
    const collections = typeof EDUCATION_COLLECTIONS !== "undefined" ? EDUCATION_COLLECTIONS : [];
    const fisePages = typeof FISE_GIMNAZIU_CONFIG !== "undefined" ? FISE_GIMNAZIU_CONFIG.pages : [];
    const gasit = [...collections, ...fisePages].find(item => item.key === key);
    if (gasit) return { hash: `#${gasit.key}`, label: gasit.title };
    const paginaEl = document.getElementById?.(paginaId);
    const titlu = paginaEl?.querySelector?.(".editorial-title")?.textContent?.trim();
    if (titlu && key) return { hash: `#${key}`, label: titlu };
    return { hash: "#acasa", label: "Acasă" };
}

function seteazaOrigineNavigare(origine) {
    origineInapoiInAsteptare = origine ? { ...origine, ts: Date.now() } : null;
}

if (typeof window !== "undefined") {
    window.obtineInfoPaginaNavigare = obtineInfoPaginaNavigare;
    window.seteazaOrigineNavigare = seteazaOrigineNavigare;
}

function actualizeazaButonInapoi(paginaEl, paginaId) {
    const backLink = paginaEl?.querySelector?.(".editorial-back");
    if (!backLink) return;
    if (!backLink.dataset) backLink.dataset = {};
    if (!backLink.dataset.defaultBackHref) {
        backLink.dataset.defaultBackHref = backLink.getAttribute?.("href") || "#acasa";
        backLink.dataset.defaultBackLabel = (backLink.textContent || "").trim();
    }
    const override = suprascrieriInapoi.get(paginaId);
    if (override && override.hash && override.label) {
        backLink.setAttribute?.("href", override.hash);
        backLink.textContent = `← ${override.label}`;
        if (override.regionKey) backLink.dataset.dynamicBackRegion = override.regionKey;
        else delete backLink.dataset.dynamicBackRegion;
    } else {
        backLink.setAttribute?.("href", backLink.dataset.defaultBackHref);
        backLink.textContent = backLink.dataset.defaultBackLabel;
        delete backLink.dataset.dynamicBackRegion;
    }
}

function afiseazaPagina(hash = window.location.hash) {

    const ancora = hash.replace("#", "") || "acasa";
    const fisePages = typeof FISE_GIMNAZIU_CONFIG !== "undefined" ? FISE_GIMNAZIU_CONFIG.pages : [];
    const pagini = {
        ...Object.fromEntries([...EDUCATION_COLLECTIONS.map(collection => collection.key), ...fisePages.map(page => page.key), ...EDUCATION_STATIC_ROUTES].map(key => [key, 'pagina-' + key])),
        acasa: "pagina-acasa",
        elevi: "pagina-elevi",
        profesori: "pagina-profesori",
        "scoala-altfel": "pagina-scoala-altfel",
        jocuri: "pagina-quiz",
        "profesor-ai": "pagina-profesor-ai",
        abonamente: "pagina-abonamente",
        ajutor: "pagina-ajutor",
        contact: "pagina-contact",
        "rezumate-literare": "pagina-elevi",
        "biblioteca-vizuala": "pagina-elevi",
        "fise-gimnaziu-elevi": "pagina-elevi",
        "evaluarea-nationala": "pagina-elevi",
        "exercitii-recapitulari": "pagina-elevi",
        "fise-gimnaziu-profesori": "pagina-profesori",
        "teste-evaluari": "pagina-profesori",
        "adaptari-ces": "pagina-profesori",
        "analiza-diagnoza": "pagina-profesori",
        "planificare-remediala": "pagina-profesori",
        "fise-remediale": "pagina-profesori",
        "planificari-proiectari": "pagina-profesori",
        "escape-games": "pagina-scoala-altfel",
        "vanatori-comori": "pagina-scoala-altfel",
        "clase-mici": "pagina-scoala-altfel",
        "pachete-profesori": "pagina-scoala-altfel",
        "despre-noi": "pagina-acasa",
        functionalitati: "pagina-acasa",
        "how-to": "pagina-acasa",
        limba: "pagina-limba",
        "limba-clasa-5": "pagina-limba",
        "limba-clasa-6": "pagina-limba",
        "limba-clasa-7": "pagina-limba",
        "limba-clasa-8": "pagina-limba",
        literatura: "pagina-literatura",
        carti: "pagina-carti",
        poezie: "pagina-literatura",
        proza: "pagina-literatura",
        teatru: "pagina-literatura",
        quiz: "pagina-quiz",
        harta: "pagina-harta",
        revista: "pagina-revista",
        "numere-publicate": "pagina-numere-publicate"
    };

    const paginaId = ancora.startsWith('carte-')
        ? 'pagina-carti'
        : ancora.startsWith('autor-')
            ? 'pagina-literatura'
            : (pagini[ancora] || "pagina-acasa");

    const paginaAnterioara = paginaActivaCurenta;
    const origineBruta = origineInapoiInAsteptare;
    origineInapoiInAsteptare = null;
    const origine = origineBruta && (!origineBruta.ts || (Date.now() - origineBruta.ts) < 1500) ? origineBruta : null;

    if (paginaAnterioara && paginaAnterioara !== paginaId) {
        if (typeof inchideAutorPopup === "function") inchideAutorPopup();
        if (paginaId === "pagina-acasa") {
            suprascrieriInapoi.clear();
        } else if (origine?.isBack) {
            suprascrieriInapoi.delete(paginaAnterioara);
        } else if (origine?.isReset) {
            suprascrieriInapoi.clear();
            if (paginaAnterioara === "pagina-acasa" && ["pagina-quiz", "pagina-revista"].includes(paginaId)) {
                suprascrieriInapoi.set(paginaId, { fromPageId: "pagina-acasa", hash: "#acasa", label: "Acasă" });
            }
        } else if (origine?.fromPageId && origine.fromPageId !== paginaId && origine.hash && origine.label) {
            if (suprascrieriInapoi.get(origine.fromPageId)?.fromPageId === paginaId) {
                suprascrieriInapoi.delete(origine.fromPageId);
            }
            suprascrieriInapoi.set(paginaId, {
                fromPageId: origine.fromPageId,
                hash: origine.hash,
                label: origine.label,
                regionKey: origine.regionKey || ""
            });
        } else {
            const overrideAnterior = suprascrieriInapoi.get(paginaAnterioara);
            const overrideTargetId = overrideAnterior?.fromPageId || pagini[(overrideAnterior?.hash || "").replace(/^#/, "")];
            if (overrideAnterior && (overrideTargetId === paginaId || overrideAnterior.hash === `#${ancora}`)) {
                suprascrieriInapoi.delete(paginaAnterioara);
            }
        }
    }
    paginaActivaCurenta = paginaId;

    if (paginaId === "pagina-quiz") window.QuizLeaderboard?.refresh?.();
    const esteRutaPrincipala = [
        "acasa", "elevi", "profesori", "scoala-altfel", "jocuri", "profesor-ai", "abonamente", "ajutor", "contact",
        "limba",
        "literatura",
        "carti",
        "quiz",
        "harta",
        "revista",
        "numere-publicate"
    ].includes(ancora) || [...EDUCATION_COLLECTIONS.map(item => item.key), ...fisePages.map(page => page.key), ...EDUCATION_STATIC_ROUTES].includes(ancora);

    document.querySelectorAll(".pagina").forEach(pagina => {
        const active = pagina.id === paginaId;
        if (!active) {
            pagina.querySelectorAll?.('details[open]').forEach(details => {
                details.open = false;
            });
        } else {
            actualizeazaButonInapoi(pagina, paginaId);
        }
        pagina.classList.toggle('activ', active);
    });
    if (paginaId === "pagina-harta" && origine?.isBack && origine.regionKey && typeof window.reselecteazaRegiuneHarta === "function") {
        window.requestAnimationFrame(() => window.reselecteazaRegiuneHarta(origine.regionKey));
    }
    document.querySelectorAll('nav details[open]').forEach(menu => { menu.open = false; });

    document.querySelectorAll('.nav-links a').forEach(link => {
        const target = (link.hash || '').slice(1);
        const studentRoute = ['pagina-limba', 'pagina-literatura', 'pagina-carti'].includes(paginaId) && target === 'elevi';
        const gameRoute = paginaId === 'pagina-quiz' && target === 'jocuri';
        const magazineRoute = paginaId === 'pagina-numere-publicate' && target === 'revista';
        const samePage = pagini[target] === paginaId;
        const homeLink = ancora === 'despre-noi' ? 'despre-noi' : 'acasa';
        const educationPage = EDUCATION_COLLECTIONS.find(collection => ancora === collection.key);
        const fisePage = fisePages.find(page => ancora === page.key);
        const materialRoute = educationPage?.parent === target || fisePage?.parent === target || (EDUCATION_STATIC_ROUTES.includes(ancora) && target === 'revista');
        const currentPage = samePage && (paginaId !== 'pagina-acasa' || target === homeLink);
        if (currentPage || studentRoute || gameRoute || magazineRoute || materialRoute) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
    });
    const element = document.getElementById(ancora);
    if (ancora.startsWith('carte-') && typeof deschideCarteaDinRuta === 'function') {
        window.requestAnimationFrame(deschideCarteaDinRuta);
        return;
    }
    if (ancora.startsWith('autor-') && typeof deschideAutorulDinRuta === 'function') {
        window.requestAnimationFrame(deschideAutorulDinRuta);
        return;
    }
    if (element?.matches('details.alma-category')) element.open = true;

    if (element && !esteRutaPrincipala) {
        window.requestAnimationFrame(
            () => element.scrollIntoView({ behavior: "smooth" })
        );
    } else {
        window.scrollTo(0, 0);
    }
}

window.addEventListener("hashchange", () => afiseazaPagina());
document.addEventListener("click", event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target?.closest?.('a[href^="#"]');
    if (!link) return;
    const href = link.getAttribute("href") || "";
    if (link.matches(".editorial-back")) {
        seteazaOrigineNavigare({
            isBack: true,
            regionKey: link.dataset?.dynamicBackRegion || ""
        });
        return;
    }
    if (href === window.location.hash) return;
    if (link.closest("nav, footer")) {
        seteazaOrigineNavigare({
            isReset: true,
            fromPageId: paginaActivaCurenta
        });
        return;
    }
    const activePage = link.closest(".pagina.activ");
    if (activePage && activePage.id) {
        const info = obtineInfoPaginaNavigare(activePage.id);
        seteazaOrigineNavigare({
            fromPageId: activePage.id,
            hash: info.hash,
            label: info.label
        });
    }
}, true);
afiseazaPagina();

incarcaAutori();
incarcaMaterialeLimba();
if (typeof initializeazaQuizPlayer === "function") initializeazaQuizPlayer();
if (typeof initializeazaAiAssistant === "function") initializeazaAiAssistant();
if (typeof incarcaQuizuri === "function") incarcaQuizuri();
if (typeof incarcaRevista === "function") incarcaRevista();
if (typeof initializeazaResurseEducationale === "function") initializeazaResurseEducationale();
if (typeof initializeazaFiseGimnaziu === "function") initializeazaFiseGimnaziu();

verificaSesiunea();

// ======================================================
// INITIALIZARE CĂUTARE
// ======================================================

const searchInput =
    document.getElementById(
        "searchInput"
    );


if (searchInput) {

    searchInput.addEventListener(
        "input",
        function () {

            cautaSite(
                this.value
            );

        }
    );

}


document.addEventListener(
    "click",
    function (event) {

        const container =
            document.querySelector(
                ".search-container"
            );

        const results =
            document.getElementById(
                "searchResults"
            );

        const accountMenu =
            document.querySelector(
                ".account-menu"
            );


        if (
            container &&
            results &&
            !container.contains(event.target) &&
            !searchToggle.contains(event.target)
        ) {

            container.classList.add(
                "ascuns"
            );

            searchToggle.setAttribute("aria-expanded", "false");
            results.classList.remove(
                "activ"
            );

        }

        if (
            accountMenu &&
            !accountMenu.contains(event.target)
        ) {
            accountMenu.removeAttribute("open");
        }

    }
);

console.log(
    "Site inițializat."
);

console.log(
    "Bucket PDF privat:",
    BUCKET
);

console.log(
    "Bucket imagini public:",
    IMAGINI_BUCKET
);

// ======================================================
// ACCESIBILITATE FORMULARE
// Asociază automat un <label> real câmpurilor generate dinamic
// care nu au deja unul. Eticheta este ascunsă doar vizual.
// ======================================================
(function initEticheteFormulare() {
    let formLabelCounter = 0;

    function textEticheta(control) {
        return (
            control.getAttribute("aria-label") ||
            control.getAttribute("placeholder") ||
            control.getAttribute("name") ||
            control.id ||
            (control.tagName === "SELECT" ? "Selectează o opțiune" : "Câmp formular")
        ).replace(/[-_]+/g, " ").trim();
    }

    function areEticheta(control) {
        if (control.closest("label")) return true;
        if (!control.id) return false;
        return Array.from(document.querySelectorAll("label[for]"))
            .some((label) => label.htmlFor === control.id);
    }

    function asiguraEtichete(root = document) {
        const selector = 'input:not([type="hidden"]):not([type="button"]):not([type="submit"]):not([type="reset"]):not([type="image"]), select, textarea';
        const controls = [];

        if (root.nodeType === 1 && root.matches?.(selector)) controls.push(root);
        if (root.querySelectorAll) controls.push(...root.querySelectorAll(selector));

        controls.forEach((control) => {
            if (areEticheta(control)) return;

            if (!control.id) {
                formLabelCounter += 1;
                control.id = `form-field-${formLabelCounter}`;
            }

            const label = document.createElement("label");
            label.className = "sr-only auto-form-label";
            label.htmlFor = control.id;
            label.textContent = textEticheta(control);
            control.parentNode?.insertBefore(label, control);
        });
    }

    const porneste = () => {
        asiguraEtichete(document);
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                mutation.addedNodes.forEach((node) => {
                    if (node.nodeType === 1) asiguraEtichete(node);
                });
            });
        });
        observer.observe(document.body, { childList: true, subtree: true });
    };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", porneste, { once: true });
    } else {
        porneste();
    }
})();
