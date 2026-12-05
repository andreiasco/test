// Componentă de layout: quiz-page.js
const QUIZ_HTML = `
<div id="pagina-quiz" class="pagina">
<section id="quiz">
    <span id="jocuri" aria-hidden="true"></span>
    <div class="quiz-page-heading">
        <span class="quiz-page-icon" aria-hidden="true">🏰</span>
        <div>
            <h2 class="titlu">Jocuri și quiz-uri</h2>
            <p class="subtitlu">Alege răspunsul în aventura 3D, descoperă cuvinte, pune-le în ordine sau joacă Adevărat / Fals.</p>
        </div>
    </div>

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
            <div><h3 id="quizLeaderboardTitle">Clasament</h3><p>1 punct pentru fiecare răspuns corect, fără bonus final. Punctele se adună din jocurile finalizate.</p></div>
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
    const instructions = "Trage fiecare etichetă în caseta de lângă indiciul potrivit. Poți și să atingi o etichetă și un indiciu, în orice ordine. Punctajul se stabilește la prima verificare.";
    board.innerHTML = `<style>
        alma-match-up {display:block}
        alma-match-up .match-columns {background:#f4e3bf;color:#332719;border:2px solid #aa8555;border-radius:12px;padding:clamp(.65rem,2vw,1.3rem)}
        alma-match-up .match-bank {display:flex;flex-wrap:wrap;justify-content:center;gap:.45rem;background:#fff8e9;padding:.7rem;border-radius:8px;margin-bottom:1rem}
        alma-match-up .match-bank:empty {display:none}
        alma-match-up .match-rows {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,19rem),1fr));gap:.65rem 1rem}
        alma-match-up .match-row {display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);align-items:stretch;gap:.45rem}
        alma-match-up .match-tile {touch-action:none;font:inherit;min-height:44px;padding:.5rem;border-radius:.45rem;overflow-wrap:anywhere;white-space:normal;color:inherit}
        alma-match-up .match-tile:disabled:not([aria-pressed=true]) {opacity:.68}
        alma-match-up .match-tile[data-id] {color:#261a2a;background:var(--card-color);border:1px solid #715c4c;box-shadow:0 2px 2px #50331c36;cursor:grab;user-select:none}
        alma-match-up .match-empty {border:2px dashed #846847;background:#fffaef}
        alma-match-up .match-clue {border:0;background:transparent;text-align:left;cursor:pointer}
        alma-match-up .match-tile[aria-pressed=true],alma-match-up .match-over {outline:3px solid #aa7000;outline-offset:2px}
        alma-match-up .match-tile[data-result=correct] {background:#d7f4df;color:#114624;border-color:#36814b}
        alma-match-up .match-tile[data-result=wrong] {background:#ffe5df;color:#74291e;border-color:#ad5145}
        .match-drag-copy {position:fixed;pointer-events:none;z-index:99999;background:#40306a;color:white;border-radius:.6rem;padding:.6rem;max-width:45vw;box-shadow:0 3px 12px #0004}
    </style><p class="match-instructions"></p><div class="match-columns"><div class="match-bank" aria-label="Etichete"></div><div class="match-rows" aria-label="Indicii"></div></div><button type="button" class="quiz-start-btn match-check">Verifică răspunsurile</button>`;
    board.querySelector(".match-instructions").textContent = instructions;

    status.textContent = "";
    const bank = board.querySelector(".match-bank");
    const rows = board.querySelector(".match-rows");
    const check = board.querySelector(".match-check");
    const labels = pairs.map(pair => pair[1]);
    const order = shuffle(labels.map((_, i) => i));
    const slots = pairs.map(() => null);
    let selected = null, finished = false, firstScore = null;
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
            const colors = ["#fee487", "#a9dfca", "#b9dafa", "#efbada", "#d0c4f6"];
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
        check.disabled = slots.includes(null);
    }
    function place(id, slot) {
        const previous = slots.indexOf(id);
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
        check.disabled = true;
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
        if (selected) pairWith(tile);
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
    };
    check.onclick = () => {
        if (finished || selected || slots.includes(null)) return;
        let score = 0;
        rows.querySelectorAll("[data-slot]").forEach((b, i) => {
            const ok = slots[i] === i;
            score += Number(ok);
            b.dataset.result = ok ? "correct" : "wrong";
            const mark = ok ? "Corect" : "Greșit";
            b.textContent = (ok ? "✓ " : "✗ ") + pairs[i][0];
            b.setAttribute("aria-label", pairs[i][0] + " — " + labels[slots[i]] + ". " + mark);
        });
        if (firstScore === null) firstScore = score;
        finished = score === slots.length;
        check.disabled = true;
        status.textContent = finished ? "Felicitări! Ai asociat corect toate cele " + score + " perechi."
            : "Perechi corecte: " + score + " din " + slots.length + ". Mută etichetele marcate cu ✗ și verifică din nou.";
        if (finished) {
            check.textContent = "Vezi rezultatul";
            check.disabled = false;
            check.onclick = () => complete(firstScore);
        }
    };
}
