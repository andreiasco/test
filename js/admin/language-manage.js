// ======================================================
// ADMIN LIMBA ROMÂNĂ
// ======================================================

async function incarcaLimbaAdmin() {
    const lista = document.getElementById("listaLimbaAdmin");
    const select = document.getElementById("limbaMaterialCapitol");

    if (!lista) {
        return;
    }

    lista.innerHTML = "<p>Se încarcă...</p>";

    try {
        const { data: clase, error: claseError } = await supabaseClient
            .from("limba_clase").select("id, numar, titlu").order("numar");
        if (claseError) throw claseError;

        const { data: capitole, error: capitoleError } = await supabaseClient
            .from("limba_capitole").select("id, clasa_id, titlu, descriere, ordine")
            .order("ordine").order("titlu");
        if (capitoleError) throw capitoleError;

        const { data: materiale, error: materialeError } = await supabaseClient
            .from("limba_materiale").select("id, capitol_id, titlu, descriere, pdf, ordine, continut_ai")
            .order("ordine").order("titlu");
        if (materialeError) throw materialeError;

        if (select) {
            select.innerHTML = '<option value="">Selectează capitolul</option>';
            (capitole || []).forEach(capitol => {
                const clasa = (clase || []).find(item => String(item.id) === String(capitol.clasa_id));
                const option = document.createElement("option");
                option.value = capitol.id;
                option.textContent = `${clasa ? clasa.titlu : "Clasă"} - ${capitol.titlu}`;
                select.appendChild(option);
            });
        }

        lista.innerHTML = (clase || []).map(clasa => {
            const capitoleClasa = (capitole || []).filter(item => String(item.clasa_id) === String(clasa.id));
            return `<div class="admin-opera"><strong>${escapeHTML(clasa.titlu)}</strong>
                ${capitoleClasa.length ? capitoleClasa.map(capitol => {
                const materialeCapitol = (materiale || []).filter(item => String(item.capitol_id) === String(capitol.id));
                return `<div class="admin-autor"><h4>${escapeHTML(capitol.titlu)}</h4>
                        <p>${escapeHTML(capitol.descriere || "")}</p>
                        ${materialeCapitol.map(material => `<div>
                            <strong>${escapeHTML(material.titlu)}</strong> ${material.pdf ? "✔ PDF" : "✖ PDF lipsă"}
                            <span>${material.continut_ai ? " • 🤖 AI indexat" : " • ⚠ AI neindexat"}</span>
                            <input type="file" id="limbaMaterialNou-${material.id}" accept="application/pdf">
                            <button class="admin-btn" type="button" onclick="inlocuiesteMaterialLimba(${material.id})">Înlocuiește PDF</button>
                            <button class="admin-btn" type="button" onclick="indexeazaMaterialLimba(${material.id})">🤖 Indexează PDF pentru AI</button>
                            <button class="admin-btn sterge-opera-btn" type="button" onclick="stergeMaterialLimba(${material.id})">Șterge material</button>
                        </div>`).join("") || "<p>Nu există materiale.</p>"}
                        <button class="admin-btn sterge-opera-btn" type="button" onclick="stergeCapitolLimba(${capitol.id})">Șterge capitol</button>
                    </div>`;
            }).join("") : "<p>Nu există capitole.</p>"}
            </div>`;
        }).join("") || "<p>Nu există clase configurate.</p>";
    } catch (error) {
        console.error("Eroare încărcare admin Limba română:", error);
        lista.innerHTML = `<p style="color:var(--admin-error, #c62828)">${escapeHTML(error.message)}</p>`;
    }
}

async function adaugaCapitolLimba() {
    const clasaNumar = document.getElementById("limbaCapitolClasa").value;
    const titlu = document.getElementById("limbaCapitolTitlu").value.trim();
    const descriere = document.getElementById("limbaCapitolDescriere").value.trim();
    const ordine = Number(document.getElementById("limbaCapitolOrdine").value) || 0;
    const status = document.getElementById("limbaCapitolStatus");

    if (!clasaNumar || !titlu) {
        status.textContent = "Selectează clasa și completează titlul capitolului.";
        status.style.color = "var(--admin-error, #c62828)";
        return;
    }

    try {
        const user = await utilizatorAutentificat();
        if (!user) throw new Error("Trebuie să fii autentificat ca administrator.");
        const { data: clasa, error: clasaError } = await supabaseClient
            .from("limba_clase").select("id").eq("numar", Number(clasaNumar)).single();
        if (clasaError) throw clasaError;

        const { error } = await supabaseClient.from("limba_capitole").insert({
            clasa_id: clasa.id, titlu, descriere: descriere || null, ordine
        });
        if (error) throw error;
        status.textContent = "Capitolul a fost adăugat.";
        status.style.color = "var(--admin-success, #2e7d32)";
        golesteCampuri("limbaCapitolTitlu", "limbaCapitolDescriere", "limbaCapitolOrdine");
        await incarcaLimbaAdmin();
    } catch (error) {
        status.textContent = "Nu am putut adăuga capitolul: " + error.message;
        status.style.color = "var(--admin-error, #c62828)";
    }
}

let adaugaMaterialLimbaInCurs = false;

async function adaugaMaterialLimba() {
    if (adaugaMaterialLimbaInCurs) return;
    const capitolId = document.getElementById("limbaMaterialCapitol").value;
    const titlu = document.getElementById("limbaMaterialTitlu").value.trim();
    const descriere = document.getElementById("limbaMaterialDescriere").value.trim();
    const ordine = Number(document.getElementById("limbaMaterialOrdine").value) || 0;
    const fisier = document.getElementById("limbaMaterialPDF").files[0];
    const status = document.getElementById("limbaMaterialStatus");

    if (!capitolId || !titlu || !fisier || (fisier.type !== "application/pdf" && !/\.pdf$/i.test(fisier.name))) {
        status.textContent = "Selectează capitolul, titlul și un fișier PDF valid.";
        status.style.color = "var(--admin-error, #c62828)";
        return;
    }

    let cale = null;
    let dbSalvat = false;
    adaugaMaterialLimbaInCurs = true;
    try {
        const user = await utilizatorAutentificat();
        if (!user) throw new Error("Trebuie să fii autentificat ca administrator.");
        status.textContent = "Se citește PDF-ul pentru Profesorul AI...";
        let continutAI = "";
        try {
            continutAI = await extrageTextDinFisierPDF(fisier);
        } catch (pdfError) {
            console.warn("PDF-ul de limbă nu a putut fi indexat pentru AI:", pdfError);
        }
        const nume = fisier.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9._-]/g, "_");
        cale = `limba/${capitolId}/${Date.now()}_${nume}`;
        const { error: uploadError } = await supabaseClient.storage.from(BUCKET).upload(cale, fisier, { contentType: "application/pdf", upsert: false });
        if (uploadError) throw uploadError;
        const { data: materialNou, error } = await supabaseClient.from("limba_materiale").insert({
            capitol_id: Number(capitolId), titlu, descriere: descriere || null, pdf: `storage://${BUCKET}/${cale}`, ordine, continut_ai: continutAI || null
        }).select("id").single();
        if (error) throw error;
        dbSalvat = true;
        if (continutAI) {
            try {
                await salveazaDocumentAI({
                    sourceKey: `limba_material:${materialNou.id}:pdf`,
                    sourceType: "limba_material",
                    sourceId: materialNou.id,
                    title: titlu,
                    category: "Limba română",
                    file: fisier,
                    storageRef: `storage://${BUCKET}/${cale}`,
                    text: continutAI,
                    metadata: { capitol_id: Number(capitolId), descriere: descriere || null }
                });
            } catch (aiError) {
                console.warn("Materialul a fost salvat, dar indexul AI nu a putut fi actualizat:", aiError);
            }
        }
        status.textContent = "Materialul a fost încărcat.";
        status.style.color = "var(--admin-success, #2e7d32)";
        golesteCampuri("limbaMaterialTitlu", "limbaMaterialDescriere", "limbaMaterialOrdine", "limbaMaterialPDF");
        await incarcaLimbaAdmin();
    } catch (error) {
        if (cale && !dbSalvat) await supabaseClient.storage.from(BUCKET).remove([cale]);
        status.textContent = "Nu am putut încărca materialul: " + error.message;
        status.style.color = "var(--admin-error, #c62828)";
    } finally {
        adaugaMaterialLimbaInCurs = false;
    }
}

async function inlocuiesteMaterialLimba(materialId) {
    const input = document.getElementById(`limbaMaterialNou-${materialId}`);
    const fisier = input && input.files[0];
    if (!fisier || (fisier.type !== "application/pdf" && !/\.pdf$/i.test(fisier.name))) return alert("Selectează un PDF valid.");
    let caleNoua = null;
    let dbSalvat = false;
    try {
        const user = await utilizatorAutentificat();
        if (!user) throw new Error("Trebuie să fii autentificat ca administrator.");
        const { data: material, error } = await supabaseClient.from("limba_materiale").select("pdf, capitol_id, titlu, descriere").eq("id", materialId).single();
        if (error) throw error;
        let continutAI = "";
        try {
            continutAI = await extrageTextDinFisierPDF(fisier);
        } catch (pdfError) {
            console.warn("PDF-ul de limbă nu a putut fi indexat pentru AI:", pdfError);
        }
        const nume = fisier.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9._-]/g, "_");
        caleNoua = `limba/${material.capitol_id}/${Date.now()}_${nume}`;
        const upload = await supabaseClient.storage.from(BUCKET).upload(caleNoua, fisier, { contentType: "application/pdf", upsert: false });
        if (upload.error) throw upload.error;
        const update = await supabaseClient.from("limba_materiale").update({ pdf: `storage://${BUCKET}/${caleNoua}`, continut_ai: continutAI || null }).eq("id", materialId);
        if (update.error) throw update.error;
        dbSalvat = true;
        try {
            if (continutAI) {
                await salveazaDocumentAI({
                    sourceKey: `limba_material:${materialId}:pdf`,
                    sourceType: "limba_material",
                    sourceId: materialId,
                    title: material.titlu || fisier.name,
                    category: "Limba română",
                    file: fisier,
                    storageRef: `storage://${BUCKET}/${caleNoua}`,
                    text: continutAI,
                    metadata: { capitol_id: Number(material.capitol_id), descriere: material.descriere || null }
                });
            } else if (typeof stergeDocumenteAISursa === "function") {
                await stergeDocumenteAISursa("limba_material", materialId);
            }
        } catch (aiError) {
            console.warn("PDF-ul a fost înlocuit, dar indexul AI nu a putut fi actualizat:", aiError);
        }
        const veche = obtineCaleResursa(material.pdf, BUCKET);
        if (veche) await supabaseClient.storage.from(BUCKET).remove([veche]);
        await incarcaLimbaAdmin();
    } catch (error) {
        if (caleNoua && !dbSalvat) await supabaseClient.storage.from(BUCKET).remove([caleNoua]);
        alert("Nu am putut înlocui PDF-ul: " + error.message);
    }
}

async function stergeMaterialLimba(materialId) {
    if (!confirm("Sigur vrei să ștergi materialul?")) return;
    const user = await utilizatorAutentificat();
    if (!user) return alert("Trebuie să fii autentificat ca administrator.");
    const { data: material, error } = await supabaseClient.from("limba_materiale").select("pdf").eq("id", materialId).single();
    if (error) return alert(error.message);
    const result = await supabaseClient.from("limba_materiale").delete().eq("id", materialId);
    if (result.error) return alert(result.error.message);
    if (typeof inregistreazaActiuneAdmin === "function") inregistreazaActiuneAdmin("Material Limba română șters", "limba_material", materialId);
    await stergeDocumenteAISursa("limba_material", materialId);
    const cale = obtineCaleResursa(material.pdf, BUCKET);
    if (cale) await supabaseClient.storage.from(BUCKET).remove([cale]);
    await incarcaLimbaAdmin();
}

async function stergeCapitolLimba(capitolId) {
    if (!confirm("Sigur vrei să ștergi capitolul și materialele lui?")) return;
    const user = await utilizatorAutentificat();
    if (!user) return alert("Trebuie să fii autentificat ca administrator.");
    const { data: materiale, error: selectError } = await supabaseClient.from("limba_materiale").select("id, pdf").eq("capitol_id", capitolId);
    if (selectError) return alert("Nu am putut citi materialele capitolului: " + selectError.message);
    const result = await supabaseClient.from("limba_capitole").delete().eq("id", capitolId);
    if (result.error) return alert(result.error.message);
    if (typeof inregistreazaActiuneAdmin === "function") inregistreazaActiuneAdmin("Capitol Limba română șters", "limba_capitol", capitolId);
    for (const material of materiale || []) await stergeDocumenteAISursa("limba_material", material.id);
    const cai = (materiale || []).map(material => obtineCaleResursa(material.pdf, BUCKET)).filter(Boolean);
    if (cai.length) await supabaseClient.storage.from(BUCKET).remove(cai);
    await incarcaLimbaAdmin();
}


