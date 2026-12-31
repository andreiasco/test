function paginaColectieEducationala(collection) {
    const filter = collection.fields.find(field => field.kind === 'select');
    const ornament = collection.parent === 'revista' ? 'magazine' : (collection.parent === 'profesori' ? 'teacher' : 'sheets');
    return `<div id="pagina-${collection.key}" class="pagina alma-page alma-editorial-page education-${collection.key}"><section id="${collection.key}">
        ${almaEditorialMasthead({
            backHref: '#' + collection.parent,
            backLabel: EDUCATION_PARENTS[collection.parent],
            kicker: `${EDUCATION_PARENTS[collection.parent].toUpperCase()} · COLECȚIE`,
            title: collection.title,
            lead: collection.intro,
            ornament
        })}
        <div class="education-filters" data-education-filters="${collection.key}">
            ${collection.parent !== 'revista' ? `<label>Clasa<select data-education-grade><option value="">Toate clasele</option>${[5,6,7,8].map(grade => `<option value="${grade}">Clasa a ${grade}-a</option>`).join('')}</select></label>` : ''}
            ${filter ? `<label>${filter.label}<select data-education-type="${filter.name}"><option value="">Toate</option>${filter.options.map(option => `<option>${option}</option>`).join('')}</select></label>` : ''}
            <label>Caută în colecție<input type="search" data-education-search placeholder="Titlu sau subiect..."></label>
        </div>
        <p class="editorial-count" data-education-count="${collection.key}" role="status"></p>
        <div class="education-list" data-education-list="${collection.key}"><p>Se încarcă...</p></div>
    </section></div>`;
}
function paginaFiseGimnaziu(page) {
    const types = FISE_GIMNAZIU_CONFIG.types.filter(type => page.allowedTypes.includes(type.key));
    const grades = [['5', 'V'], ['6', 'VI'], ['7', 'VII'], ['8', 'VIII']];
    return `<div id="pagina-${page.key}" class="pagina alma-page alma-editorial-page education-${page.key}"><section id="${page.key}">
        ${almaEditorialMasthead({
            backHref: '#' + page.parent,
            backLabel: EDUCATION_PARENTS[page.parent],
            kicker: `${EDUCATION_PARENTS[page.parent].toUpperCase()} · CLASELE V–VIII`,
            title: page.title,
            lead: page.intro,
            ornament: page.parent === 'profesori' ? 'teacher' : 'sheets'
        })}
        <div class="education-filters" data-fise-filters="${page.view}">
            <label>Clasa<select data-fise-grade><option value="">Toate clasele</option>${grades.map(([num, roman]) => `<option value="${num}">Clasa a ${roman}-a</option>`).join('')}</select></label>
            <label>Tip fișă<select data-fise-type><option value="">Toate</option>${types.map(type => `<option value="${type.key}">${type.plural}</option>`).join('')}</select></label>
            <label>Caută în fișe<input type="search" data-fise-search placeholder="Titlu, lecție sau fișier..."></label>
        </div>
        <p class="editorial-count" data-fise-count="${page.view}" role="status"></p>
        <div class="education-list" data-fise-list="${page.view}"><p>Se încarcă...</p></div>
        <div class="fise-load-more-wrap" data-fise-more="${page.view}"></div>
    </section></div>`;
}
const EDUCATION_PAGES_HTML = EDUCATION_COLLECTIONS.map(paginaColectieEducationala).join('')
    + (typeof FISE_GIMNAZIU_CONFIG !== 'undefined' ? FISE_GIMNAZIU_CONFIG.pages.map(paginaFiseGimnaziu).join('') : '')
    + `
<div id="pagina-informatii-adeverinte" class="pagina alma-page alma-editorial-page"><section id="informatii-adeverinte">
    ${almaEditorialMasthead({
        backHref: '#revista',
        backLabel: 'Reviste digitale',
        kicker: 'PUBLICAREA CONTRIBUȚIILOR',
        title: 'Adeverințe de publicare',
        lead: 'Ce oferă în prezent platforma și unde urmărești contribuția trimisă.',
        ornament: 'magazine'
    })}
    <article class="alma-feature-panel editorial-panel"><h2>Trimiterea unui material nu reprezintă o adeverință</h2><p>Profesorii pot trimite contribuții din Cont → Profilul meu. Materialele sunt revizuite înainte de publicare; starea unei contribuții este afișată în profil.</p>
    <h2>Emiterea adeverințelor</h2><p>Platforma nu emite și nu distribuie automat adeverințe individuale. O confirmare de trimitere sau acceptare nu este o adeverință.</p><a class="alma-text-link" href="#numere-publicate">Consultă numerele publicate</a></article>
</section></div>
<div id="pagina-reguli-publicare" class="pagina alma-page alma-editorial-page"><section id="reguli-publicare">
    ${almaEditorialMasthead({
        backHref: '#revista',
        backLabel: 'Reviste digitale',
        kicker: 'CUM FUNCȚIONEAZĂ CONTRIBUȚIILE',
        title: 'Trimitere și revizuire editorială',
        lead: 'Pașii disponibili în platformă pentru revista profesorilor.',
        ornament: 'magazine'
    })}
    <div class="education-steps"><article class="alma-feature-panel editorial-panel"><h2>1. Trimite contribuția</h2><p>Autentifică-te ca profesor, deschide Cont → Profilul meu și completează formularul pentru revistă, cu un fișier PDF sau DOCX.</p></article>
    <article class="alma-feature-panel editorial-panel"><h2>2. Urmărește revizuirea</h2><p>Administratorul verifică materialul și îl acceptă sau îl respinge. Urmărește starea contribuției în profilul tău.</p></article>
    <article class="alma-feature-panel editorial-panel"><h2>3. Consultă publicația</h2><p>Numerele revistei sunt publicate de administrator în arhivă. Acceptarea unui material nu publică automat un număr de revistă.</p><a class="alma-text-link" href="#numere-publicate">Deschide arhiva</a></article></div>
    <p class="alma-notice">Aceste explicații descriu funcțiile platformei. Un regulament editorial detaliat și termenele de publicare nu au fost anunțate pe site.</p>
</section></div>`;
