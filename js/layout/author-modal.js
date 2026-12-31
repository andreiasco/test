// Componentă de layout: author-modal.js
const AUTHOR_MODAL_HTML = `

<div
    id="autorPopupModal"
    class="autor-popup-modal ascuns"
    role="dialog"
    aria-modal="true"
    aria-labelledby="autorPopupTitlu">

    <div class="autor-popup-box">
        <div class="autor-popup-topbar">
            <button
                type="button"
                id="autorPopupBack"
                class="autor-popup-back ascuns"
                onclick="intoarceDinAutorPopup()"></button>
            <button
                type="button"
                class="autor-popup-inchide"
                onclick="inchideAutorPopup()"
                aria-label="Închide autorul">×</button>
        </div>
        <div id="autorPopupContent"></div>
    </div>

</div>
`;
