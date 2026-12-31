// Componentă de layout: language-page.js
const LANGUAGE_HTML = `

<div id="pagina-limba" class="pagina alma-page alma-editorial-page">


<section id="limba">
    ${almaEditorialMasthead({
        backHref: '#elevi',
        backLabel: 'Biblioteca elevului',
        kicker: 'LIMBA ROMÂNĂ · CLASELE V–VIII',
        title: 'Limba română',
        lead: 'Alege clasa pentru a consulta capitolele și materialele disponibile de gramatică, vocabular și comunicare.',
        headingTag: 'h1',
        ornament: 'sheets'
    })}

    <div class="cards clase-limba-selectie">

        <a class="card clasa-limba-box" href="#limba-clasa-5">
            <div class="icon">V</div>
            <h3>Clasa a V-a</h3>
            <p>Capitole și materiale pentru clasa a V-a.</p>
        </a>

        <a class="card clasa-limba-box" href="#limba-clasa-6">
            <div class="icon">VI</div>
            <h3>Clasa a VI-a</h3>
            <p>Capitole și materiale pentru clasa a VI-a.</p>
        </a>

        <a class="card clasa-limba-box" href="#limba-clasa-7">
            <div class="icon">VII</div>
            <h3>Clasa a VII-a</h3>
            <p>Capitole și materiale pentru clasa a VII-a.</p>
        </a>

        <a class="card clasa-limba-box" href="#limba-clasa-8">
            <div class="icon">VIII</div>
            <h3>Clasa a VIII-a</h3>
            <p>Capitole și materiale pentru clasa a VIII-a.</p>
        </a>

    </div>

</section>

<div id="limbaClase"></div>

</div>
`;
