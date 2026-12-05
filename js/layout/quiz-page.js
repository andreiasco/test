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
        <alma-match-up></alma-match-up>
        <div id="quizInteractiveLista" class="interactive-quiz-list">
            <p class="quiz-empty">Se încarcă quiz-urile...</p>
        </div>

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

class AlmaMatchUp extends HTMLElement {
    connectedCallback() {
        this.innerHTML = `<details class="alma-category quiz-type-menu">
            <summary><span class="alma-icon" aria-hidden="true">🧩</span><span><strong>Match Up</strong><small>Asociază fiecare indiciu cu răspunsul potrivit.</small></span><span class="alma-chevron" aria-hidden="true">+</span></summary>
            <div class="quiz-type-list"><label>Set de perechi <select></select></label>
            <button type="button" class="quiz-start-btn">Începe jocul</button>
            <div class="match-board"></div><p role="status" aria-live="polite"></p></div></details>`;
        const select = this.querySelector("select");
        const start = this.querySelector("button");
        const board = this.querySelector(".match-board");
        const status = this.querySelector("[role=status]");
        const demo = [
            ["Descoperă un cuvânt literă cu literă.", "Spânzurătoarea"],
            ["Decide dacă o afirmație este corectă.", "Adevărat / Fals"],
            ["Reconstituie o succesiune de cuvinte.", "Pune în ordine"],
            ["Selectează varianta corectă în aventura 3D.", "Alege răspunsul"]
        ];
        const sets = new Map([["demo", demo]]);
        select.add(new Option("Descoperă jocurile EDU ALMA", "demo"));
        const refresh = () => {
            if (typeof quizuriPublice === "undefined") return;
            for (const quiz of quizuriPublice) {
                if (sets.has(quiz.id)) continue;
                const pairs = [];
                const clues = new Set(), answers = new Set();
                for (const question of quiz.questions) {
                    const answer = question.type === "hangman" ? question.target :
                        question.type === "multiple_choice" ? question.answers[question.correctIndex] : "";
                    const clue = question.text.toLocaleLowerCase("ro");
                    const key = answer.toLocaleLowerCase("ro");
                    if (!answer || clues.has(clue) || answers.has(key)) continue;
                    pairs.push([question.text, answer]);
                    clues.add(clue);
                    answers.add(key);
                }
                if (pairs.length < 2) continue;
                sets.set(quiz.id, pairs);
                select.add(new Option(quiz.title, quiz.id));
            }
        };
        this.querySelector("details").addEventListener("toggle", refresh);
        select.addEventListener("focus", refresh);
        select.addEventListener("change", () => {
            board.replaceChildren();
            status.textContent = "";
            start.textContent = "Începe jocul";
        });
        start.addEventListener("click", async () => {
            const { data } = await supabaseClient.auth.getSession();
            if (!data?.session) { afiseazaLogin(); return; }
            const pairs = shuffle(sets.get(select.value)).slice(0, 5);
            let selected = null, matched = 0, mistakes = 0;
            board.replaceChildren();
            board.style.cssText = "display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.75rem";
            status.textContent = "Alege un indiciu din stânga, apoi răspunsul din dreapta.";
            start.textContent = "Joacă din nou";
            for (const side of [0, 1]) {
                const column = document.createElement("div");
                column.style.cssText = "display:flex;flex-direction:column;gap:.5rem";
                board.append(column);
                for (const pair of shuffle(pairs)) {
                    const button = document.createElement("button");
                    button.type = "button";
                    button.className = "ordering-chip";
                    button.style.cssText = "min-height:44px;white-space:normal;overflow-wrap:anywhere";
                    button.textContent = pair[side];
                    column.append(button);
                    if (side === 0) button.setAttribute("aria-pressed", "false");
                    button.addEventListener("click", () => {
                        if (side === 0) {
                            if (selected) {
                                selected.button.setAttribute("aria-pressed", "false");
                                selected.button.style.outline = "";
                            }
                            selected = { pair, button };
                            button.setAttribute("aria-pressed", "true");
                            button.style.outline = "3px solid currentColor";
                            status.textContent = "Alege răspunsul pentru „" + pair[0] + "”.";
                        } else if (!selected) {
                            status.textContent = "Alege mai întâi un indiciu din stânga.";
                        } else if (selected.pair !== pair) {
                            mistakes++;
                            status.textContent = "Perechea nu se potrivește. Încearcă alt răspuns.";
                        } else {
                            selected.button.style.outline = "";
                            selected.button.setAttribute("aria-pressed", "false");
                            for (const item of [selected.button, button]) {
                                item.disabled = true;
                                item.textContent = "✓ " + item.textContent;
                            }
                            selected = null;
                            matched++;
                            status.textContent = matched === pairs.length
                                ? `Ai găsit toate cele ${matched} perechi! Încercări greșite: ${mistakes}.`
                                : `Corect! Perechi găsite: ${matched} din ${pairs.length}.`;
                        }
                    });
                }
            }
        });
    }
}
customElements.define("alma-match-up", AlmaMatchUp);
