// ======================================================
// DESCHIDE PDF PRIVAT CU URL SEMNAT
// ======================================================

async function deschidePDF(pdfUrl) {

    if (!pdfUrl) {

        alert(
            "PDF-ul nu există."
        );

        return;
    }

    try {

        const { data: sesiuneData, error: sesiuneError } =
            await supabaseClient.auth.getSession();

        if (sesiuneError) {
            throw sesiuneError;
        }

        if (!sesiuneData.session) {
            alert("Autentifică-te pentru a deschide materialul.");
            afiseazaLogin();
            return;
        }

        const cale =
            obtineCalePDF(pdfUrl);

        if (!cale) {

            alert(
                "Nu am putut identifica fișierul PDF."
            );

            return;
        }


        const {
            data,
            error
        } =
            await supabaseClient
                .storage
                .from(BUCKET)
                .createSignedUrl(
                    cale,
                    5 * 60
                );


        if (error) {

            console.error(
                "Eroare URL semnat:",
                error
            );

            alert(
                "Nu am putut deschide PDF-ul: " +
                error.message
            );

            return;
        }


        if (
            !data ||
            !data.signedUrl
        ) {

            console.error(
                "Nu există signedUrl:",
                data
            );

            alert(
                "Supabase nu a returnat URL-ul PDF-ului."
            );

            return;
        }


        await deschidePrevizualizarePDF(data.signedUrl, true);


    } catch (error) {

        console.error(
            "Eroare deschidere PDF:",
            error
        );

        alert(
            "A apărut o eroare la deschiderea PDF-ului: " +
            error.message
        );

    }

}

let pdfPreviewRenderId = 0;
let pdfPreviewDownloadUrl = "";
let pdfPreviewDownloadName = "material.pdf";
let pdfPreviewDownloadBlob = null;
let pdfPreviewDocument = null;

async function deschidePrevizualizarePDF(signedUrl, esteAutentificat = false, downloadName = "material.pdf") {
    const modal = document.getElementById("pdfPreviewModal");
    const pages = document.getElementById("pdfPreviewPages");
    const titlu = document.getElementById("pdfPreviewTitlu");
    const downloadButton = document.getElementById("pdfPreviewDownload");
    if (!modal || !pages || !downloadButton || !window.pdfjsLib) {
        return;
    }

    const renderId = ++pdfPreviewRenderId;
    if (pdfPreviewDocument) {
        pdfPreviewDocument.destroy?.();
        pdfPreviewDocument = null;
    }
    pdfPreviewDownloadUrl = esteAutentificat ? signedUrl : "";
    pdfPreviewDownloadName = downloadName || "material.pdf";
    pdfPreviewDownloadBlob = null;
    downloadButton.classList.toggle("ascuns", !esteAutentificat);
    titlu.textContent = esteAutentificat ? "Vizualizare material" : "Previzualizare material";
    pages.innerHTML = "<p class=\"pdf-preview-loading\">Se încarcă previzualizarea...</p>";
    modal.classList.remove("ascuns");
    document.body.style.overflow = "hidden";

    try {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc =
            "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

        const response = await fetch(signedUrl);
        if (!response.ok) {
            throw new Error("PDF-ul nu a putut fi încărcat.");
        }

        const documentData = await response.arrayBuffer();
        if (renderId !== pdfPreviewRenderId) return;
        if (esteAutentificat) {
            pdfPreviewDownloadBlob = new Blob([documentData], { type: "application/pdf" });
        }
        const pdf = await window.pdfjsLib.getDocument({ data: documentData.slice(0) }).promise;
        if (renderId !== pdfPreviewRenderId) {
            pdf.destroy?.();
            return;
        }
        pdfPreviewDocument = pdf;
        pages.innerHTML = "";

        const numarPaginiAfisate = esteAutentificat ? pdf.numPages : Math.min(pdf.numPages, 1);
        for (let pageNumber = 1; pageNumber <= numarPaginiAfisate; pageNumber += 1) {
            if (renderId !== pdfPreviewRenderId) {
                return;
            }

            const page = await pdf.getPage(pageNumber);
            if (renderId !== pdfPreviewRenderId) {
                return;
            }
            const initialViewport = page.getViewport({ scale: 1 });
            const availableWidth = Math.max(pages.clientWidth - 32, 1);
            const scale = Math.min(1.5, availableWidth / initialViewport.width);
            const viewport = page.getViewport({ scale });
            const pageWrapper = document.createElement("div");
            const canvas = document.createElement("canvas");
            const context = canvas.getContext("2d", { alpha: false });
            pageWrapper.className = "pdf-preview-page-wrapper";
            if (!esteAutentificat) {
                pageWrapper.style.maxHeight = `${Math.ceil(viewport.height * .25)}px`;
            }
            canvas.width = Math.ceil(viewport.width);
            canvas.height = Math.ceil(viewport.height);
            canvas.className = "pdf-preview-page";
            canvas.setAttribute("aria-label", `Pagina ${pageNumber} din ${pdf.numPages}`);
            pageWrapper.appendChild(canvas);
            pages.appendChild(pageWrapper);

            await page.render({ canvasContext: context, viewport }).promise;
        }

        if (renderId !== pdfPreviewRenderId) return;

        if (!esteAutentificat) {
            const notice = document.createElement("div");
            notice.className = "pdf-preview-notice";
            notice.innerHTML = `
                <strong>Previzualizare limitată</strong>
                <span>Autentifică-te pentru a deschide materialul complet.</span>
                <button type="button" onclick="inchidePrevizualizarePDF(); afiseazaLogin()">Autentificare</button>
            `;
            pages.appendChild(notice);
        }
    } catch (error) {
        if (renderId !== pdfPreviewRenderId) return;
        console.error("Eroare previzualizare PDF:", error);
        pages.innerHTML = "<p class=\"pdf-preview-error\">Nu am putut încărca previzualizarea acestui material.</p>";
    }
}

function inchidePrevizualizarePDF() {
    const modal = document.getElementById("pdfPreviewModal");
    const pages = document.getElementById("pdfPreviewPages");
    if (!modal || !pages) {
        return;
    }

    pdfPreviewRenderId += 1;
    pdfPreviewDownloadUrl = "";
    pdfPreviewDownloadName = "material.pdf";
    pdfPreviewDownloadBlob = null;
    if (pdfPreviewDocument) {
        pdfPreviewDocument.destroy?.();
        pdfPreviewDocument = null;
    }
    pages.replaceChildren();
    modal.classList.add("ascuns");
    const autorModal = document.getElementById("autorPopupModal");
    if (!autorModal || autorModal.classList.contains("ascuns")) {
        document.body.style.overflow = "";
    }
}

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        const modal = document.getElementById("pdfPreviewModal");
        if (modal && !modal.classList.contains("ascuns")) {
            inchidePrevizualizarePDF();
        }
    }
});

async function descarcaPDFPrevizualizat() {
    if (!pdfPreviewDownloadUrl && !pdfPreviewDownloadBlob) {
        return;
    }

    try {
        let blob = pdfPreviewDownloadBlob;
        if (!blob) {
            const response = await fetch(pdfPreviewDownloadUrl);
            if (!response.ok) {
                throw new Error("PDF-ul nu a putut fi descărcat.");
            }
            blob = await response.blob();
        }

        const blobUrl = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = blobUrl;
        link.download = pdfPreviewDownloadName || "material.pdf";
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
    } catch (error) {
        console.error("Eroare descărcare PDF:", error);
        alert("Nu am putut descărca materialul.");
    }
}

async function obtineURLSemnat(valoare, optiuni = {}) {

    const { data: sesiuneData, error: sesiuneError } =
        await supabaseClient.auth.getSession();

    if (sesiuneError) {
        throw sesiuneError;
    }

    if (!sesiuneData.session) {
        afiseazaLogin();
        throw new Error("Autentificarea este necesară pentru descărcare.");
    }

    const cale = obtineCalePDF(valoare);

    if (!cale) {
        throw new Error("Nu am putut identifica fișierul din Storage.");
    }

    const { data, error } =
        await supabaseClient
            .storage
            .from(BUCKET)
            .createSignedUrl(cale, 5 * 60, optiuni);

    if (error) {
        throw error;
    }

    if (!data || !data.signedUrl) {
        throw new Error("Supabase nu a returnat URL-ul semnat.");
    }

    return data.signedUrl;
}

async function descarcaRezumatWord(wordUrl) {

    if (!wordUrl) {
        alert("Rezumatul Word nu există.");
        return;
    }

    try {
        const { data: sesiuneData, error: sesiuneError } =
            await supabaseClient.auth.getSession();

        if (sesiuneError) {
            throw sesiuneError;
        }

        if (!sesiuneData.session) {
            afiseazaLogin();
            return;
        }

        const urlSemnat =
            await obtineURLSemnat(wordUrl, { download: true });

        const link = document.createElement("a");
        link.href = urlSemnat;
        link.download = "rezumat.docx";
        document.body.appendChild(link);
        link.click();
        link.remove();

    } catch (error) {
        console.error("Eroare descărcare rezumat Word:", error);
        alert("Nu am putut descărca rezumatul Word.");
    }
}


// ======================================================
