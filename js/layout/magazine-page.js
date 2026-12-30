// Componentă de layout: magazine-page.js
const MAGAZINE_HTML = `

<div id="pagina-revista" class="pagina alma-page alma-editorial-page">

<section id="revista">

    ${almaEditorialMasthead({
        backHref: '#profesori',
        backLabel: 'Biblioteca profesorului',
        kicker: 'IDEILE MERITĂ ÎMPĂRTĂȘITE · PUBLICAȚII',
        title: 'Reviste digitale',
        lead: 'Consultă revista profesorilor și informațiile despre contribuții. Descoperă și creațiile originale ale elevilor.',
        headingTag: 'h1',
        ornament: 'magazine'
    })}

    <div class="alma-category-list alma-magazine-menu">
        ${almaCategory('revista-elevilor', 'Revista elevilor', 'Poezii, proză, compuneri, recenzii și desene.', 'book', [['Creații originale', 'Poezii, proză, compuneri, recenzii și desene.', '#creatii-elevi']])}
        ${almaCategory('revista-profesorilor', 'Revista profesorilor', 'Articole, cercetări și bune practici.', 'magazine', [['Numere publicate', 'Consultă arhiva revistei profesorilor.', '#numere-publicate'], ['Trimiterea unui material', 'Profesorii autentificați pot trimite PDF sau DOCX din Cont → Profilul meu, pentru revizuire.', null, 'Din profil'], ['Adeverințe de publicare', 'Informații despre adeverințe și stadiul funcției de emitere.', '#informatii-adeverinte'], ['Regulament editorial', 'Cum funcționează trimiterea, verificarea și publicarea contribuțiilor.', '#reguli-publicare']] )}
    </div>

</section>

</div>

<div id="pagina-numere-publicate" class="pagina alma-page alma-editorial-page">
<section id="numere-publicate">
    ${almaEditorialMasthead({
        backHref: '#revista',
        backLabel: 'Reviste digitale',
        kicker: 'REVISTA PROFESORILOR · ARHIVĂ',
        title: 'Numere publicate',
        lead: 'Consultă și citește numerele publicate ale revistei profesorilor.',
        headingTag: 'h1',
        ornament: 'magazine'
    })}
    <div id="listaNumereRevistaSite" class="revista-lista">
        <p>Se încarcă...</p>
    </div>

</section>

</div>

</main>
`;
