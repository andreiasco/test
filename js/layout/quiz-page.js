// Componentă de layout: quiz-page.js
const QUIZ_HTML = `
<div id="pagina-quiz" class="pagina alma-page alma-editorial-page">
<section id="quiz">
    <span id="jocuri" aria-hidden="true"></span>
    <header class="editorial-masthead books-masthead quiz-page-heading">
        <div class="editorial-masthead-inner books-masthead-inner">
            <a class="alma-back editorial-back books-back" href="#elevi">← Biblioteca elevului</a>
            <p class="editorial-kicker books-kicker">EXERSEAZĂ INTERACTIV · AVENTURI &amp; QUIZ-URI</p>
            <h1 class="titlu editorial-title books-title">Jocuri și quiz-uri</h1>
            <p class="subtitlu editorial-lead books-lead">Alege răspunsul în aventura 3D, descoperă cuvinte, pune-le în ordine sau joacă Adevărat / Fals.</p>
        </div>
        <svg class="editorial-masthead-ornament books-masthead-ornament" viewBox="0 0 220 180" fill="none" aria-hidden="true">
            <circle cx="132" cy="90" r="76" stroke="currentColor" stroke-width="0.9" stroke-dasharray="3 5"/>
            <circle cx="132" cy="90" r="58" stroke="currentColor" stroke-width="0.8"/>
            <path d="M132 22v14M132 144v14M64 90h14M186 90h14" stroke="currentColor" stroke-width="0.9"/>
            <path d="M102 64h60v54h-60V64Zm0 14h60M116 64v-10h10v10m12 0v-10h10v10M124 118V96a8 8 0 0 1 16 0v22" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round"/>
            <path d="M132 42l4 6-4 6-4-6 4-6Z" fill="currentColor" fill-opacity="0.45"/>
        </svg>
    </header>

    <div id="interactive" class="quizuri quiz-interactive-section">
        <div id="quizInteractiveLista" class="interactive-quiz-list">
            <p class="quiz-empty">Se încarcă quiz-urile...</p>
        </div>

        <style>#quizPlayer[data-game-mode="match_up"] .castle-hud {display:none}</style>
        <div id="quizPlayer" class="quiz-player castle-player ascuns">
            <div class="quiz-player-topbar castle-topbar">
                <button type="button" id="quizCloseButton" class="quiz-close-btn" aria-label="Ieși din quiz">← Ieși din joc</button>
                <div class="quiz-player-title-wrap"><strong id="quizPlayerTitle">Joc interactiv</strong><small id="quizModeLabel">Alege un mod de joc</small><small id="quizWorldLabel">Castel</small></div>
                <div class="castle-topbar-actions"><button type="button" id="quizSoundToggle" class="quiz-sound-btn" aria-pressed="true">🔊 Sunet</button><span id="quizLiveScore">Scor: 0</span></div>
            </div>

            <div class="castle-hud" aria-live="polite">
                <div class="castle-lives-wrap">
                    <span class="castle-hud-label">Vieți</span>
                    <div id="quizLives" class="castle-lives" aria-label="3 vieți">❤️ ❤️ ❤️</div>
                </div>
                <div class="castle-progress-wrap">
                    <div class="quiz-progress-track"><div id="quizProgressBar"></div></div>
                    <span id="quizCounter">Provocarea 1</span>
                </div>
                <div class="castle-timer-wrap">
                    <span class="castle-hud-label">Timp</span>
                    <span id="quizTimer" class="quiz-timer">20s</span>
                </div>
            </div>

            <section id="quizRouteHud" class="quiz-route-hud" aria-label="Traseul aventurii" hidden>
                <div class="quiz-route-heading">
                    <div><span class="quiz-route-eyebrow">Traseul aventurii</span><p id="quizRouteStatus" role="status" aria-live="polite"></p></div>
                    <button type="button" id="quizMapToggle" class="quiz-route-toggle" aria-controls="castleCanvas" aria-pressed="false" disabled>Vezi harta</button>
                </div>
                <ol id="quizRouteStops" class="quiz-route-stops" aria-label="Întâlniri pe traseu"></ol>
            </section>

            <div id="castleScene" class="castle-scene" aria-label="Hartă 3D a aventurii">
                <canvas id="castleCanvas"></canvas>
                <div class="castle-vignette" aria-hidden="true"></div>
                <div id="castleLoading" class="castle-loading">Se pregătește nivelul...</div>
                <div id="castleDialogue" class="castle-dialogue ascuns" aria-live="polite"></div>
                <button type="button" id="castleSkipAnimation" class="castle-skip ascuns">Sari animația »</button>
            </div>

            <div id="quizQuestionStage" class="castle-question-stage"></div>
            <div id="quizRezultat" class="quiz-result ascuns"></div>
        </div>
    </div>

    <section class="quiz-leaderboard" data-quiz-leaderboard aria-labelledby="quizLeaderboardTitle">
        <div class="quiz-leaderboard-heading">
            <div><h3 id="quizLeaderboardTitle">Clasament</h3><p>1 punct pentru fiecare răspuns corect, fără bonus final. Fiecare joc are propriul clasament. Punctele se adună doar pentru jocul selectat.</p></div>
            <button type="button" class="quiz-leaderboard-refresh" data-leaderboard-refresh>Actualizează</button>
        </div>
        <div data-leaderboard-content aria-live="polite"><p class="quiz-leaderboard-message">Conectează-te pentru a vedea clasamentul.</p></div>
    </section>

</section>
</div>`;

function renderMatchUp(stage, questions, complete) {
    const game = document.createElement("alma-match-up");
    const board = document.createElement("div");
    const status = document.createElement("p");
    status.setAttribute("role", "status");
    game.append(board, status);
    stage.replaceChildren(game);
    const pairs = shuffle(questions.map(q => [q.text, q.target]));
    const instructions = "Trage fiecare etichetă în caseta de lângă indiciul potrivit. Poți și să atingi o etichetă și un indiciu, în orice ordine. Apasă din nou sau Escape pentru a anula selecția. Punctajul se stabilește la prima verificare.";
    board.className = "match-corkboard";
    board.innerHTML = `<link rel="stylesheet" href="css/match-up.css?v=starry-9"><div class="match-sky" aria-hidden="true"></div><p class="match-instructions"></p><div class="match-toolbar"><span class="match-progress" role="status"></span><button type="button" class="match-undo" disabled>Anulează ultima mutare</button><button type="button" class="match-cancel" disabled>Anulează selecția</button></div><div class="match-columns"><div class="match-bank" aria-label="Etichete"></div><div class="match-rows" aria-label="Indicii"></div></div><button type="button" class="quiz-start-btn match-check">Verifică răspunsurile</button>`;
    board.querySelector(".match-instructions").textContent = instructions;

    status.textContent = "";
    const bank = board.querySelector(".match-bank");
    const rows = board.querySelector(".match-rows");
    const check = board.querySelector(".match-check");
    const labels = pairs.map(pair => pair[1]);
    const order = shuffle(labels.map((_, i) => i));
    const slots = pairs.map(() => null);
    let selected = null, finished = false, firstScore = null;
    const history = [];
    const results = pairs.map(() => null);
    const progress = board.querySelector(".match-progress");
    const undo = board.querySelector(".match-undo");
    const cancel = board.querySelector(".match-cancel");
    function updateControls() {
        const filled = slots.filter(id => id !== null).length;
        progress.textContent = filled + " din " + slots.length + " perechi asociate";
        check.disabled = finished || selected !== null || filled !== slots.length;
        undo.disabled = finished || firstScore !== null || history.length === 0;
        cancel.disabled = finished || selected === null;
    }
    function clearSelection(message = "Selecție anulată. Alege o etichetă sau un indiciu.") {
        selected = null;
        board.querySelectorAll(".match-tile").forEach(tile => {
            tile.disabled = false;
            tile.setAttribute("aria-pressed", "false");
        });
        updateControls();
        status.textContent = message;
    }
    cancel.onclick = () => clearSelection();
    undo.onclick = () => {
        if (finished || firstScore !== null || !history.length) return;
        slots.splice(0, slots.length, ...history.pop());
        results.fill(null);
        selected = null;
        draw();
        status.textContent = "Ultima mutare a fost anulată.";
    };
    board.onkeydown = e => {
        if (e.key === "Escape" && selected && !drag) {
            e.preventDefault();
            clearSelection();
        }
    };
    const buttonFor = (id, slot) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "match-tile";
        if (slot !== null) b.dataset.slot = slot;
        if (id !== null) {
            b.dataset.id = id;
        }
        b.setAttribute("aria-pressed", "false");
        if (id !== null) {
            const colors = ["#7ee8b0", "#ff91c8", "#8ec5ff", "#ffe477", "#c7a6ff", "#ffb580"];
            b.style.setProperty("--card-color", colors[id % colors.length]);
            b.textContent = labels[id];
        } else {
            b.textContent = pairs[slot][0];
            b.classList.add("match-clue");
        }
        return b;
    };
    function draw() {
        bank.replaceChildren(...order.filter(id => !slots.includes(id)).map(id => buttonFor(id, null)));
        rows.replaceChildren();
        pairs.forEach((_, i) => {
            const row = document.createElement("div");
            row.className = "match-row";
            row.dataset.row = i;
            const clueButton = buttonFor(null, i);
            if (results[i]) {
                clueButton.dataset.result = results[i];
                clueButton.textContent = (results[i] === "correct" ? "✓ " : "✗ ") + pairs[i][0];
                clueButton.setAttribute("aria-label", pairs[i][0] + " — " + labels[slots[i]] + ". " + (results[i] === "correct" ? "Corect" : "Greșit"));
            }
            if (slots[i] === null) {
                const space = document.createElement("span");
                space.className = "match-empty";
                space.setAttribute("aria-hidden", "true");
                row.append(space, clueButton);
            } else {
                row.append(buttonFor(slots[i], null), clueButton);
            }
            rows.append(row);
        });
        updateControls();
    }
    function place(id, slot) {
        if (firstScore === null) history.push([...slots]);
        const previous = slots.indexOf(id);
        results[slot] = null;
        if (previous !== -1) results[previous] = null;
        if (previous !== -1) slots[previous] = slots[slot];
        slots[slot] = id;
        selected = null;
        draw();
        rows.querySelector('[data-slot="' + slot + '"]').focus({preventScroll:true});
        status.textContent = labels[id] + " — " + pairs[slot][0];
    }
    draw();
    let drag = null, suppressClick = false;
    const sideOf = tile => tile.hasAttribute("data-slot") ? "clue" : "label";
    function selectTile(tile) {
        if (selected) return;
        const side = sideOf(tile);
        selected = {side, index:Number(side === "clue" ? tile.dataset.slot : tile.dataset.id)};
        tile.setAttribute("aria-pressed", "true");
        board.querySelectorAll(".match-tile").forEach(other => { other.disabled = other !== tile && sideOf(other) === side; });
        updateControls();
        status.textContent = side === "clue" ? "Alege eticheta potrivită." : "Alege indiciul potrivit.";
    }
    function pairWith(tile) {
        if (!selected || sideOf(tile) === selected.side) return;
        if (selected.side === "label") place(selected.index, Number(tile.dataset.slot));
        else place(Number(tile.dataset.id), selected.index);
    }
    function tileAt(element, dropping = false) {
        const row = element?.closest("[data-row]");
        if (dropping && selected?.side === "label" && row) return row.querySelector("[data-slot]");
        return element?.closest(".match-tile") || row?.querySelector("[data-slot]");
    }
    board.onclick = e => {
        if (finished || suppressClick) return;
        const tile = tileAt(e.target);
        if (!tile || tile.disabled) return;
        if (selected && sideOf(tile) === selected.side) {
            const index = Number(selected.side === "clue" ? tile.dataset.slot : tile.dataset.id);
            if (index === selected.index) clearSelection();
        } else if (selected) pairWith(tile);
        else selectTile(tile);
    };
    board.onpointerdown = e => {
        const tile = tileAt(e.target);
        if (finished || selected || drag || e.button !== 0 || !tile || tile.disabled) return;
        drag = {pointer:e.pointerId, x:e.clientX, y:e.clientY, tile};
        tile.setPointerCapture(e.pointerId);
    };
    const targetAt = e => {
        const tile = tileAt(document.elementFromPoint(e.clientX, e.clientY), true);
        return tile && board.contains(tile) && selected && sideOf(tile) !== selected.side ? tile : null;
    };
    board.onpointermove = e => {
        if (!drag || drag.pointer !== e.pointerId) return;
        if (!drag.copy) {
            if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
            selectTile(drag.tile);
            drag.copy = document.createElement("span");
            drag.copy.className = "match-drag-copy";
            drag.copy.setAttribute("aria-hidden", "true");
            drag.copy.style.setProperty("--card-color", drag.tile.style.getPropertyValue("--card-color") || "#fff38a");
            drag.copy.textContent = selected.side === "label" ? labels[selected.index] : pairs[selected.index][0];
            board.append(drag.copy);
        }
        drag.copy.style.left = (e.clientX + 8) + "px";
        drag.copy.style.top = (e.clientY + 8) + "px";
        drag.over?.classList.remove("match-over");
        drag.over = targetAt(e);
        drag.over?.classList.add("match-over");
    };
    board.onpointerup = board.onpointercancel = e => {
        if (!drag || drag.pointer !== e.pointerId) return;
        const current = drag;
        drag = null;
        if (!current.copy) return;
        current.copy.remove();
        current.over?.classList.remove("match-over");
        suppressClick = true;
        setTimeout(() => { suppressClick = false; }, 0);
        const target = e.type === "pointerup" && targetAt(e);
        if (target) pairWith(target);
        else clearSelection("Mutare anulată. Alege din nou o etichetă sau un indiciu.");
    };
    check.onclick = () => {
        if (finished || selected || slots.includes(null)) return;
        let score = 0;
        rows.querySelectorAll("[data-slot]").forEach((b, i) => {
            const ok = slots[i] === i;
            score += Number(ok);
            results[i] = b.dataset.result = ok ? "correct" : "wrong";
            const mark = ok ? "Corect" : "Greșit";
            b.textContent = (ok ? "✓ " : "✗ ") + pairs[i][0];
            b.setAttribute("aria-label", pairs[i][0] + " — " + labels[slots[i]] + ". " + mark);
        });
        if (firstScore === null) {
            firstScore = score;
            history.length = 0;
        }
        finished = score === slots.length;
        updateControls();
        status.textContent = finished ? "Felicitări! Ai asociat corect toate cele " + score + " perechi."
            : "Perechi corecte: " + score + " din " + slots.length + ". Mută etichetele marcate cu ✗ și verifică din nou.";
        if (finished) {
            check.textContent = "Vezi rezultatul";
            check.disabled = false;
            board.querySelectorAll(".match-tile").forEach(tile => { tile.disabled = true; });
            check.onclick = () => {
                check.disabled = true;
                complete(firstScore);
            };
        }
    };
}
