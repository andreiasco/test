// Administrare strict admin-only pentru fișe de teorie, exerciții și bareme (clasele V–VIII).
const FISE_GIMNAZIU_ALLOWED_EXT = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'png', 'jpg', 'jpeg', 'webp'];
const FISE_GIMNAZIU_MAX_BYTES = 20 * 1024 * 1024;
let fiseGimnaziuAdminRows = [];
let fiseGimnaziuAdminBusy = false;
let fiseGimnaziuAdminLimit = 50;

const fiseGimnaziuForm = () => document.querySelector('[data-fise-admin-form]');
const fiseGimnaziuBatchForm = () => document.querySelector('[data-fise-batch-form]');

function fiseGimnaziuAdminStatus(text, isError = false) {
    const status = document.querySelector('[data-fise-admin-status]');
    if (!status) return;
    status.textContent = text;
    status.className = 'admin-message ' + (text ? (isError ? 'error' : 'success') : '');
}

function fiseGimnaziuBatchStatus(text, isError = false) {
    const status = document.querySelector('[data-fise-batch-status]');
    if (!status) return;
    status.textContent = text;
    status.className = 'admin-message ' + (text ? (isError ? 'error' : 'success') : '');
}

async function fiseGimnaziuAdminUser() {
    const { data, error } = await supabaseClient.auth.getSession();
    if (error) throw error;
    const user = data?.session?.user;
    if (!user || await obtineRolUtilizator(user) !== 'admin') {
        throw new Error('Este necesar un cont de administrator.');
    }
    return user;
}

async function fiseGimnaziuRemoveFile(path) {
    try {
        const { error } = await supabaseClient.storage.from(FISE_GIMNAZIU_CONFIG.bucket).remove([path]);
        return !error;
    } catch {
        return false;
    }
}

function valideazaFisierFisaGimnaziu(file) {
    if (!file) return { file: null, extension: '' };
    const parts = String(file.name || '').split('.');
    const extension = parts.length > 1 ? parts.pop().toLowerCase() : '';
    if (!FISE_GIMNAZIU_ALLOWED_EXT.includes(extension) || file.size > FISE_GIMNAZIU_MAX_BYTES) {
        throw new Error(`Fișier invalid (${file.name || 'necunoscut'}). Alege un format acceptat, de cel mult 20 MB.`);
    }
    return { file, extension };
}

function parseazaMetadateFisaDinNumeFisier(fileName) {
    const base = String(fileName || '').replace(/\.[^.]+$/, '').trim();
    const clean = text => text.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();

    const cuprinsMatch = base.match(/^0*0[_ -]+cuprins(?:[_ -]+(.*))?$/i);
    if (cuprinsMatch) {
        const rest = clean(cuprinsMatch[1] || '');
        const title = rest ? `Cuprins — ${rest}` : 'Cuprins';
        return { title: title.slice(0, 180), lesson_number: 0, sort_order: 0 };
    }

    const lectiaMatch = base.match(/^lectia[_ -]+0*(\d+)(?:[_ -]+(?:teorie|exercitii|barem))?(?:[_ -]+(.*))?$/i);
    if (lectiaMatch) {
        const lessonNumber = Number(lectiaMatch[1]);
        const validLesson = Number.isInteger(lessonNumber) && lessonNumber >= 0 && lessonNumber <= 1000 ? lessonNumber : null;
        const rest = clean(lectiaMatch[2] || '');
        const title = validLesson != null
            ? (rest ? `Lecția ${validLesson} — ${rest}` : `Lecția ${validLesson}`)
            : (rest || clean(base) || 'Fișă');
        return {
            title: title.slice(0, 180),
            lesson_number: validLesson,
            sort_order: validLesson != null ? validLesson : 0
        };
    }

    const fallback = clean(base) || 'Fișă';
    return { title: fallback.slice(0, 180), lesson_number: null, sort_order: 0 };
}

function resetEditorFiseGimnaziu() {
    const form = fiseGimnaziuForm();
    if (!form) return;
    form.reset();
    form.elements.namedItem('id').value = '';
    const currentFile = form.querySelector('[data-fise-current-file]');
    if (currentFile) currentFile.textContent = '';
    fiseGimnaziuAdminStatus('');
}

function filtreazaListaAdminFiseGimnaziu(rows) {
    const grade = document.querySelector('[data-fise-admin-grade]')?.value || '';
    const sheetType = document.querySelector('[data-fise-admin-type]')?.value || '';
    const state = document.querySelector('[data-fise-admin-state]')?.value || '';
    const query = fiseNormalizeText(document.querySelector('[data-fise-admin-search]')?.value || '').trim();
    return (rows || []).filter(row => {
        if (grade && String(row.grade || '') !== grade) return false;
        if (sheetType && row.sheet_type !== sheetType) return false;
        if (state === 'published' && !row.published) return false;
        if (state === 'draft' && row.published) return false;
        if (!query) return true;
        const type = fiseTypeMeta(row.sheet_type);
        const lesson = row.lesson_number === 0 ? 'cuprins' : (row.lesson_number != null ? `lectia ${row.lesson_number}` : '');
        const haystack = fiseNormalizeText(`${row.title} ${row.description || ''} ${row.file_name || ''} ${lesson} ${type.label}`);
        return haystack.includes(query);
    });
}

function randareListaFiseGimnaziuAdmin(resetLimit = true) {
    const list = document.querySelector('[data-fise-admin-list]');
    if (!list) return;
    if (resetLimit) fiseGimnaziuAdminLimit = 50;
    const filtered = filtreazaListaAdminFiseGimnaziu(fiseGimnaziuAdminRows);
    const visible = filtered.slice(0, fiseGimnaziuAdminLimit);

    list.innerHTML = visible.map(row => {
        const type = fiseTypeMeta(row.sheet_type);
        const lessonText = row.lesson_number === 0
            ? ' · Cuprins'
            : (row.lesson_number != null ? ` · Lecția ${escapeHTML(row.lesson_number)}` : '');
        return `<article class="admin-opera">
            <div class="fise-card-meta">
                <span class="fise-badge fise-badge-${escapeHTML(type.key)}">${escapeHTML(type.label)}</span>
                <span class="fise-lesson-tag">${row.published ? 'Publicat' : 'Ciornă'}</span>
                <span class="fise-lesson-tag">${escapeHTML(fiseGradeLabel(row.grade))}${lessonText}</span>
            </div>
            <h4>${escapeHTML(row.title)}</h4>
            ${row.file_name ? `<p>Fișier: ${escapeHTML(row.file_name)}</p>` : ''}
            ${row.description ? `<p>${escapeHTML(row.description)}</p>` : ''}
            <div class="education-actions">
                <button type="button" class="admin-btn secondary" data-fise-edit="${escapeHTML(row.id)}">Editează</button>
                <button type="button" class="admin-btn secondary" data-fise-publish="${escapeHTML(row.id)}">${row.published ? 'Retrage' : 'Publică'}</button>
                <button type="button" class="admin-btn danger" data-fise-delete="${escapeHTML(row.id)}">Șterge</button>
            </div>
        </article>`;
    }).join('') || '<p>Nu există fișe pentru filtrele curente.</p>';

    const count = document.querySelector('[data-fise-admin-count]');
    if (count) {
        count.textContent = filtered.length === fiseGimnaziuAdminRows.length
            ? `${filtered.length} fișe în total`
            : `${filtered.length} din ${fiseGimnaziuAdminRows.length} fișe`;
    }

    const more = document.querySelector('[data-fise-admin-more]');
    if (more) {
        if (filtered.length > visible.length) {
            const nextStep = Math.min(50, filtered.length - visible.length);
            more.innerHTML = `<button type="button" class="admin-btn secondary" data-fise-admin-load-more>Afișează încă ${nextStep} fișe (${visible.length} din ${filtered.length})</button>`;
        } else {
            more.innerHTML = '';
        }
    }
}

async function reimprospateazaPaginiPubliceFise() {
    if (typeof incarcaFiseGimnaziu !== 'function') return;
    for (const page of FISE_GIMNAZIU_CONFIG.pages) {
        if (document.querySelector(`[data-fise-list="${page.view}"]`) && fiseGimnaziuPublished.has(page.view)) {
            await incarcaFiseGimnaziu(page);
        }
    }
}

async function incarcaFiseGimnaziuAdmin() {
    initializeazaFiseGimnaziuAdmin(false);
    const setup = document.querySelector('[data-fise-admin-setup]');
    const list = document.querySelector('[data-fise-admin-list]');
    try {
        await fiseGimnaziuAdminUser();
        const rows = await citesteToateRandurileFise(() =>
            supabaseClient
                .from(FISE_GIMNAZIU_CONFIG.table)
                .select('*')
                .order('sort_order', { ascending: true })
                .order('lesson_number', { ascending: true })
                .order('title', { ascending: true })
        );
        fiseGimnaziuAdminRows = rows.sort(fiseCompareRows);
        if (setup) setup.textContent = '';
        randareListaFiseGimnaziuAdmin(true);
    } catch (error) {
        const editingId = fiseGimnaziuForm()?.elements?.namedItem('id')?.value;
        if (!editingId) fiseGimnaziuAdminRows = [];
        if (setup) {
            setup.textContent = 'Secțiunea nu poate fi încărcată. Pentru prima utilizare rulează supabase/fise-gimnaziu.sql în Supabase -> SQL Editor, apoi reîmprospătează.';
        }
        if (list) list.textContent = 'Lista nu este disponibilă momentan.';
        console.error(error);
    }
}

function editeazaFisaGimnaziu(id) {
    if (fiseGimnaziuAdminBusy) return;
    const form = fiseGimnaziuForm();
    const row = fiseGimnaziuAdminRows.find(item => String(item.id) === String(id));
    if (!form || !row) return;
    resetEditorFiseGimnaziu();
    ['id', 'sheet_type', 'grade', 'title', 'lesson_number', 'description', 'body', 'external_url', 'sort_order'].forEach(name => {
        const control = form.elements.namedItem(name);
        if (control) control.value = row[name] ?? '';
    });
    form.elements.namedItem('published').checked = Boolean(row.published);
    const currentFile = form.querySelector('[data-fise-current-file]');
    if (currentFile) currentFile.textContent = row.file_name ? `Fișier curent: ${row.file_name}` : 'Fără fișier atașat.';
    const editor = document.querySelector('[data-fise-admin-editor]');
    if (editor) editor.open = true;
    form.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    form.elements.namedItem('title')?.focus?.({ preventScroll: true });
    fiseGimnaziuAdminStatus('Editezi: ' + row.title);
}

function colecteazaFisaGimnaziu(form, previous) {
    const field = name => form.elements.namedItem(name);
    const value = name => field(name)?.value.trim() || '';
    const sheetType = value('sheet_type');
    const validTypes = FISE_GIMNAZIU_CONFIG.types.map(type => type.key);
    if (!validTypes.includes(sheetType)) throw new Error('Alege un tip valid de fișă.');

    const grade = value('grade') || null;
    if (grade && !['5', '6', '7', '8'].includes(grade)) throw new Error('Alege o clasă validă (V–VIII).');

    const title = value('title');
    if (!title || title.length > 180) throw new Error('Completează titlul (cel mult 180 de caractere).');

    const rawLesson = value('lesson_number');
    let lessonNumber = null;
    if (rawLesson !== '') {
        const parsedLesson = Number(rawLesson);
        if (!Number.isInteger(parsedLesson) || parsedLesson < 0 || parsedLesson > 1000) {
            throw new Error('Numărul lecției trebuie să fie un număr întreg între 0 și 1000.');
        }
        lessonNumber = parsedLesson;
    }

    const rawSortOrder = value('sort_order');
    const sortOrder = rawSortOrder === '' ? 0 : Number(rawSortOrder);
    if (!Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 100000) {
        throw new Error('Ordinea de afișare trebuie să fie un număr întreg între 0 și 100000.');
    }

    const rawUrl = value('external_url');
    const safeUrl = rawUrl ? fiseSafeUrl(rawUrl) : null;
    if (rawUrl && !safeUrl) throw new Error('Linkul trebuie să înceapă cu https://, fără date de autentificare.');

    const removeFile = Boolean(field('remove_file')?.checked);
    const payload = {
        sheet_type: sheetType,
        grade,
        title,
        lesson_number: lessonNumber,
        description: value('description'),
        body: value('body'),
        sort_order: sortOrder,
        published: Boolean(field('published')?.checked),
        external_url: safeUrl,
        file_path: removeFile ? null : (previous?.file_path || null),
        file_name: removeFile ? null : (previous?.file_name || null)
    };

    const rawFile = field('file')?.files?.[0] || null;
    const { file, extension } = valideazaFisierFisaGimnaziu(rawFile);
    if (!payload.body && !payload.file_path && !file && !payload.external_url) {
        throw new Error('Adaugă conținut text, un fișier sau un link.');
    }
    return { payload, file, extension };
}

async function salveazaFisaGimnaziu(event) {
    event.preventDefault();
    if (fiseGimnaziuAdminBusy) return;
    const form = fiseGimnaziuForm();
    if (!form) return;
    const id = form.elements.namedItem('id')?.value || '';
    const previous = fiseGimnaziuAdminRows.find(row => String(row.id) === String(id));

    let input;
    try {
        input = colecteazaFisaGimnaziu(form, previous);
    } catch (error) {
        fiseGimnaziuAdminStatus(error.message, true);
        return;
    }

    fiseGimnaziuAdminBusy = true;
    const controls = Array.from(form.elements).filter(control => !control.disabled);
    controls.forEach(control => { control.disabled = true; });
    let uploaded = null;
    let saved = false;
    try {
        await fiseGimnaziuAdminUser();
        fiseGimnaziuAdminStatus('Se salvează...');
        if (input.file) {
            uploaded = `${input.payload.sheet_type}/${crypto.randomUUID()}.${input.extension}`;
            const { error: uploadError } = await supabaseClient.storage
                .from(FISE_GIMNAZIU_CONFIG.bucket)
                .upload(uploaded, input.file, { upsert: false });
            if (uploadError) throw uploadError;
            input.payload.file_path = uploaded;
            input.payload.file_name = input.file.name;
        }
        const query = id
            ? supabaseClient.from(FISE_GIMNAZIU_CONFIG.table).update(input.payload).eq('id', id)
            : supabaseClient.from(FISE_GIMNAZIU_CONFIG.table).insert(input.payload);
        const { data, error } = await query.select('id').single();
        if (error || !data) throw error || new Error('Salvarea nu a fost confirmată.');
        saved = true;

        const cleanupWarning = previous?.file_path
            && previous.file_path !== input.payload.file_path
            && !await fiseGimnaziuRemoveFile(previous.file_path);

        if (typeof inregistreazaActiuneAdmin === 'function') {
            inregistreazaActiuneAdmin(id ? 'Fișă actualizată' : 'Fișă adăugată', 'fisa_gimnaziu', input.payload.title, {
                sheet_type: input.payload.sheet_type,
                grade: input.payload.grade
            });
        }
        resetEditorFiseGimnaziu();
        fiseGimnaziuAdminStatus(cleanupWarning ? 'Salvat. Fișierul vechi nu a putut fi curățat din stocare.' : 'Salvat.');
        await incarcaFiseGimnaziuAdmin();
        await reimprospateazaPaginiPubliceFise();
    } catch (error) {
        const cleanupWarning = uploaded && !saved && !await fiseGimnaziuRemoveFile(uploaded);
        fiseGimnaziuAdminStatus(
            (error?.message || 'Eroare la salvare.') + (cleanupWarning ? ' Fișierul încărcat nu a putut fi curățat.' : ''),
            true
        );
    } finally {
        fiseGimnaziuAdminBusy = false;
        controls.forEach(control => { control.disabled = false; });
    }
}

async function incarcaBatchFiseGimnaziu(event) {
    event.preventDefault();
    if (fiseGimnaziuAdminBusy) return;
    const form = fiseGimnaziuBatchForm();
    if (!form) return;

    const sheetType = form.elements.namedItem('sheet_type')?.value.trim() || '';
    const grade = form.elements.namedItem('grade')?.value.trim() || null;
    const published = Boolean(form.elements.namedItem('published')?.checked);
    const files = Array.from(form.elements.namedItem('files')?.files || []);

    const validTypes = FISE_GIMNAZIU_CONFIG.types.map(type => type.key);
    if (!validTypes.includes(sheetType)) {
        fiseGimnaziuBatchStatus('Alege un tip valid de fișă.', true);
        return;
    }
    if (grade && !['5', '6', '7', '8'].includes(grade)) {
        fiseGimnaziuBatchStatus('Alege o clasă validă.', true);
        return;
    }
    if (!files.length) {
        fiseGimnaziuBatchStatus('Selectează cel puțin un fișier pentru încărcare.', true);
        return;
    }

    let validatedFiles;
    try {
        validatedFiles = files.map(valideazaFisierFisaGimnaziu);
    } catch (error) {
        fiseGimnaziuBatchStatus(error.message, true);
        return;
    }

    fiseGimnaziuAdminBusy = true;
    const controls = Array.from(form.elements).filter(control => !control.disabled);
    controls.forEach(control => { control.disabled = true; });
    let uploadedCount = 0;
    let skippedCount = 0;
    const failed = [];

    try {
        await fiseGimnaziuAdminUser();
        const existingKeys = new Set(
            fiseGimnaziuAdminRows.map(row => `${row.grade || ''}|${row.sheet_type}|${row.file_name || ''}`)
        );
        const queue = [];
        for (const item of validatedFiles) {
            const key = `${grade || ''}|${sheetType}|${item.file.name}`;
            if (existingKeys.has(key)) {
                skippedCount += 1;
            } else {
                existingKeys.add(key);
                queue.push(item);
            }
        }

        if (!queue.length) {
            form.elements.namedItem('files').value = '';
            fiseGimnaziuBatchStatus(`Toate cele ${skippedCount} fișiere selectate există deja pentru clasa și tipul ales.`);
            return;
        }

        let processed = 0;
        let cursor = 0;
        const workerCount = Math.min(4, queue.length);

        const runWorker = async () => {
            while (cursor < queue.length) {
                const currentIndex = cursor++;
                const { file, extension } = queue[currentIndex];
                const meta = parseazaMetadateFisaDinNumeFisier(file.name);
                const storagePath = `${sheetType}/${crypto.randomUUID()}.${extension}`;
                let uploadedToStorage = false;
                try {
                    const { error: uploadError } = await supabaseClient.storage
                        .from(FISE_GIMNAZIU_CONFIG.bucket)
                        .upload(storagePath, file, { upsert: false });
                    if (uploadError) throw uploadError;
                    uploadedToStorage = true;

                    const { data, error: dbError } = await supabaseClient
                        .from(FISE_GIMNAZIU_CONFIG.table)
                        .insert({
                            title: meta.title,
                            description: '',
                            body: '',
                            grade,
                            sheet_type: sheetType,
                            lesson_number: meta.lesson_number,
                            sort_order: meta.sort_order,
                            external_url: null,
                            file_path: storagePath,
                            file_name: file.name,
                            published
                        })
                        .select('id')
                        .single();
                    if (dbError || !data) throw dbError || new Error('Inserarea nu a fost confirmată.');
                    uploadedCount += 1;
                } catch (fileError) {
                    if (uploadedToStorage) await fiseGimnaziuRemoveFile(storagePath);
                    failed.push(`${file.name} (${fileError?.message || 'eroare'})`);
                } finally {
                    processed += 1;
                    fiseGimnaziuBatchStatus(`Se încarcă ${processed} din ${queue.length}: ${file.name}...`);
                }
            }
        };

        fiseGimnaziuBatchStatus(`Se încarcă 0 din ${queue.length} fișiere...`);
        await Promise.all(Array.from({ length: workerCount }, runWorker));

        if (uploadedCount > 0 && typeof inregistreazaActiuneAdmin === 'function') {
            inregistreazaActiuneAdmin('Încărcare multiplă fișe', 'fisa_gimnaziu', `${uploadedCount} fișiere (${sheetType})`, {
                sheet_type: sheetType,
                grade,
                uploadedCount,
                skippedCount,
                failedCount: failed.length
            });
        }

        const skippedNote = skippedCount ? ` (${skippedCount} deja existente, omise)` : '';
        if (!failed.length) {
            form.elements.namedItem('files').value = '';
            fiseGimnaziuBatchStatus(`Au fost încărcate cu succes ${uploadedCount} fișiere${skippedNote}.`);
        } else {
            fiseGimnaziuBatchStatus(
                `Încărcate: ${uploadedCount}${skippedNote}. Eșuate (${failed.length}): ${failed.slice(0, 3).join('; ')}${failed.length > 3 ? '...' : ''}`,
                true
            );
        }
        await incarcaFiseGimnaziuAdmin();
        await reimprospateazaPaginiPubliceFise();
    } catch (error) {
        fiseGimnaziuBatchStatus(error?.message || 'Încărcarea multiplă a eșuat.', true);
    } finally {
        fiseGimnaziuAdminBusy = false;
        controls.forEach(control => { control.disabled = false; });
    }
}

async function actiuneFisaGimnaziu(id, action, button) {
    if (fiseGimnaziuAdminBusy) return;
    const row = fiseGimnaziuAdminRows.find(item => String(item.id) === String(id));
    if (!row) return;
    if (action === 'delete' && !confirm(`Ștergi fișa „${row.title}”?`)) return;

    fiseGimnaziuAdminBusy = true;
    button.disabled = true;
    try {
        await fiseGimnaziuAdminUser();
        const query = action === 'delete'
            ? supabaseClient.from(FISE_GIMNAZIU_CONFIG.table).delete().eq('id', id)
            : supabaseClient.from(FISE_GIMNAZIU_CONFIG.table).update({ published: !row.published }).eq('id', id);
        const { data, error } = await query.select('id').single();
        if (error || !data) throw error || new Error('Acțiunea nu a fost confirmată.');

        const cleanupWarning = action === 'delete' && row.file_path && !await fiseGimnaziuRemoveFile(row.file_path);
        const form = fiseGimnaziuForm();
        if (form && form.elements.namedItem('id')?.value === String(id)) {
            if (action === 'delete') resetEditorFiseGimnaziu();
            else form.elements.namedItem('published').checked = !row.published;
        }
        if (typeof inregistreazaActiuneAdmin === 'function') {
            inregistreazaActiuneAdmin(
                action === 'delete' ? 'Fișă ștearsă' : (row.published ? 'Fișă retrasă' : 'Fișă publicată'),
                'fisa_gimnaziu',
                row.title
            );
        }
        fiseGimnaziuAdminStatus(cleanupWarning ? 'Șters. Fișierul nu a putut fi curățat din stocare.' : 'Modificare salvată.');
        await incarcaFiseGimnaziuAdmin();
        await reimprospateazaPaginiPubliceFise();
    } catch (error) {
        fiseGimnaziuAdminStatus(error?.message || 'Acțiunea a eșuat.', true);
    } finally {
        fiseGimnaziuAdminBusy = false;
        button.disabled = false;
    }
}

function initializeazaFiseGimnaziuAdmin(loadVisible = true) {
    const form = fiseGimnaziuForm();
    if (form && !form.dataset.initialized) {
        form.dataset.initialized = 'true';
        form.addEventListener('submit', salveazaFisaGimnaziu);
        document.querySelector('[data-fise-admin-reset]')?.addEventListener('click', () => {
            if (!fiseGimnaziuAdminBusy) resetEditorFiseGimnaziu();
        });
        const batchForm = fiseGimnaziuBatchForm();
        batchForm?.addEventListener('submit', incarcaBatchFiseGimnaziu);
        document.querySelector('[data-fise-admin-refresh]')?.addEventListener('click', () => incarcaFiseGimnaziuAdmin());
        const filters = document.querySelector('[data-fise-admin-filters]');
        filters?.addEventListener('input', () => randareListaFiseGimnaziuAdmin(true));
        filters?.addEventListener('change', () => randareListaFiseGimnaziuAdmin(true));
        document.querySelector('[data-fise-admin-list]')?.addEventListener('click', event => {
            const button = event.target.closest('button');
            if (!button) return;
            if (button.dataset.fiseEdit) editeazaFisaGimnaziu(button.dataset.fiseEdit);
            if (button.dataset.fisePublish) actiuneFisaGimnaziu(button.dataset.fisePublish, 'publish', button);
            if (button.dataset.fiseDelete) actiuneFisaGimnaziu(button.dataset.fiseDelete, 'delete', button);
        });
        document.querySelector('[data-fise-admin-more]')?.addEventListener('click', event => {
            if (!event.target.closest('[data-fise-admin-load-more]')) return;
            fiseGimnaziuAdminLimit += 50;
            randareListaFiseGimnaziuAdmin(false);
        });
    }

    if (loadVisible) {
        const active = document.querySelector('.admin-object-page.is-active');
        if (active?.dataset.adminPage === 'fise-gimnaziu') {
            incarcaFiseGimnaziuAdmin();
        }
    }
}
