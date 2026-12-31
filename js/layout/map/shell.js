// Structura paginii Hartă, fără traseele SVG.
const MAP_PREFIX_HTML = `

<div id="pagina-harta" class="pagina alma-page alma-editorial-page">

<section id="harta">

    ${almaEditorialMasthead({
        backHref: '#acasa',
        backLabel: 'Acasă',
        kicker: 'GEOGRAFIE LITERARĂ · ROMÂNIA',
        title: 'Harta regiunilor istorice 🗺️',
        lead: 'Explorează regiunile istorice ale României și autorii asociați fiecărei zone.',
        headingTag: 'h1',
        ornament: 'map'
    })}

    <div class="harta-layout">
        <div class="harta-canvas">
            <svg class="harta-compass-ornament" viewBox="0 0 120 120" fill="none" aria-hidden="true">
                <circle cx="60" cy="60" r="46" stroke="currentColor" stroke-width="0.9" stroke-dasharray="3 4"/>
                <circle cx="60" cy="60" r="34" stroke="currentColor" stroke-width="0.8"/>
                <path d="M60 12v10M60 98v10M12 60h10M98 60h10" stroke="currentColor" stroke-width="0.9"/>
                <path d="M60 22l7 31 31 7-31 7-7 31-7-31-31-7 31-7 7-31Z" stroke="currentColor" stroke-width="1.15" stroke-linejoin="round"/>
                <circle cx="60" cy="60" r="4" fill="currentColor" fill-opacity="0.45"/>
            </svg>
            <svg viewBox="0 0 2000 1400" class="romania-map" role="group" aria-label="Harta interactivă a regiunilor istorice ale României">

                <g id="romania-regions">

                    `;
const MAP_SUFFIX_HTML = `

                </g>
                <g class="map-region-labels-svg" aria-hidden="true">
                    <text x="280" y="826">BANAT</text>
                    <text x="371" y="437">CRIȘANA</text>
                    <text x="693" y="133" font-size="29">MARAMUREȘ</text>
                    <text x="850" y="568">TRANSILVANIA</text>
                    <text x="670" y="1105">OLTENIA</text>
                    <text x="1206" y="1054">MUNTENIA</text>
                    <text x="1728" y="1057" transform="rotate(-78 1728 1057)">DOBROGEA</text>
                    <text x="1411" y="448">MOLDOVA</text>
                    <text x="1090" y="173" font-size="29">BUCOVINA</text>
                </g>
            </svg>
        </div>
            <aside id="hartaPopup" class="harta-popup is-empty" aria-labelledby="hartaPopupTitlu">
                <p class="harta-panel-eyebrow">DESCOPERĂ ROMÂNIA</p>
                <button type="button" class="harta-popup-inchide" aria-label="Închide popup-ul">×</button>
                <h3 id="hartaPopupTitlu">Fiecare regiune are o poveste</h3>
                <div id="hartaPopupLista" aria-live="polite"><p>Selectează o regiune de pe hartă pentru a descoperi autorii și locurile în care <span class='harta-birth-phrase'>s-au născut.</span></p></div>
            </aside>
    </div>

</section>

</div>
`;
