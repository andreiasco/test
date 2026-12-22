// ======================================================
// BUTON SEARCH
// ======================================================

const searchToggle =
    document.getElementById("searchToggle");

const searchContainer =
    document.querySelector(".search-container");


if (searchToggle && searchContainer) {
    searchToggle.addEventListener("click", function () {

        searchContainer.classList.toggle("ascuns");
        searchToggle.setAttribute("aria-expanded", String(!searchContainer.classList.contains("ascuns")));

        if (!searchContainer.classList.contains("ascuns")) {

            const input = typeof searchInput !== "undefined" ? searchInput : document.getElementById("searchInput");
            input?.focus();

        }

    });
}


// ======================================================
// ESCAPE HTML
// ======================================================

function escapeHTML(text) {
    return String(text ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}

function sanitizeazaUrlExtern(url) {
    try {
        const parsed = new URL(String(url || "").trim());
        return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.href : "";
    } catch {
        return "";
    }
}

function golesteCampuri(...iduri) {

    iduri.forEach(id => {

        const element = document.getElementById(id);

        if (element) {
            element.value = "";
        }

    });
}


document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && searchContainer && !searchContainer.classList.contains('ascuns')) {
        searchContainer.classList.add('ascuns');
        searchToggle?.setAttribute('aria-expanded', 'false');
        searchToggle?.focus();
    }
});
