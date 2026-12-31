function randareResurseOpera(opera) {
                const areRezumat =
                    !!opera.pdf;

                const areAnalizaLiterara =
                    !!opera.pdf_analiza_literara;

                const areValori =
                    !!opera.pdf_valori_morale;

                const areCaracterizare =
                    !!opera.pdf_caracterizare;

                const areRezumatWord =
                    !!opera.rezumat_word;

                const linkFilmSigur = typeof sanitizeazaUrlExtern === "function" ? sanitizeazaUrlExtern(opera.link_film) : "";
                const linkAudiobookSigur = typeof sanitizeazaUrlExtern === "function" ? sanitizeazaUrlExtern(opera.link_audiobook) : "";
                const linkTestLecturaSigur = typeof sanitizeazaUrlExtern === "function" ? sanitizeazaUrlExtern(opera.link_test_lectura) : "";

                const areLinkFilm = !!linkFilmSigur;
                const areLinkAudiobook = !!linkAudiobookSigur;
                const areLinkTestLectura = !!linkTestLecturaSigur;

                const areImaginePersonaje =
                    !!opera.personaje_instagram;

                const esteDocumentInstagram =
                    /\.pdf(?:$|[?#])/i.test(opera.personaje_instagram || "");


                if (
                    !areRezumat &&
                    !areAnalizaLiterara &&
                    !areValori &&
                    !areCaracterizare &&
                    !areRezumatWord &&
                    !areLinkFilm &&
                    !areLinkAudiobook &&
                    !areLinkTestLectura &&
                    !areImaginePersonaje
                ) {

                    return "";

                }


                let butoane = "";


                if (areRezumat) {

                    butoane += `

                        <button
                            class="opera-btn"
                            type="button"
                            onclick='deschidePDF(${escapeHTML(JSON.stringify(opera.pdf))})'>

                            📕 Rezumat

                        </button>

                    `;

                }

                if (areAnalizaLiterara) {

                    butoane += `

                        <button
                            class="opera-btn"
                            type="button"
                            onclick='deschidePDF(${escapeHTML(JSON.stringify(opera.pdf_analiza_literara))})'>

                            📚 Analiză literară

                        </button>

                    `;

                }


                if (areValori) {

                    butoane += `

                        <button
                            class="opera-btn"
                            type="button"
                            onclick='deschidePDF(${escapeHTML(JSON.stringify(opera.pdf_valori_morale))})'>

                            ❤️ Valori morale

                        </button>

                    `;

                }


                if (areCaracterizare) {

                    butoane += `

                        <button
                            class="opera-btn"
                            type="button"
                            onclick='deschidePDF(${escapeHTML(JSON.stringify(opera.pdf_caracterizare))})'>

                            👤 Personaje și semnificații

                        </button>

                    `;

                }

                if (areRezumatWord) {

                    butoane += `

                        <button
                            class="opera-btn"
                            type="button"
                            onclick='descarcaRezumatWord(${escapeHTML(JSON.stringify(opera.rezumat_word))})'>

                            📄 Descarcă rezumatul Word

                        </button>

                    `;

                }

                if (areLinkFilm) {
                    butoane += `
                        <a class="opera-link" href="${escapeHTML(linkFilmSigur)}" target="_blank" rel="noopener noreferrer">🎬 Film</a>
                    `;
                }

                if (areLinkAudiobook) {
                    butoane += `
                        <a class="opera-link" href="${escapeHTML(linkAudiobookSigur)}" target="_blank" rel="noopener noreferrer">🎧 Audiobook</a>
                    `;
                }

                if (areLinkTestLectura) {
                    butoane += `
                        <a class="opera-link" href="${escapeHTML(linkTestLecturaSigur)}" target="_blank" rel="noopener noreferrer">📝 Test de lectură</a>
                    `;
                }

                const personajeInstagramHTML = areImaginePersonaje &&
                    !esteDocumentInstagram
                    ? `
                        <div class="personaje-instagram">
                            <img src="${escapeHTML(opera.personaje_instagram)}" alt="Personajele din ${escapeHTML(opera.titlu)}" loading="lazy">
                        </div>
                    `
                    : "";

                if (esteDocumentInstagram) {
                    butoane += `

                        <button
                            class="opera-btn personaje-instagram-btn"
                            type="button"
                            onclick='deschidePDF(${escapeHTML(JSON.stringify(opera.personaje_instagram))})'>

                            📷 Instagramul personajelor

                        </button>

                    `;
                }


                return `

                    <details class="opera">

                        <summary class="opera-titlu">
                            📖 ${escapeHTML(opera.titlu)}
                        </summary>

                        <div class="opera-resurse">

                            ${personajeInstagramHTML}

                            ${butoane}

                        </div>

                    </details>

                `;

}

// ======================================================
// ÎNCARCĂ AUTORII PE SITE
// ======================================================

async function incarcaAutori() {

    const containere = {
        poezie: document.getElementById("poezieCards"),
        proza: document.getElementById("prozaCards"),
        teatru: document.getElementById("teatruCards")
    };


    if (!containere.poezie || !containere.proza || !containere.teatru) {
        return;
    }


    Object.values(containere).forEach(container => {
        container.innerHTML =
            "<p style='text-align:center'>Se încarcă autorii...</p>";
    });


    try {

        const {
            data: autori,
            error: eroareAutori
        } =
            await supabaseClient
                .from("autori")
                .select("*")
                .order("nume", {
                    ascending: true
                });


        if (eroareAutori) {

            stareBibliotecaCarti("Nu am putut încărca autorii.");
            console.error(
                eroareAutori
            );

            Object.values(containere).forEach(container => {
                container.innerHTML =
                    "<p style='color:#c62828;text-align:center'>" +
                    "Nu am putut încărca autorii." +
                    "</p>";
            });

            return;
        }


        const {
            data: opere,
            error: eroareOpere
        } =
            await supabaseClient
                .from("opere")
                .select("*")
                .order("titlu", {
                    ascending: true
                });


        if (eroareOpere) {

            stareBibliotecaCarti("Nu am putut încărca operele.");
            console.error(
                eroareOpere
            );

            Object.values(containere).forEach(container => {
                container.innerHTML =
                    "<p style='color:#c62828;text-align:center'>" +
                    "Nu am putut încărca operele." +
                    "</p>";
            });

            return;
        }

        pregatesteDateCautare(
            autori,
            opere
        );

        initializeazaHarta(autori);
        randareBibliotecaCarti(autori || [], opere || []);

        const carduri = {
            poezie: [],
            proza: [],
            teatru: []
        };


        for (
            const autor of autori || []
        ) {

            const opereAutor =
                (opere || []).filter(
                    opera =>
                        String(opera.autor_id) ===
                        String(autor.id)
                );


            const opereHTML = [];


            for (
                const opera of opereAutor
            ) {

                const html = randareResurseOpera(opera);
                if (html) opereHTML.push(html);

            }


            if (
                opereHTML.length === 0
            ) {

                continue;

            }


            const pozaHTML =
                autor.poza
                    ? `

                    <img
                        src="${escapeHTML(autor.poza)}"
                        alt="${escapeHTML(autor.nume)}"
                        loading="lazy"
                        onerror="this.style.display='none';">

                    `
                    : "";


            const categorie =
                String(autor.categorie || "")
                    .trim()
                    .toLowerCase();

            if (!carduri[categorie]) {
                continue;
            }


            carduri[categorie].push(`

                <div class="card autor" id="autor-${autor.id}" onclick="deschideAutorPopup(event, this)">

                    <div class="portret">

                        ${pozaHTML}

                    </div>

                    <div class="autor-descriere">

                        <h3 class="autor-nume">
                            ${escapeHTML(autor.nume)}
                        </h3>

                        <p>
                            ${escapeHTML(autor.descriere || "Nu există încă o descriere pentru acest autor.")}
                        </p>

                    </div>

                    <div class="opera-list">

                        ${opereHTML.join("")}

                    </div>

                </div>

            `);

        }


        Object.entries(containere).forEach(([categorie, container]) => {
            container.innerHTML =
                carduri[categorie].length > 0
                    ? carduri[categorie].join("")
                    : "<p style='text-align:center'>" +
                    "Momentan nu există materiale disponibile." +
                    "</p>";
        });

        deschideAutorulDinRuta();


    } catch (error) {
        stareBibliotecaCarti("Nu am putut încărca biblioteca de cărți.");

        console.error(
            "Eroare încărcare autori:",
            error
        );

        Object.values(containere).forEach(container => {
            container.innerHTML =
                "<p style='color:#c62828;text-align:center'>" +
                "A apărut o eroare." +
                "</p>";
        });

    }
}


function stareBibliotecaCarti(message) {
    const list = document.getElementById('listaCarti');
    if (list) list.textContent = message;
}

function deschideAutorulDinRuta() {
    const hash = window.location.hash.slice(1);
    if (!hash.startsWith('autor-')) return;
    const autorId = decodeURIComponent(hash.slice('autor-'.length));
    const card = document.getElementById(`autor-${autorId}`);
    if (card) {
        card.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (typeof deschideAutorPopup === 'function') deschideAutorPopup(null, card);
    } else if (typeof navigheazaLaAutor === 'function' && typeof autoriHarta !== 'undefined' && autoriHarta.some(a => String(a.id) === autorId)) {
        navigheazaLaAutor(autorId);
    }
}

function deschideCarteaDinRuta() {
    const hash = window.location.hash.slice(1);
    if (!hash.startsWith('carte-')) return;
    const card = document.getElementById(hash);
    if (!card) return;
    const resources = card.querySelector('details.opera');
    if (resources) resources.open = true;
    card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    card.focus({ preventScroll: true });
}

function randareBibliotecaCarti(autori, opere) {
    const list = document.getElementById('listaCarti');
    if (!list) return;
    const authors = new Map(autori.map(autor => [String(autor.id), autor]));
    const sorted = [...opere].sort((a, b) => String(a.titlu || '').localeCompare(String(b.titlu || ''), 'ro', { sensitivity: 'base' }) || String(a.id).localeCompare(String(b.id)));
    const groups = new Map();
    sorted.forEach(opera => {
        const category = String(authors.get(String(opera.autor_id))?.categorie || '').trim().toLowerCase();
        const key = ['proza', 'poezie', 'teatru'].includes(category) ? category : 'alte';
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(opera);
    });
    const labels = { proza: 'Proză', poezie: 'Poezie', teatru: 'Dramă', alte: 'Alte opere' };
    const icons = { proza: 'prose', poezie: 'poetry', teatru: 'drama', alte: 'book' };
    const visibleGenres = Object.entries(labels).filter(([key]) => groups.has(key));
    const genreNav = visibleGenres.length > 1
        ? `<div class="book-genre-nav" role="navigation" aria-label="Categorii opere literare">${visibleGenres.map(([key, label]) => `<button type="button" class="book-genre-pill" onclick="document.getElementById('carti-gen-${key}')?.scrollIntoView({ behavior: 'smooth', block: 'start' })">${label} <span>${groups.get(key).length}</span></button>`).join('')}</div>`
        : '';
    list.innerHTML = (genreNav + visibleGenres.map(([key, label]) => {
        const works = groups.get(key);
        const cards = works.map(opera => {
            const autor = authors.get(String(opera.autor_id));
            const resources = randareResurseOpera(opera);
            const safeUrl = value => typeof sanitizeazaUrlExtern === 'function' ? sanitizeazaUrlExtern(value) : '';
            const resourceCount = [
                opera.pdf, opera.pdf_analiza_literara, opera.pdf_valori_morale,
                opera.pdf_caracterizare, opera.rezumat_word, opera.personaje_instagram,
                safeUrl(opera.link_film), safeUrl(opera.link_audiobook), safeUrl(opera.link_test_lectura)
            ].filter(Boolean).length;
            const id = 'carte-' + encodeURIComponent(String(opera.id));
            return `<article class="alma-feature-panel book-card" id="${escapeHTML(id)}" tabindex="-1">
                <div class="book-card-header">
                    <h3>${escapeHTML(opera.titlu)}</h3>
                    <div class="book-card-meta">
                        <p class="book-author">${escapeHTML(autor?.nume || 'Autor neprecizat')}</p>
                        ${resourceCount ? `<span class="book-resource-meta">${resourceCount === 1 ? '1 resursă' : `${resourceCount} resurse`}</span>` : ''}
                    </div>
                </div>
                <div class="book-card-body">
                    ${resources || '<p class="book-empty-resources">Nu sunt încă disponibile resurse pentru această operă.</p>'}
                    ${autor ? `<details class="book-author-info"><summary>Despre autor</summary><div class="book-author-bio">${autor.poza ? `<img src="${escapeHTML(autor.poza)}" alt="${escapeHTML(autor.nume)}" loading="lazy" onerror="this.style.display='none';">` : ''}<p>${escapeHTML(autor.descriere || 'Nu există încă o descriere pentru acest autor.')}</p></div></details>` : ''}
                </div>
            </article>`;
        }).join('');
        const countLabel = works.length === 1 ? '1 operă' : `${works.length} opere`;
        return `<div class="book-genre" role="region" aria-labelledby="carti-gen-${key}"><h2 id="carti-gen-${key}" class="book-genre-title"><span class="book-genre-icon">${almaIcon(icons[key])}</span><span>${label}</span><span class="book-genre-count">${countLabel}</span></h2><div class="book-list">${cards}</div></div>`;
    }).join('')) || '<p>Momentan nu există cărți disponibile.</p>';
    deschideCarteaDinRuta();
}
