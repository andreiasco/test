// Editor admin pentru fișe de teorie, fișe de exerciții și bareme de corectare (clasele V–VIII).
function fiseGimnaziuEditorHTML() {
    const typeOptions = FISE_GIMNAZIU_CONFIG.types
        .map(type => `<option value="${type.key}">${type.label} (${type.audience})</option>`)
        .join('');
    const filterTypeOptions = FISE_GIMNAZIU_CONFIG.types
        .map(type => `<option value="${type.key}">${type.plural}</option>`)
        .join('');
    const gradeOptions = `<option value="">Toate clasele</option><option value="5">Clasa a V-a</option><option value="6">Clasa a VI-a</option><option value="7">Clasa a VII-a</option><option value="8">Clasa a VIII-a</option>`;
    return `<div class="admin-object-page-heading"><div>
        <span class="admin-object-kicker">Elevi &amp; Profesori</span>
        <h3>Fișe de teorie, exerciții și bareme</h3>
        <p>Încarcă și gestionează fișele în Supabase. Fișele de teorie și exerciții apar atât la elevi, cât și la profesori; baremele de corectare apar doar la profesori.</p>
    </div></div>
    <p data-fise-admin-setup class="admin-status" role="status"></p>
    <details class="admin-disclosure" data-fise-admin-editor>
        <summary><span class="alma-icon">${almaIcon('file')}</span><strong>Adaugă sau editează o fișă</strong><span class="admin-disclosure-indicator" aria-hidden="true">+</span></summary>
        <div class="admin-disclosure-content">
            <form data-fise-admin-form class="quiz-admin-form">
                <input name="id" type="hidden">
                <div class="education-editor-fields">
                    <label for="fise-admin-type">Tip fișă<select id="fise-admin-type" name="sheet_type" required>${typeOptions}</select></label>
                    <label for="fise-admin-grade">Clasa<select id="fise-admin-grade" name="grade">${gradeOptions}</select></label>
                    <label for="fise-admin-lesson">Număr lecție (opțional)<input id="fise-admin-lesson" name="lesson_number" type="number" min="0" max="1000" placeholder="0 = Cuprins, 1, 2..."></label>
                    <label for="fise-admin-order">Ordine de afișare<input id="fise-admin-order" name="sort_order" type="number" value="0" min="0" max="100000"></label>
                </div>
                <label for="fise-admin-title">Titlu<input id="fise-admin-title" name="title" maxlength="180" required placeholder="ex.: Lecția 1 — Textul literar"></label>
                <label for="fise-admin-description">Prezentare scurtă<textarea id="fise-admin-description" name="description" rows="2" maxlength="600"></textarea></label>
                <label for="fise-admin-body">Conținut text / observații (opțional dacă atașezi fișier sau link)<textarea id="fise-admin-body" name="body" rows="4" maxlength="30000"></textarea></label>
                <details class="admin-disclosure" open>
                    <summary>Fișier și link</summary>
                    <div class="admin-disclosure-content">
                        <label for="fise-admin-file">Fișier (PDF, DOCX, imagini — maximum 20 MB)<input id="fise-admin-file" name="file" type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.png,.jpg,.jpeg,.webp"></label>
                        <p data-fise-current-file class="admin-filter-status"></p>
                        <label><input name="remove_file" type="checkbox"> Elimină fișierul existent la salvare</label>
                        <label for="fise-admin-url">Link extern HTTPS<input id="fise-admin-url" name="external_url" type="url" placeholder="https://..."></label>
                    </div>
                </details>
                <label><input name="published" type="checkbox"> Publică fișa (vizibilă imediat în bibliotecă)</label>
                <p>Adaugă conținut text, un fișier sau un link. Ciornele sunt vizibile doar în administrare. Deschiderea fișierelor publicate necesită autentificare.</p>
                <div class="education-actions">
                    <button type="submit" class="admin-btn">Salvează</button>
                    <button type="button" class="admin-btn secondary" data-fise-admin-reset>Anulează / Formular nou</button>
                </div>
            </form>
        </div>
    </details>
    <details class="admin-disclosure" data-fise-batch-editor>
        <summary><span class="alma-icon">${almaIcon('upload')}</span><strong>Încărcare multiplă (mai multe fișiere odată)</strong><span class="admin-disclosure-indicator" aria-hidden="true">+</span></summary>
        <div class="admin-disclosure-content">
            <form data-fise-batch-form class="quiz-admin-form">
                <div class="education-editor-fields">
                    <label for="fise-batch-type">Tip fișă pentru fișierele selectate<select id="fise-batch-type" name="sheet_type" required>${typeOptions}</select></label>
                    <label for="fise-batch-grade">Clasa<select id="fise-batch-grade" name="grade">${gradeOptions}</select></label>
                </div>
                <label for="fise-batch-files">Fișiere (poți selecta mai multe PDF-uri odată, max. 20 MB / fișier)<input id="fise-batch-files" name="files" type="file" multiple required accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.png,.jpg,.jpeg,.webp"></label>
                <label><input name="published" type="checkbox" checked> Publică automat fișele încărcate</label>
                <p class="admin-filter-status">Titlul, numărul lecției și ordinea sunt deduse automat din numele fiecărui fișier (ex.: Lectia_01_Teorie_Textul_literar.pdf → Lecția 1).</p>
                <div class="education-actions">
                    <button type="submit" class="admin-btn">Încarcă fișierele selectate</button>
                </div>
                <p data-fise-batch-status class="admin-message" role="status"></p>
            </form>
        </div>
    </details>
    <p data-fise-admin-status class="admin-message" role="status"></p>
    <div class="admin-box">
        <div class="education-actions">
            <h3>Fișe existente</h3>
            <button class="admin-btn secondary" type="button" data-fise-admin-refresh>Reîmprospătează</button>
            <a class="opera-link" href="index.html#fise-teorie-exercitii" target="_blank" rel="noopener noreferrer">Vezi pagina elevilor</a>
            <a class="opera-link" href="index.html#fise-teorie-exercitii-bareme" target="_blank" rel="noopener noreferrer">Vezi pagina profesorilor</a>
        </div>
        <div class="education-filters" data-fise-admin-filters>
            <label>Clasa<select data-fise-admin-grade>${gradeOptions}</select></label>
            <label>Tip fișă<select data-fise-admin-type><option value="">Toate tipurile</option>${filterTypeOptions}</select></label>
            <label>Stare<select data-fise-admin-state><option value="">Toate</option><option value="published">Publicate</option><option value="draft">Ciorne</option></select></label>
            <label>Caută<input type="search" data-fise-admin-search placeholder="Titlu, lecție sau fișier..."></label>
        </div>
        <p data-fise-admin-count class="admin-filter-status" role="status"></p>
        <div class="education-list" data-fise-admin-list></div>
        <div class="fise-load-more-wrap" data-fise-admin-more></div>
    </div>`;
}
const ADMIN_FISE_GIMNAZIU_HTML = typeof FISE_GIMNAZIU_CONFIG !== 'undefined' ? fiseGimnaziuEditorHTML() : '';
