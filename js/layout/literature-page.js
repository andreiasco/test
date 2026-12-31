// Componentă de layout: literature-page.js
const LITERATURE_HTML = `

<div id="pagina-literatura" class="pagina alma-page alma-editorial-page">


<section id="literatura">
    ${almaEditorialMasthead({
        backHref: '#elevi',
        backLabel: 'Biblioteca elevului',
        kicker: 'BIBLIOTECA DUPĂ AUTORI · ARHIVĂ LITERARĂ',
        title: 'Autori și operele lor',
        lead: 'Descoperă autorii de poezie, proză și dramă, biografiile și resursele asociate operelor lor.',
        ornament: 'book'
    })}
    <div class="book-genre-nav" role="navigation" aria-label="Genuri literare">
        <button type="button" class="book-genre-pill" onclick="document.getElementById('poezie')?.scrollIntoView({ behavior: 'smooth', block: 'start' })">Poezie</button>
        <button type="button" class="book-genre-pill" onclick="document.getElementById('proza')?.scrollIntoView({ behavior: 'smooth', block: 'start' })">Proză</button>
        <button type="button" class="book-genre-pill" onclick="document.getElementById('teatru')?.scrollIntoView({ behavior: 'smooth', block: 'start' })">Dramă</button>
    </div>
</section>

<section id="poezie">

    <h2 class="book-genre-title editorial-section-title">
        <span class="book-genre-icon">${almaIcon('poetry')}</span><span>Poezie</span>
    </h2>

    <p class="subtitlu">
        Poezia exprimă sentimente și idei printr-un limbaj artistic.
    </p>

    <div
        class="cards"
        id="poezieCards">
    </div>

</section>


<section id="proza">

    <h2 class="book-genre-title editorial-section-title">
        <span class="book-genre-icon">${almaIcon('prose')}</span><span>Proză</span>
    </h2>

    <p class="subtitlu">
        Romanul, nuvela, povestirea și basmul sunt forme importante ale prozei.
    </p>

    <div
        class="cards"
        id="prozaCards">
    </div>

</section>


<section id="teatru">

    <h2 class="book-genre-title editorial-section-title">
        <span class="book-genre-icon">${almaIcon('drama')}</span><span>Dramă</span>
    </h2>

    <p class="subtitlu">
        Textele dramatice sunt construite în jurul personajelor și dialogului.
    </p>

    <div
        class="cards"
        id="teatruCards">
    </div>

</section>

</div>
<div id="pagina-carti" class="pagina alma-page alma-editorial-page">
    <section id="carti">
        ${almaEditorialMasthead({
            backHref: '#elevi',
            backLabel: 'Biblioteca elevului',
            kicker: 'BIBLIOTECA DUPĂ TITLU · ARHIVĂ LITERARĂ',
            title: 'Opere literare',
            lead: 'Proză, poezie și dramă, ordonate alfabetic. Selectează o operă pentru rezumate, analize literare și materiale asociate.',
            ornament: 'book'
        })}
        <div id="listaCarti" class="book-list"><p>Se încarcă operele...</p></div>
    </section>
</div>
`;
