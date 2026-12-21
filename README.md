# EDU ALMA — navigare și identitate

Niveluri vizuale pentru quiz-uri: **Castel, Zăpadă, Deșert și Junglă**, selectabile la creare și editare în Panou administrator → Jocuri. Pentru salvare, rulează [supabase/quiz-worlds.sql](supabase/quiz-worlds.sql). Vezi [camerele și pașii de verificare](supabase/QUIZ_WORLDS.md).

Interfața include bibliotecile Elevi și Profesori, Școala Altfel, Reviste, Jocuri și Profesor AI. Harta, povestea echipei, contactul, informațiile despre abonamente și ajutorul sunt accesibile direct în bara principală. Rutele existente (`#limba`, `#literatura`, `#quiz`, `#harta`, `#revista`) sunt păstrate.

- `js/layout/catalog-pages.js`: categorii extensibile și legături către biblioteca existentă; colecțiile fără materiale sunt marcate „În pregătire”. Nu creează și nu mută înregistrări Supabase.
- `css/themes/alma.css`: identitate bleumarin și auriu, componente și adaptare pentru mobil.
- `assets/edu-alma-emblem.png`: emblemă restaurată cu ImageGen din fotografia furnizată, folosită în antet, pe pagina Acasă și în subsol. Pentru reproducere tipografică exactă se poate înlocui cu fișierul original al siglei.
- Jocuri deschide direct catalogul de quiz-uri; pornirea unei aventuri și asistentul păstrează autentificarea existentă. Nu sunt introduse plăți, prețuri, drepturi premium sau emitere de adeverințe. Pagina Abonamente explică starea actuală.
- Validare: `node --test tests/catalog-navigation.test.cjs tests/ai-local.test.cjs`.

# Colecții educaționale dedicate

Elevi și Profesori au pagini și formulare distincte pentru fiecare tip de resursă. Creațiile elevilor se gestionează în secțiunea Revistă. Informațiile despre adeverințe și fluxul publicării sunt statice.

1. Activează colecțiile: [education-resources.sql](supabase/education-resources.sql).
2. Activează manualele digitale: [manuale-digitale.sql](supabase/manuale-digitale.sql).
3. Vezi [instrucțiunile și diferențele dintre colecții](supabase/EDUCATION_RESOURCES.md).

# Profesor AI online și generator local

Profesorul AI al elevilor apelează OpenAI Responses API prin funcția Supabase `ai-assistant`, cu modelul `gpt-5.4-mini`; elevul nu descarcă un model. Codul funcției este în [`supabase/functions/ai-assistant/index.ts`](supabase/functions/ai-assistant/index.ts); pașii de configurare și publicare sunt în [instrucțiunile funcției](supabase/functions/ai-assistant/README.md). Funcția păstrează căutarea în materialele site-ului și limita de 4096 de tokeni generați, iar interfața semnalează răspunsurile incomplete. Cheia `OPENAI_API_KEY` se configurează în Supabase. API-ul se facturează separat de abonamentul ChatGPT. Publicarea în Supabase și un răspuns real trebuie verificate separat; testele locale simulează serviciile externe. Generatorul administratorului rămâne local. Vezi [AI_LOCAL.md](AI_LOCAL.md) pentru detalii.

# Quiz Castel — materiale, mișcare și sunet

Scena folosește hărți PBR generate local, cu seed-uri stabile, pentru piatră, dale și lemn (`js/site/castle-materials.js`): culoare, relief și rugozitate. Arcadele, lumina caldă a torțelor și reflexiile discrete dau coridorului mai multă profunzime. Nu sunt adăugate pachete externe de texturi sau sunete.

Monștrii incluși folosesc modelele anatomice din `castle-monsters-humanoids.js` și `castle-monsters-creatures.js`: fețe orientate spre jucător, membre rotunjite, coaste, armură stratificată, țesătură, coarne și aripi cu membrane și degete de susținere. `castle-monsters.js` generează relieful suprafețelor și unește geometria statică pe materiale, păstrând articulațiile pentru animații. Profilul mobil reduce geometria. Modelele sunt create în proiect, fără descărcări suplimentare de personaje.

Un `path` GLB personalizat din `CastleQuizAssets.monsters` păstrează prioritatea. Pentru revenirea la unul dintre GLB-urile originale, se adaugă `detailed: false` la descriptorul său. GLB-urile și variantele procedurale simple rămân disponibile dacă modelul detaliat nu se poate construi.

Eroul din `castle-hero.js` este un cavaler orientat spre adversari, cu coif închis, armură din plăci, sabie și scut curbat. Echipamentul este legat de articulațiile brațelor, iar mersul ține cont de greutatea lui și de înălțimea podelei. `CastleQuizModelKit` partajează utilitarele de geometrie și suprafețe cu monștrii. Un GLB personalizat pentru erou păstrează prioritatea; `CastleQuizAssets.hero.detailed = false` activează modelul original.

`castle-combat.js` sincronizează apropierea, pregătirea loviturii, contactul și revenirea: un răspuns corect declanșează atacul cu sabia, iar unul greșit atacul adversarului și reacția cu scutul. Sunetele scurte de sabie, impact și armură pornesc în fazele corespunzătoare. Mișcarea redusă și sărirea animației evită efectele de contact; închiderea scenei oprește efectele active.

Coatele, încheieturile, genunchii și gleznele au pivoturi proprii. Sabia și scutul păstrează priza în mână pe tot parcursul duelului; pașii urmăresc distanța, iar piciorul de sprijin rămâne pe podea în timpul loviturii. Contactul are o scurtă fază de rezistență, urmată de continuarea mișcării și o reacție adaptată masei adversarului. Adversarii așteaptă în interiorul încăperii, iar camera urmărește confruntarea fără saltul anterior dintre poziții fixe.

`castle-atmosphere.js` adaugă flăcări modelate și suporturi de fier pentru torțe, butoaie și detalii de piatră, un cadru pentru fereastra sălii finale și elemente specifice zăpezii, deșertului și junglei. Detaliile sunt grupate pe materiale și păstrează liber culoarul duelului.

Spânzurătoarea are o scenă SVG proprie (`hangman-view.js` și `hangman.css`), cu structură de lemn, frânghie și personaj completat progresiv. Desenul respectă viețile disponibile la începutul cuvântului; greșelile și literele găsite apar imediat, iar tastatura poate fi folosită și fizic. În timpul reacției 3D, cronometrul este oprit și apoi reia exact timpul rămas. Literele repetate, ieșirea din quiz și răspunsurile întârziate nu mai aplică penalizări repetate.

- `js/site/castle-rig.js` ancorează pivoturile membrelor GLB la articulații, păstrând geometria atașată corpului în timpul animației.
- Mersul și apelurile `CastleQuizAudio.footstep()` urmăresc distanța parcursă. Ușa se deschide în jurul balamalei, iar pașii programați sunt opriți când mișcarea este sărită.
- Sunetul procedural include pași variați, reflexii scurte de încăpere și ambianță discretă. Dezactivarea sunetului, ascunderea paginii și ieșirea din quiz opresc sursele active.
- `prefers-reduced-motion` reduce mișcarea și efectele. Profilul pentru suprafețe mici limitează rezoluția, umbrele și frecvența de randare; performanța pe un telefon real trebuie verificată pe dispozitiv.

Cu **Node.js 24**, **jsdom@26.1.0** și **three@0.185.1** disponibile prin `NODE_PATH`, din rădăcina proiectului:

```sh
NODE_PATH="/workspace/.cloud-onboarding/test/node_modules${NODE_PATH:+:$NODE_PATH}" \
  node --test tests/*.test.cjs
NODE_PATH="/workspace/.cloud-onboarding/test/node_modules${NODE_PATH:+:$NODE_PATH}" \
  node tests/ai-dom-check.cjs
```

Prima comandă include regresiile pentru rig (`tests/castle-rig.test.cjs`), geometria și articulațiile monștrilor (`tests/castle-monsters.test.cjs`) și ciclul de viață audio (`tests/quiz-audio.test.cjs`). Aspectul WebGL și tranzițiile se verifică separat în browser, pentru camerele tematice, dimensiuni desktop/mobil și preferința de mișcare redusă.

# Site modularizat

Structura proiectului a fost reorganizată fără schimbarea logicii existente. Fișierele mari `js/site.js`, `js/admin.js` și `css/site.css` au fost împărțite pe responsabilități.

## JavaScript

- `js/core/config.js` — Supabase, bucket-uri și referințe globale
- `js/core/layout.js` — structura HTML generată de aplicație
- `js/core/theme-quiz.js` — temă și quiz
- `js/core/auth.js` — login, register, resetare parolă, roluri și sesiune
- `js/site/ui-helpers.js` — search toggle și helper-e UI
- `js/site/search-map.js` — căutare și harta autorilor
- `js/site/storage.js` — utilitare pentru căile Storage
- `js/site/authors.js` — încărcarea autorilor și operelor pe site
- `js/site/language.js` — materialele de Limba română
- `js/site/pdf.js` — preview, URL-uri semnate și descărcări PDF/Word
- `js/admin/authors-create.js` — adăugare autori
- `js/admin/authors-select.js` — popularea selectului de autori
- `js/admin/works-create.js` — adăugare opere și resurse
- `js/admin/authors-manage.js` — administrarea autorilor existenți
- `js/admin/language-manage.js` — administrarea materialelor de Limba română
- `js/admin/works-list.js` — lista și administrarea operelor
- `js/admin/resources-replace.js` — înlocuirea PDF-urilor și resurselor
- `js/admin/resources-delete-list.js` — ștergere și listare resurse PDF
- `js/init.js` — rutare și inițializarea paginii

Ordinea scripturilor din `index.html` și `admin.html` este importantă și a fost actualizată.

## CSS

`css/site.css` este acum un fișier-index cu `@import`, iar stilurile sunt împărțite în:

- `css/base/` — reset și responsive
- `css/components/` — navigație, search, hero, carduri, autori, quiz, login, butoane etc.
- `css/pages/` — home, admin și hartă
- `css/themes/` — stilurile comune și dark mode

`css/admin.css` a rămas separat deoarece este deja foarte mic.

## Copii originale

Fișierele mari originale sunt păstrate în `_original/` doar ca backup și nu sunt încărcate de pagini.

## Verificări efectuate

- toate modulele JavaScript trec verificarea de sintaxă (`node --check`)
- conținutul JavaScript modularizat este identic, în aceeași ordine, cu fișierele originale
- referințele locale din `index.html` și `admin.html` indică fișiere existente
- nu mai există referințe active la vechile `js/site.js` și `js/admin.js`

## Etapa 2 – layout împărțit în componente

Fișierul `js/core/layout.js`, care avea aproximativ 1.040 de linii, este acum doar asamblorul componentelor de layout.

Componentele principale sunt în `js/layout/`:
- `nav.js` – bara de navigare și instrumentele de cont/căutare;
- `home.js` – pagina Acasă;
- `language-page.js` – pagina Limba română;
- `literature-page.js` – pagina Literatura română;
- `map-page.js` – asamblarea paginii Hartă;
- `quiz-page.js` – pagina Quiz;
- `magazine-page.js` – pagina Revista;
- `login-modal.js`, `pdf-modal.js`, `author-modal.js` – ferestre modale;
- `footer.js` – footerul;
- `admin-panel.js` – asamblează componentele panoului admin.

### Harta
SVG-ul mare al României a fost separat în `js/layout/map/`. Fiecare regiune istorică are propriul fișier (`ro-ba.js`, `ro-cr.js`, `ro-ma.js`, `ro-tr.js`, `ro-ol.js`, `ro-mu.js`, `ro-do.js`, `ro-mo.js`, `ro-bc.js`), iar `shell.js` conține structura paginii fără traseele SVG.

### Panoul admin
Markup-ul panoului de administrare a fost separat în `js/layout/admin-panel/`:
- `author-form.js` – formular autor;
- `work-form.js` – formular operă;
- `language-chapter-form.js` – formular capitol;
- `language-material-form.js` – formular material;
- `language-list.js` – lista capitole/materiale;
- `authors-list.js` – lista autorilor;
- `works-list.js` – lista operelor;
- `pdf-list.js` – lista PDF-urilor;
- `shell.js` – cadrul panoului.

`index.html` și `admin.html` au fost actualizate cu ordinea corectă de încărcare. Fișierul vechi de layout din prima etapă este păstrat ca backup în `_original/layout-stage1.js`.

## Quiz-uri interactive animate

Versiunea include un sistem nativ de quiz-uri administrabile din panoul de administrator.

### Activare în Supabase
1. Deschide proiectul Supabase > SQL Editor.
2. Rulează `supabase/quizzes.sql` o singură dată.
3. Verifică faptul că utilizatorul administrator are `role = 'admin'` în tabelul `profiles` (site-ul folosește deja această verificare pentru panoul admin).

### Pentru administrator
În `admin.html` există secțiunea **Quiz-uri interactive**. Administratorul poate:
- crea titlul, descrierea și clasa;
- alege timpul pe întrebare;
- adăuga oricâte întrebări;
- introduce 2–4 variante și marca răspunsul corect;
- adăuga o explicație opțională;
- salva ca publicat sau ciornă;
- edita, publica/ascunde și șterge quiz-uri existente.

### Pentru utilizator
În pagina `#quiz`, jocurile site-ului încarcă direct quiz-urile publicate din Supabase. Player-ul include progres, cronometru, punctaj, feedback și ecran final.

## Quiz aventură 3D în castel

Versiunea actuală include un creator de quiz pentru administrator și un player tip aventură:

- elevul începe cu exact 3 vieți;
- fiecare întrebare este o întâlnire cu un monstru;
- răspuns greșit = pierderea unei vieți;
- după greșeală monstrul poate spune „De data aceasta te iert. Te las să treci mai departe.”;
- la 0 vieți quiz-ul se termină imediat (Game Over);
- ultima întrebare este tratată automat ca boss final (dragon);
- fiecare răspuns corect valorează 1 punct; la final, totalul este numărul răspunsurilor corecte, fără bonusuri;
- clasamentul comun adună punctele din jocurile finalizate și poate fi golit de administrator din secțiunea Jocuri; configurare în `supabase/QUIZ_LEADERBOARD.md`;
- administratorul poate alege tipul întrebării (alegere multiplă / adevărat-fals), monstrul, replicile și explicația;
- există previzualizare înainte de publicare.

### Activare Supabase

Rulează `supabase/quizzes.sql` în Supabase > SQL Editor. Scriptul poate fi rulat și dacă tabela `quizzes` exista deja; adaugă noile coloane `game_mode`, `difficulty` și `lives`.

### 3D

Motorul este în `js/site/castle-3d.js` și creează procedural castelul, personajul și monștrii. Three.js este încărcat ca modul din CDN. Dacă WebGL/Three.js nu se poate încărca, întrebările rămân utilizabile, doar scena 3D nu este randată.

## Castel Quiz 3D v2 – animație cinematică

Motorul `js/site/castle-3d.js` a fost actualizat cu riguri 3D articulate și animații procedurale:

- personaj cu animații idle / mers / alergare;
- animații distincte pentru goblin, liliac, schelet, păianjen, cavaler, fantomă, golem, vrăjitor, demon și dragon;
- boss dragon cu aripi, coadă și maxilar animate;
- mișcări cinematice de cameră la întâlnirea cu monstrul, răspuns corect/greșit, trecerea în camera următoare, victorie și game over;
- torțe, particule de praf, ceață și coridor cu arcade pentru mai multă profunzime;
- fallback complet procedural: quiz-ul nu depinde de fișiere 3D externe pentru a funcționa.

### Asset-uri 3D opționale

Arhitectura poate fi extinsă ulterior cu modele `.glb`/`.gltf`. Pentru asset-uri externe se recomandă numai modele cu licență clară (de exemplu CC0). Pachetele Kenney Mini Dungeon și Animated Characters sunt CC0 și pot fi folosite ca punct de plecare.

## Etapa 3 – Castel 3D cu camere tematice

Motorul `js/site/castle-3d.js` a fost extins cu camere procedurale distincte pentru întâlnirile din quiz:

- Biblioteca blestemată – rafturi, cărți și masă;
- Temnița – lanțuri și gratii;
- Sala armelor – săbii și scut;
- Laboratorul vrăjitorului – recipiente luminoase și cazan;
- Cripta – sarcofage și decor funerar stilizat;
- Sala Dragonului – cameră specială pentru boss-ul final, cu podium, tron, coloane, braziere și iluminare proprie.

Camerele sunt selectate automat după numărul întrebării. Ultima întrebare folosește întotdeauna Sala Dragonului. Logica de quiz și editorul Admin rămân compatibile cu versiunea anterioară.

## Etapa 4 – animație cinematică extinsă
- efecte de particule pentru răspuns corect/greșit;
- inele magice și impulsuri de lumină;
- intrare specială pentru boss-ul Dragon;
- tranziții de cameră mai dramatice și efect de viteză între camere;
- efecte distincte pentru victorie și Game Over;
- respectă `prefers-reduced-motion`.


## Etapa 5 – quiz cinematic multi-mod

- Deplasarea prin castel este mai lungă și are mai multe cadre de cameră.
- `js/site/quiz-audio.js` generează procedural pași, uși, atmosferă, răspuns corect/greșit, boss, victorie și game over prin Web Audio API.
- Administratorul poate crea patru tipuri de quiz: `castle_choice`, `castle_true_false`, `castle_hangman`, `castle_ordering`.
- Spânzurătoarea pierde o viață la fiecare literă greșită; 0 vieți încheie jocul.
- Ordonarea folosește elemente selectabile prin tap/click și verifică ordinea exactă.
- Doar **Alege răspunsul** folosește harta 3D, eroul, monștrii și dragonul final, cu 3 vieți.
- **Pune în ordine** afișează cuvintele selectabile și zona pentru ordinea aleasă.
- **Adevărat / Fals** afișează afirmația și exact cele două răspunsuri.
- **Spânzurătoarea** afișează desenul, cuvântul ascuns și tastatura. Fiecare cuvânt nou începe cu 6 vieți; fiecare literă greșită adaugă o parte a omului.
- Cele trei moduri simple pornesc direct, inclusiv când motorul 3D nu este disponibil.

## Etapa 6 – personaje GLB + animații cinematice

Quiz-ul Castel folosește acum modele 3D locale `.glb` pentru erou și toate tipurile de monștri. Fișierele sunt în `assets/quiz3d/`, iar configurarea lor este în `js/site/castle-assets.js`.

Modele incluse: erou, goblin, liliac, schelet, păianjen, cavaler, fantomă, golem, vrăjitor, demon și dragon. Modelele sunt construite din piese separate, astfel încât motorul poate anima brațe, picioare, aripi, maxilar și alte componente.

`js/site/castle-3d.js` încarcă modelele prin GLTFLoader. Dacă un model nu se poate încărca, quiz-ul revine automat la modelul procedural, fără să blocheze întrebarea.

Au fost adăugate intrări cinematice diferite: fantoma apare de jos și se rotește, liliacul coboară în zbor, păianjenul coboară de sus, vrăjitorul apare printr-un efect de portal, iar dragonul are o secvență specială pentru boss.

Modelele din `assets/quiz3d/` au fost generate special pentru acest proiect și nu necesită descărcări externe de asset-uri 3D.

## Etapa 7 – AI pentru utilizatori autentificați și administrator

Versiunea include două integrări AI separate:

1. **Profesor AI pentru utilizatori autentificați**
   - butonul `🤖 Profesor AI` apare în meniul Cont numai după autentificare;
   - poate explica noțiuni de limba și literatura română și poate propune exerciții;
   - în quiz, după un răspuns greșit apare `💡 Explică-mi cu AI`;
   - utilizatorii obișnuiți au implicit maximum 30 de cereri AI/zi; administratorul 80/zi.

2. **Generator AI pentru administrator**
   - în Creatorul de quiz apare `✨ Generează cu AI`;
   - administratorul alege tipul quiz-ului, clasa, dificultatea, tema și numărul de provocări;
   - sunt suportate toate cele patru moduri: alegere multiplă, adevărat/fals, spânzurătoarea și ordonarea;
   - AI-ul completează editorul, dar NU salvează și NU publică automat. Administratorul verifică rezultatul și apasă manual Salvează.

### Configurare Supabase + OpenAI

1. Rulează `supabase/ai.sql` în **Supabase > SQL Editor**.
2. În **Supabase > Edge Functions > Secrets** adaugă:
   - `OPENAI_API_KEY` = cheia ta OpenAI;
   - opțional `OPENAI_MODEL` = modelul dorit. Dacă lipsește, funcțiile folosesc `gpt-5-mini`.
3. Publică cele două Edge Functions:
   - `supabase/functions/ai-assistant/index.ts`
   - `supabase/functions/ai-generate-quiz/index.ts`
4. Funcțiile validează explicit sesiunea Supabase în backend. Dacă folosești CLI și gateway-ul proiectului nu acceptă tokenul utilizatorului, le poți publica cu `--no-verify-jwt`; verificarea utilizatorului rămâne făcută în cod prin `admin.auth.getUser(token)`.
5. Nu introduce niciodată `OPENAI_API_KEY` în `index.html`, `admin.html`, `config.js` sau alte fișiere livrate browserului.

Exemplu CLI:

```bash
supabase functions deploy ai-assistant --no-verify-jwt
supabase functions deploy ai-generate-quiz --no-verify-jwt
supabase secrets set OPENAI_API_KEY=CHEIA_TA
```

### Fișiere AI adăugate

- `js/layout/ai-assistant.js` – interfața Profesorului AI;
- `js/site/ai-assistant.js` – logica browserului;
- `supabase/functions/_shared/ai-common.ts` – autentificare, limite și apel OpenAI;
- `supabase/functions/ai-assistant/index.ts` – profesorul AI;
- `supabase/functions/ai-generate-quiz/index.ts` – generatorul de quiz;
- `supabase/ai.sql` – tabel privat pentru limitarea utilizării.

Cheia OpenAI rămâne exclusiv în secretele Edge Functions. Tabelul `ai_usage` are RLS activ și nu are politici pentru browser; este accesat doar de backend cu service role.

## Panou administrator separat pe obiecte

Panoul de administrator este împărțit acum în secțiuni independente, accesibile din meniul intern:

- **Autori** – adăugare și administrare autori;
- **Opere** – adăugare și administrare opere și resurse asociate;
- **Limba română** – capitole și materiale;
- **PDF-uri** – fișierele PDF din storage;
- **Quiz-uri** – creatorul de quiz, generatorul AI și lista quiz-urilor existente.

Navigarea este gestionată de `js/admin/panel-navigation.js`. Ultima secțiune deschisă este păstrată pe durata sesiunii browserului.

## Profesor AI care citește PDF-uri (v9)

1. Rulează `supabase/pdf-ai.sql` în Supabase SQL Editor.
2. În Admin, deschide Opere sau Limba română și folosește butonul `🤖 Indexează PDF-urile pentru AI` pentru PDF-urile deja existente.
3. PDF-urile noi sunt citite automat la încărcare și textul este salvat în coloanele `continut_*` / `continut_ai`.
4. Înlocuiește funcția Supabase `ai-assistant` cu `supabase/functions/ai-assistant/index.ts` și apasă Deploy.
5. Păstrează secretul `GEMINI_API_KEY`. Funcția caută întâi în materialele site-ului și nu apelează Gemini dacă nu găsește nicio sursă relevantă.

Notă: extragerea folosește PDF.js și funcționează pentru PDF-uri cu text selectabil. PDF-urile scanate ca imagini necesită OCR și nu vor produce text prin această metodă.

# Manuale digitale

Secțiunea Elevi → Manuale digitale organizează manualele pe clase (IX–XII) și alfabetic după materie și titlu. Administrare: Resurse elevi → Manuale digitale. Rulează `supabase/manuale-digitale.sql` în SQL Editor; pașii sunt în [instrucțiunile de configurare](supabase/MANUALE_DIGITALE.md).

# Clasament separat pentru fiecare joc și Match-up turcoaz

Clasamentul se alege după jocul publicat, prin butonul „Clasament” din catalog sau selectorul de joc. La pornirea unui joc se selectează automat clasamentul său. Resetarea administratorului afectează doar jocul selectat. Match-up are un fundal în degrade albastru-petrol și turcoaz; etichetele mobile rămân colorate, iar indiciile au text alb pe fundal transparent.

**Activare în Supabase:** după `supabase/quiz-leaderboard.sql`, rulează `supabase/quiz-game-leaderboard.sql` în SQL Editor, apoi reîncarcă pagina. Fără această migrare, interfața afișează că separarea pe jocuri așteaptă activarea. Publicarea pe GitHub Pages nu execută migrările Supabase.

Totalurile istorice rămân în tabela veche. Nu pot fi împărțite retrospectiv, deoarece chitanțele vechi nu identifică jocul. După migrare, rezultatele noi se acumulează separat pe joc; chitanțele existente previn dublarea lor. Migrarea poate fi rulată din nou fără pierderea punctajelor.

Verificare: `node --test tests/quiz-game-leaderboard-db.test.cjs tests/quiz-leaderboard-db.test.cjs tests/quiz-leaderboard.test.cjs tests/match-up.test.cjs` (necesită jsdom și @electric-sql/pglite).

## Bolta cerească Match-up

Fundalul include 2535 de stele cu poziții și magnitudini din catalogul d3-celestial/Hipparcos, într-o proiecție stereografică în jurul polului ceresc nordic. Stelele se rotesc împreună, accelerat (o rotație în 180 de secunde), păstrând formele constelațiilor. Este o reprezentare a cerului boreal, nu o simulare a orizontului la locația și ora utilizatorului. Animația se oprește la `prefers-reduced-motion`. Sursa și licența sunt în `assets/match-up/STARS-LICENSE.txt`.
