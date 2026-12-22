// ======================================================
// ADMIN - CREATOR QUIZ ANIMAT MULTI-MOD
// ======================================================
let quizAdminData = [];
let quizQuestionCounter = 0;

const ADMIN_MONSTERS = [
    ["goblin", "👹 Goblin"], ["bat", "🦇 Liliac uriaș"], ["skeleton", "💀 Schelet"],
    ["spider", "🕷️ Păianjen uriaș"], ["knight", "🛡️ Cavaler blestemat"], ["ghost", "👻 Fantomă"],
    ["golem", "🪨 Golem"], ["wizard", "🧙 Vrăjitor întunecat"], ["demon", "😈 Demon"], ["dragon", "🐉 Dragon"]
];
const QUIZ_MODE_META = {
    match_up: { icon: "🧩", label: "Match Up", type: "match_up", help: "Introdu cel puțin două perechi. Pentru fiecare pereche, scrie eticheta și indiciul care îi corespunde." },
    castle_choice: { icon: "🎯", label: "Alege răspunsul", type: "multiple_choice", help: "Scrie întrebarea, variantele și marchează răspunsul corect. Eroul întâlnește monștrii pe harta 3D." },
    castle_true_false: { icon: "✅", label: "Adevărat / Fals", type: "true_false", help: "Scrie afirmația și selectează dacă este adevărată sau falsă." },
    castle_hangman: { icon: "🪢", label: "Spânzurătoarea", type: "hangman", help: "Scrie indiciul și cuvântul/expresia de descoperit. Fiecare cuvânt începe cu 6 vieți și un desen nou." },
    castle_ordering: { icon: "🔀", label: "Pune în ordine", type: "ordering", help: "Scrie elementele în ordinea corectă, separate prin virgulă sau pe rânduri diferite." }
};

function escapeAdminQuizHtml(value) {
    return String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");
}
function currentQuizMode() { return document.getElementById("quizGameMode")?.value || "castle_choice"; }
function adminQuizAdventure(mode = currentQuizMode()) { return mode === "castle_choice" || mode === "castle_adventure"; }
function adminQuizLives(mode = currentQuizMode()) { return mode === "castle_hangman" ? 6 : 3; }
function adminMonsterOptions(selected = "goblin") {
    return ADMIN_MONSTERS.map(([value, label]) => `<option value="${value}" ${value === selected ? "selected" : ""}>${label}</option>`).join("");
}
function modeQuestionType(mode = currentQuizMode()) { return QUIZ_MODE_META[mode]?.type || "multiple_choice"; }

function syncQuizModeUI(rebuild = false) {
    const selected = document.querySelector('input[name="quizMode"]:checked')?.value || "castle_choice";
    const hidden = document.getElementById("quizGameMode"); if (hidden) hidden.value = selected;
    const meta = QUIZ_MODE_META[selected];
    const adventure = adminQuizAdventure(selected);
    const worldPicker = document.querySelector(".quiz-world-picker");
    if (worldPicker) { worldPicker.hidden = !adventure; worldPicker.disabled = !adventure; }
    const desc = document.getElementById("quizModeDescription");
    const matching = selected === "match_up";
    document.getElementById("quizTimp").closest("label").hidden = matching;
    document.getElementById("adaugaIntrebareQuiz").textContent = matching ? "➕ Adaugă pereche" : "➕ Adaugă provocare";
    if (matching && desc) desc.textContent = "Elevii asociază elementele din cele două coloane și verifică toate perechile la final.";
    else if (desc) desc.innerHTML = `<strong>${meta.icon} ${meta.label}</strong><span>❤️ ${adminQuizLives(selected)} vieți${selected === "castle_hangman" ? " pentru fiecare cuvânt" : ""}</span><span>❌ Greșeală = −1 viață</span><span>💀 0 vieți = joc încheiat</span>${adventure ? "<span>🐉 Ultima întâlnire = dragonul final</span>" : selected === "castle_true_false" ? "<span>Două variante: Adevărat sau Fals</span>" : selected === "castle_ordering" ? "<span>Cuvinte de pus în ordine</span>" : "<span>Un pas al desenului pentru fiecare literă greșită</span>"}`;
    const heading = document.getElementById("quizEditorHeading"); if (heading) heading.textContent = `${meta.icon} ${matching ? "Perechi" : "Provocări"} · ${meta.label}`;
    const help = document.getElementById("quizEditorHelp"); if (help) help.textContent = meta.help;
    if (rebuild) {
        const existing = document.querySelectorAll("#quizQuestionsEditor .quiz-question-editor").length;
        if (existing && !window.confirm("Schimbarea tipului va reseta provocările deja introduse. Continui?")) {
            const old = hidden?.dataset.previous || "castle_choice";
            const oldRadio = document.querySelector(`input[name="quizMode"][value="${old}"]`);
            if (oldRadio) oldRadio.checked = true;
            if (hidden) hidden.value = old;
            syncQuizModeUI(false);
            return;
        }
        if (hidden) hidden.dataset.previous = selected;
        const editor = document.getElementById("quizQuestionsEditor"); if (editor) editor.innerHTML = "";
        quizQuestionCounter = 0; adaugaEditorIntrebareQuiz();
        if (matching) adaugaEditorIntrebareQuiz();
    } else if (hidden) hidden.dataset.previous = selected;
}

function adaugaEditorIntrebareQuiz(question = null) {
    const container = document.getElementById("quizQuestionsEditor"); if (!container) return;
    const index = quizQuestionCounter++;
    const mode = currentQuizMode();
    const adventure = adminQuizAdventure(mode);
    const type = modeQuestionType(mode);
    const answers = Array.isArray(question?.answers) ? [...question.answers] : ["", "", "", ""];
    while (answers.length < 4) answers.push("");
    const correctIndex = Number.isInteger(Number(question?.correctIndex)) ? Number(question.correctIndex) : 0;
    const target = String(question?.target || question?.answer || "");
    const orderItems = Array.isArray(question?.items) ? question.items : (Array.isArray(question?.answers) ? question.answers : []);
    let specific = "";
    if (type === "multiple_choice") {
        specific = `<div class="quiz-answer-editors">${[0, 1, 2, 3].map((a) => `<label class="quiz-answer-editor-row"><input type="radio" name="quiz-correct-${index}" value="${a}" ${correctIndex === a ? "checked" : ""}><span>${String.fromCharCode(65 + a)}</span><input class="quiz-q-answer" name="quiz-answer-${index}-${a}" type="text" maxlength="220" value="${escapeAdminQuizHtml(answers[a] || "")}" placeholder="Varianta ${String.fromCharCode(65 + a)}"></label>`).join("")}</div>`;
    } else if (type === "true_false") {
        specific = `<div class="quiz-tf-admin"><label><input type="radio" name="quiz-correct-${index}" value="0" ${correctIndex !== 1 ? "checked" : ""}> ✅ Adevărat</label><label><input type="radio" name="quiz-correct-${index}" value="1" ${correctIndex === 1 ? "checked" : ""}> ❌ Fals</label></div>`;
    } else if (type === "match_up") {
        specific = `<label>Etichetă mobilă<input class="quiz-q-target" maxlength="220" required value="${escapeAdminQuizHtml(target)}"></label>`;
    } else if (type === "hangman") {
        specific = `<label>Cuvânt / expresie corectă<input class="quiz-q-target" name="quiz-target-${index}" type="text" maxlength="80" required value="${escapeAdminQuizHtml(target)}" placeholder="Ex.: SUBSTANTIV"></label><small class="quiz-admin-hint">Diacriticele sunt acceptate. Spațiile și cratimele se afișează automat.</small>`;
    } else {
        specific = `<label>Elementele în ordinea corectă<textarea class="quiz-q-order" name="quiz-order-${index}" rows="3" maxlength="500" required placeholder="Ex.: introducere, cuprins, încheiere">${escapeAdminQuizHtml(orderItems.join(", "))}</textarea></label><small class="quiz-admin-hint">Separă elementele prin virgulă sau scrie fiecare element pe un rând nou.</small>`;
    }
    const card = document.createElement("article");
    card.className = "quiz-question-editor castle-question-editor-admin"; card.dataset.questionEditor = String(index);
    card.innerHTML = `<div class="quiz-question-editor-title"><strong>${adventure ? "Scena" : type === "match_up" ? "Perechea" : "Provocarea"} <span class="quiz-editor-number"></span>${adventure ? " · întâlnire cu monstrul" : ""}</strong><button type="button" class="quiz-remove-question" aria-label="Șterge provocarea">✕</button></div>
        ${adventure ? `<div class="quiz-admin-scene-grid"><label>Monstru<select class="quiz-q-monster" name="quiz-monster-${index}">${adminMonsterOptions(question?.monster || "goblin")}</select></label><div class="quiz-mode-badge">${QUIZ_MODE_META[mode].icon} ${QUIZ_MODE_META[mode].label}</div></div>` : ""}
        <label>${type === "match_up" ? "Indiciu sau definiție" : type === "hangman" ? "Indiciu / cerință" : type === "ordering" ? "Cerință" : type === "true_false" ? "Afirmație" : "Întrebare"}<textarea class="quiz-q-text" name="quiz-text-${index}" rows="2" maxlength="400" required>${escapeAdminQuizHtml(question?.text || "")}</textarea></label>
        ${specific}
        <label ${type === "match_up" ? "hidden" : ""}>Explicație după provocare <span class="quiz-optional">(opțional)</span><textarea class="quiz-q-explanation" name="quiz-explanation-${index}" rows="2" maxlength="400">${escapeAdminQuizHtml(question?.explanation || "")}</textarea></label>
        ${adventure ? `<details class="admin-disclosure quiz-dialog-settings"><summary>Replicile personajului (opțional)<span class="admin-disclosure-indicator" aria-hidden="true">+</span></summary><div class="quiz-admin-dialog-grid"><label>Replica la succes<input class="quiz-q-correct-message" name="quiz-correct-message-${index}" type="text" maxlength="180" value="${escapeAdminQuizHtml(question?.correctMessage || "Corect! Poți trece mai departe.")}"></label><label>Replica la greșeală<input class="quiz-q-wrong-message" name="quiz-wrong-message-${index}" type="text" maxlength="180" value="${escapeAdminQuizHtml(question?.wrongMessage || "De data aceasta te iert. Te las să treci mai departe.")}"></label></div></details>` : ""}`;
    card.querySelector(".quiz-remove-question")?.addEventListener("click", () => {
        if (container.querySelectorAll(".quiz-question-editor").length <= 1) return afiseazaMesajQuizAdmin("Quiz-ul trebuie să aibă cel puțin o provocare.", true);
        card.remove(); renumeroteazaEditoareQuiz();
    });
    container.appendChild(card); renumeroteazaEditoareQuiz();
}

function renumeroteazaEditoareQuiz() {
    const cards = [...document.querySelectorAll("#quizQuestionsEditor .quiz-question-editor")];
    cards.forEach((card, index) => { const n = card.querySelector(".quiz-editor-number"); if (n) n.textContent = String(index + 1); card.classList.toggle("quiz-boss-editor", adminQuizAdventure() && index === cards.length - 1); });
}
function parseOrderItems(value) { return String(value || "").split(/\n|,/).map(x => x.trim()).filter(Boolean); }

function colecteazaIntrebariQuizAdmin() {
    const cards = [...document.querySelectorAll("#quizQuestionsEditor .quiz-question-editor")]; if (!cards.length) throw new Error("Adaugă cel puțin o provocare.");
    const mode = currentQuizMode(); const type = modeQuestionType(mode);
    if (type === "match_up" && cards.length < 2) throw new Error("Adaugă cel puțin două perechi.");
    const clues = new Set(), labels = new Set();
    return cards.map((card, i) => {
        const text = card.querySelector(".quiz-q-text")?.value.trim() || ""; if (!text) throw new Error(`Completează cerința din provocarea ${i + 1}.`);
        const base = { type, text, explanation: card.querySelector(".quiz-q-explanation")?.value.trim() || "" };
        if (adminQuizAdventure(mode)) Object.assign(base, { monster: card.querySelector(".quiz-q-monster")?.value || "goblin", correctMessage: card.querySelector(".quiz-q-correct-message")?.value.trim() || "Corect! Poți trece mai departe.", wrongMessage: card.querySelector(".quiz-q-wrong-message")?.value.trim() || "De data aceasta te iert. Te las să treci mai departe.", boss: i === cards.length - 1 });
        if (type === "multiple_choice") {
            const raw = [...card.querySelectorAll(".quiz-q-answer")].map(x => x.value.trim()); const selected = Number(card.querySelector('input[type="radio"]:checked')?.value ?? 0); const selectedText = raw[selected];
            if (raw.filter(Boolean).length < 2) throw new Error(`Provocarea ${i + 1} trebuie să aibă cel puțin două variante.`); if (!selectedText) throw new Error(`Răspunsul corect din provocarea ${i + 1} este gol.`);
            base.answers = raw.filter(Boolean); base.correctIndex = raw.slice(0, selected + 1).filter(Boolean).length - 1;
        } else if (type === "true_false") { base.answers = ["Adevărat", "Fals"]; base.correctIndex = Number(card.querySelector('input[type="radio"]:checked')?.value ?? 0); }
        else if (type === "match_up") {
            base.target = card.querySelector(".quiz-q-target").value.trim();
            if (!base.target) throw new Error(`Completează eticheta pentru perechea ${i + 1}.`);
            const clue = text.normalize("NFC").toLocaleLowerCase("ro");
            const label = base.target.normalize("NFC").toLocaleLowerCase("ro");
            if (clues.has(clue) || labels.has(label)) throw new Error(`Perechea ${i + 1} repetă un indiciu sau o etichetă. Fiecare element trebuie să aibă o singură pereche.`);
            clues.add(clue); labels.add(label);
        }
        else if (type === "hangman") { base.target = card.querySelector(".quiz-q-target")?.value.trim() || ""; const lettersOnly = base.target.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z]/gi, ""); if (base.target.length < 2 || lettersOnly.length < 2) throw new Error(`Completează un cuvânt cu cel puțin două litere pentru provocarea ${i + 1}.`); }
        else { base.items = parseOrderItems(card.querySelector(".quiz-q-order")?.value); if (base.items.length < 2) throw new Error(`Provocarea ${i + 1} trebuie să conțină cel puțin două elemente de ordonat.`); }
        return base;
    });
}

function afiseazaMesajQuizAdmin(text, error = false) { const el = document.getElementById("quizAdminMesaj"); if (!el) return; el.textContent = text; el.classList.toggle("error", error); el.classList.toggle("success", !error && Boolean(text)); }
function construiesteQuizDinFormular() { const title = document.getElementById("quizTitlu")?.value.trim() || ""; if (!title) throw new Error("Completează titlul quiz-ului."); return { id: document.getElementById("quizEditId")?.value || `preview-${Date.now()}`, title, description: document.getElementById("quizDescriere")?.value.trim() || "", grade: document.getElementById("quizClasa")?.value || "general", difficulty: document.getElementById("quizDificultate")?.value || "medium", game_mode: currentQuizMode(), world_theme: normalizeQuizWorld(document.getElementById("quizWorldTheme")?.value), seconds_per_question: Math.max(10, Math.min(120, Number(document.getElementById("quizTimp")?.value || 30))), lives: adminQuizLives(), published: Boolean(document.getElementById("quizPublicat")?.checked), questions: colecteazaIntrebariQuizAdmin() }; }

let quizAdminSaving = false;
async function salveazaQuizAdmin(event) { event.preventDefault(); if (quizAdminSaving) return; quizAdminSaving = true; try { const user = await utilizatorAutentificat(); if (!user) throw new Error("Trebuie să fii autentificat ca administrator."); const quiz = construiesteQuizDinFormular(); const editId = document.getElementById("quizEditId")?.value || ""; const payload = { title: quiz.title, description: quiz.description, grade: quiz.grade, difficulty: quiz.difficulty, game_mode: quiz.game_mode === "match_up" ? "castle_ordering" : quiz.game_mode, world_theme: quiz.world_theme, lives: quiz.lives, seconds_per_question: quiz.seconds_per_question, questions: quiz.questions, published: quiz.published, created_by: user.id, updated_at: new Date().toISOString() }; afiseazaMesajQuizAdmin(editId ? "Se actualizează quiz-ul..." : "Se salvează quiz-ul..."); const response = editId ? await supabaseClient.from("quizzes").update(payload).eq("id", editId) : await supabaseClient.from("quizzes").insert(payload); if (response.error) throw response.error; if (typeof inregistreazaActiuneAdmin === "function") inregistreazaActiuneAdmin(editId ? "Quiz actualizat" : "Quiz creat", "quiz", quiz.title); afiseazaMesajQuizAdmin(editId ? "Quiz-ul a fost actualizat." : "Quiz-ul a fost creat."); reseteazaFormularQuizAdmin(); await incarcaQuizuriAdmin(); if (typeof incarcaQuizuri === "function") await incarcaQuizuri(); } catch (error) { console.error(error); afiseazaMesajQuizAdmin(/world_theme/.test(error.message || "") ? "Rulează supabase/quiz-worlds.sql în Supabase pentru a activa salvarea nivelului, apoi încearcă din nou." : error.message || "Quiz-ul nu a putut fi salvat.", true); } finally { quizAdminSaving = false; } }

function seteazaModQuizAdmin(mode) { const valid = QUIZ_MODE_META[mode] ? mode : "castle_choice"; const radio = document.querySelector(`input[name="quizMode"][value="${valid}"]`); if (radio) radio.checked = true; const hidden = document.getElementById("quizGameMode"); if (hidden) { hidden.value = valid; hidden.dataset.previous = valid; } syncQuizModeUI(false); }
function reseteazaFormularQuizAdmin() { const form = document.getElementById("quizAdminForm"); if (!form) return; form.reset(); document.getElementById("quizEditId").value = ""; document.getElementById("quizPublicat").checked = true; document.getElementById("quizTimp").value = "30"; document.getElementById("quizDificultate").value = "medium"; document.getElementById("quizWorldTheme").value = "castle"; actualizeazaNivelQuizAdmin(); seteazaModQuizAdmin("castle_choice"); document.getElementById("quizQuestionsEditor").innerHTML = ""; quizQuestionCounter = 0; adaugaEditorIntrebareQuiz(); document.getElementById("anuleazaEditareQuiz")?.classList.add("ascuns"); }

async function incarcaQuizuriAdmin() { const lista = document.getElementById("quizAdminLista"); if (!lista) return; lista.innerHTML = '<p class="quiz-empty">Se încarcă quiz-urile...</p>'; const user = await utilizatorAutentificat(); if (!user) { lista.innerHTML = '<p class="quiz-empty">Conectează-te ca administrator.</p>'; return; } const { data, error } = await incarcaQuizuriCuNivel(columns => supabaseClient.from("quizzes").select(columns).order("created_at", { ascending: false })); if (error) { console.error(error); lista.innerHTML = '<p class="quiz-empty quiz-error">Lista nu a putut fi încărcată. Rulează actualizarea supabase/quizzes.sql.</p>'; return; } quizAdminData = (data || []).map(decodeMatchUpMode); randareQuizuriAdmin(); }
function randareQuizuriAdmin() { const lista = document.getElementById("quizAdminLista"); if (!lista) return; if (!quizAdminData.length) { lista.innerHTML = '<p class="quiz-empty">Nu există încă quiz-uri create.</p>'; return; } lista.innerHTML = quizAdminData.map(q => { const meta = QUIZ_MODE_META[q.game_mode] || QUIZ_MODE_META.castle_choice; const safeId = escapeAdminQuizHtml(q.id); return `<article class="quiz-admin-list-item"><div><div class="quiz-admin-list-meta"><span>${meta.icon} ${meta.label}</span>${adminQuizAdventure(q.game_mode) ? `<span class="quiz-world-badge">${almaIcon(quizWorldMeta(q.world_theme).icon)}${quizWorldMeta(q.world_theme).label}</span>` : ""}<span>${q.grade === "general" ? "General" : `Clasa a ${escapeAdminQuizHtml(q.grade)}-a`}</span><span>${Array.isArray(q.questions) ? q.questions.length : 0} ${q.game_mode === "match_up" ? "perechi" : "provocări"}</span>${q.game_mode === "match_up" ? "" : `<span>❤️ ${adminQuizLives(q.game_mode)} vieți${q.game_mode === "castle_hangman" ? " / cuvânt" : ""}</span>`}<span class="${q.published ? "published" : "draft"}">${q.published ? "Publicat" : "Ciornă"}</span></div><h4>${escapeAdminQuizHtml(q.title)}</h4><p>${escapeAdminQuizHtml(q.description || "Fără descriere")}</p></div><div class="quiz-admin-item-actions"><button type="button" class="admin-btn secondary" data-quiz-preview="${safeId}">▶ Testează</button><button type="button" class="admin-btn secondary" data-quiz-edit="${safeId}">✏️ Editează</button><button type="button" class="admin-btn secondary" data-quiz-toggle="${safeId}">${q.published ? "🙈 Ascunde" : "👁 Publică"}</button><button type="button" class="admin-btn danger" data-quiz-delete="${safeId}">🗑 Șterge</button></div></article>` }).join(""); lista.querySelectorAll("[data-quiz-edit]").forEach(b => b.addEventListener("click", () => editeazaQuizAdmin(b.dataset.quizEdit))); lista.querySelectorAll("[data-quiz-preview]").forEach(b => b.addEventListener("click", () => previzualizeazaQuizSalvat(b.dataset.quizPreview))); lista.querySelectorAll("[data-quiz-toggle]").forEach(b => b.addEventListener("click", () => comutaPublicareQuizAdmin(b.dataset.quizToggle))); lista.querySelectorAll("[data-quiz-delete]").forEach(b => b.addEventListener("click", () => stergeQuizAdmin(b.dataset.quizDelete))); }

function editeazaQuizAdmin(id) { const q = quizAdminData.find(x => String(x.id) === String(id)); if (!q) return; document.getElementById("quizEditId").value = q.id; document.getElementById("quizTitlu").value = q.title || ""; document.getElementById("quizDescriere").value = q.description || ""; document.getElementById("quizClasa").value = q.grade || "general"; document.getElementById("quizTimp").value = String(q.seconds_per_question || 30); document.getElementById("quizDificultate").value = q.difficulty || "medium"; document.getElementById("quizPublicat").checked = Boolean(q.published); document.getElementById("quizWorldTheme").value = normalizeQuizWorld(q.world_theme); actualizeazaNivelQuizAdmin(); seteazaModQuizAdmin(q.game_mode || "castle_choice"); const editor = document.getElementById("quizQuestionsEditor"); editor.innerHTML = ""; quizQuestionCounter = 0; (Array.isArray(q.questions) && q.questions.length ? q.questions : [null]).forEach(adaugaEditorIntrebareQuiz); document.getElementById("anuleazaEditareQuiz")?.classList.remove("ascuns"); afiseazaMesajQuizAdmin(`Editezi: ${q.title}`); document.getElementById("quizAdminForm")?.scrollIntoView({ behavior: "smooth", block: "start" }); }
function deschidePreviewQuiz(quiz) {
    if (typeof estePaginaAdmin !== 'undefined' && estePaginaAdmin) deschideContainerQuizPreview();
    else { window.location.hash = 'quiz'; afiseazaPagina('#quiz'); }
    pornesteQuizCuDate(quiz, true).catch(error => { inchideQuizPlayer(); afiseazaMesajQuizAdmin(error.message || 'Previzualizarea nu a putut fi deschisă.', true); });
} function previzualizeazaQuizDinFormular() { try { deschidePreviewQuiz(construiesteQuizDinFormular()); } catch (error) { afiseazaMesajQuizAdmin(error.message, true); } } function previzualizeazaQuizSalvat(id) { const q = quizAdminData.find(x => String(x.id) === String(id)); if (q) deschidePreviewQuiz(q); }
async function comutaPublicareQuizAdmin(id) { const user = await utilizatorAutentificat(); if (!user) return alert("Trebuie să fii autentificat ca administrator."); const q = quizAdminData.find(x => String(x.id) === String(id)); if (!q) return; const { error } = await supabaseClient.from("quizzes").update({ published: !q.published, updated_at: new Date().toISOString() }).eq("id", id); if (error) return alert("Nu am putut schimba starea quiz-ului: " + error.message); if (typeof inregistreazaActiuneAdmin === "function") inregistreazaActiuneAdmin(q.published ? "Quiz ascuns" : "Quiz publicat", "quiz", q.title); await incarcaQuizuriAdmin(); if (typeof incarcaQuizuri === "function") await incarcaQuizuri(); }
async function stergeQuizAdmin(id) { const user = await utilizatorAutentificat(); if (!user) return alert("Trebuie să fii autentificat ca administrator."); const q = quizAdminData.find(x => String(x.id) === String(id)); if (!q || !window.confirm(`Ștergi definitiv quiz-ul „${q.title}”?`)) return; const { error } = await supabaseClient.from("quizzes").delete().eq("id", id); if (error) return alert("Quiz-ul nu a putut fi șters: " + error.message); if (typeof inregistreazaActiuneAdmin === "function") inregistreazaActiuneAdmin("Quiz șters", "quiz", q.title); if (document.getElementById("quizEditId")?.value === String(id)) reseteazaFormularQuizAdmin(); await incarcaQuizuriAdmin(); if (typeof incarcaQuizuri === "function") await incarcaQuizuri(); }

function initializeazaQuizAdmin() { const form = document.getElementById("quizAdminForm"); if (!form || form.dataset.initialized === "true") return; form.dataset.initialized = "true"; form.addEventListener("submit", salveazaQuizAdmin); document.getElementById("quizWorldTheme")?.addEventListener("change", actualizeazaNivelQuizAdmin); actualizeazaNivelQuizAdmin(); document.querySelectorAll('input[name="quizMode"]').forEach(r => r.addEventListener("change", () => syncQuizModeUI(true))); document.getElementById("adaugaIntrebareQuiz")?.addEventListener("click", () => adaugaEditorIntrebareQuiz()); document.getElementById("previzualizeazaQuizAdmin")?.addEventListener("click", previzualizeazaQuizDinFormular); document.getElementById("anuleazaEditareQuiz")?.addEventListener("click", () => { reseteazaFormularQuizAdmin(); afiseazaMesajQuizAdmin(""); }); seteazaModQuizAdmin("castle_choice"); if (!document.querySelector("#quizQuestionsEditor .quiz-question-editor")) adaugaEditorIntrebareQuiz(); }

// ======================================================
// ADMIN - GENERATOR QUIZ CU AI
// ======================================================
function statusQuizAI(text, error = false) {
    const el = document.getElementById("quizAiStatus");
    if (!el) return;
    el.textContent = text || "";
    el.classList.toggle("error", error);
    el.classList.toggle("success", !error && Boolean(text));
}

function aplicaQuizGeneratAI(payload) {
    const mode = payload?.game_mode && QUIZ_MODE_META[payload.game_mode] ? payload.game_mode : currentQuizMode();
    seteazaModQuizAdmin(mode);
    if (payload?.title) document.getElementById("quizTitlu").value = payload.title;
    if (payload?.description) document.getElementById("quizDescriere").value = payload.description;
    const questions = Array.isArray(payload?.questions) ? payload.questions : [];
    if (!questions.length) throw new Error("AI-ul nu a returnat provocări valide.");
    const editor = document.getElementById("quizQuestionsEditor");
    if (editor) editor.innerHTML = "";
    quizQuestionCounter = 0;
    questions.forEach(adaugaEditorIntrebareQuiz);
    renumeroteazaEditoareQuiz();
}

let quizAiBusy = false;
async function genereazaMaterialCuAI(kind) {
    if (quizAiBusy) return;
    const tema = document.getElementById("quizAiTema")?.value.trim() || "";
    if (tema.length < 3) return statusQuizAI("Scrie tema materialului.", true);
    const grade = document.getElementById("quizClasa")?.value;
    if (!["5", "6", "7", "8"].includes(grade)) return statusQuizAI("Alege o clasă, de la a V-a la a VIII-a.", true);
    if (!SchoolAI.ready) return statusQuizAI('Apasă mai întâi „Activează AI local”.', true);
    const buttons = [document.getElementById("genereazaQuizAI"), document.getElementById("genereazaFisaAI")];
    quizAiBusy = true;
    buttons.forEach(b => { if (b) b.disabled = true; });
    const epoch = aiAssistantEpoch;
    try {
        const { data, error } = await supabaseClient.auth.getSession();
        if (error || !data?.session) throw new Error("Trebuie să fii autentificat.");
        const userId = data.session.user.id;
        if (await obtineRolUtilizator(data.session.user) !== "admin") throw new Error("Generatorul este disponibil doar administratorului.");
        statusQuizAI("Pregătesc materialul sursă…");
        let source = document.getElementById("quizAiSource")?.value.trim() || "";
        if (!source) source = (await AIMaterials.find(tema)).map(s => s.title + "\n" + s.text).join("\n\n");
        if (!source) throw new Error("Nu am găsit text relevant în materialele accesibile. Copiază teoria sau fragmentul în câmpul de text sursă.");
        const options = {
            topic: tema, grade, source,
            count: Number(document.getElementById("quizAiCount")?.value || 8),
            game_mode: currentQuizMode(),
            difficulty: document.getElementById("quizDificultate")?.value || "medium"
        };
        if (epoch !== aiAssistantEpoch) return;
        statusQuizAI("AI-ul pregătește materialul…");
        const result = kind === "worksheet" ? await AIGenerators.worksheet(options) : await AIGenerators.quiz(options, statusQuizAI);
        const { data: current } = await supabaseClient.auth.getSession();
        if (epoch !== aiAssistantEpoch || current?.session?.user.id !== userId || await obtineRolUtilizator(current.session.user) !== "admin") return;
        if (kind === "worksheet") {
            document.getElementById("aiWorksheetText").value = result.text;
            document.getElementById("aiWorksheetAnswers").value = result.answers;
            document.getElementById("aiWorksheetResult").classList.remove("ascuns");
            statusQuizAI("Fișa și baremul sunt gata pentru verificare și editare. Nu au fost publicate.");
        } else {
            // Never overwrite an existing saved quiz or expose generated content by default.
            document.getElementById("quizEditId").value = "";
            document.getElementById("anuleazaEditareQuiz")?.classList.add("ascuns");
            afiseazaMesajQuizAdmin("");
            document.getElementById("quizPublicat").checked = false;
            document.getElementById("quizClasa").value = options.grade;
            document.getElementById("quizDificultate").value = options.difficulty;
            aplicaQuizGeneratAI(result);
            statusQuizAI(`Au fost generate ${result.questions.length} provocări. Verifică-le înainte de salvare; publicarea este dezactivată.`);
        }
    } catch (error) {
        if (epoch === aiAssistantEpoch) statusQuizAI(error.message || "Generarea nu a reușit. Încearcă din nou.", true);
    } finally {
        quizAiBusy = false;
        buttons.forEach(b => { if (b) b.disabled = false; });
    }
}
function genereazaQuizCuAI() { return genereazaMaterialCuAI("quiz"); }
(function attachQuizAIWhenReady() {
    if (!document.getElementById("quizAdminForm")) return;
    document.getElementById("genereazaQuizAI")?.addEventListener("click", genereazaQuizCuAI);
    document.getElementById("genereazaFisaAI")?.addEventListener("click", () => genereazaMaterialCuAI("worksheet"));
})();

function actualizeazaNivelQuizAdmin() {
    const world = quizWorldMeta(document.getElementById('quizWorldTheme')?.value);
    const description = document.getElementById('quizWorldDescription');
    if (description) description.textContent = world.description;
    const rooms = document.getElementById('quizWorldRooms');
    if (rooms) rooms.innerHTML = [...world.rooms, world.boss].map((room, index) => `<span>${index === world.rooms.length ? 'Final: ' : ''}${escapeAdminQuizHtml(room.name)}</span>`).join('');
}
