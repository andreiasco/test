const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');
function fixture() {
    const dom = new JSDOM('<div id="stage"></div>', {runScripts:'outside-only'});
    const w = dom.window;
    w.shuffle = a => a;
    w.eval(fs.readFileSync(require('node:path').join(__dirname, '../js/layout/quiz-page.js'), 'utf8'));
    const scores = [];
    w.renderMatchUp(w.document.querySelector('#stage'), [0,1,2].map(i => ({text:'Indiciu '+i,target:'Etichetă '+i})), score => scores.push(score));
    const q = s => w.document.querySelector(s);
    const click = s => q(s).click();
    const place = (id, slot) => {click('[data-id="'+id+'"]');click('[data-slot="'+slot+'"]');};
    return {dom,w,q,click,place,scores};
}
test('selection can be cancelled by clicking again, Escape or the cancel button', () => {
    const f = fixture();
    try {
        f.click('[data-id="0"]'); f.click('[data-id="0"]');
        assert.equal(f.q('[aria-pressed=true]'), null);
        f.click('[data-slot="1"]');
        f.q('.match-corkboard').dispatchEvent(new f.w.KeyboardEvent('keydown', {key:'Escape',bubbles:true}));
        assert.equal(f.q('[aria-pressed=true]'), null);
        f.click('[data-id="1"]'); f.click('.match-cancel');
        assert.equal(f.q('[aria-pressed=true]'), null);
        f.place(0,0);
        assert.match(f.q('.match-progress').textContent, /1 din 3/);
    } finally {f.dom.window.close();}
});
test('undo restores the bank and both sides of a swap', () => {
    const f = fixture();
    try {
        f.place(0,0);f.place(1,1);f.place(0,1);
        assert.equal(f.q('[data-row="0"] [data-id]').dataset.id,'1');
        f.click('.match-undo');
        assert.equal(f.q('[data-row="0"] [data-id]').dataset.id,'0');
        assert.equal(f.q('[data-row="1"] [data-id]').dataset.id,'1');
        f.click('.match-undo');
        assert.ok(f.q('.match-bank [data-id="1"]'));
        assert.match(f.q('.match-progress').textContent, /1 din 3/);
    } finally {f.dom.window.close();}
});
test('corrections retain untouched feedback and preserve the score from the first check', () => {
    const f = fixture();
    try {
        f.place(0,0);f.place(2,1);f.place(1,2);f.click('.match-check');
        assert.equal(f.q('[data-slot="0"]').dataset.result,'correct');
        assert.equal(f.q('[data-slot="1"]').dataset.result,'wrong');
        f.place(1,1);
        assert.equal(f.q('[data-slot="0"]').dataset.result,'correct');
        assert.equal(f.q('[data-slot="1"]').dataset.result,undefined);
        f.click('.match-check');
        assert.equal(f.q('.match-undo').disabled,true);
        assert.ok([...f.w.document.querySelectorAll('.match-tile')].every(b => b.disabled));
        f.click('.match-check'); f.click('.match-check');
        assert.deepEqual(f.scores,[1]);
    } finally {f.dom.window.close();}
});
test('cancelled drags clear selection and successful drops associate a pair', () => {
    const f = fixture();
    try {
        const board = f.q('.match-corkboard');
        let tile = f.q('[data-id="0"]');
        tile.setPointerCapture = () => {};
        board.onpointerdown({target:tile,button:0,pointerId:1,clientX:0,clientY:0});
        f.w.document.elementFromPoint = () => null;
        board.onpointermove({pointerId:1,clientX:20,clientY:20});
        assert.ok(f.q('.match-drag-copy'));
        board.onpointercancel({pointerId:1,type:'pointercancel'});
        assert.equal(f.q('.match-drag-copy'),null);
        assert.equal(f.q('[aria-pressed=true]'),null);
        assert.ok([...f.w.document.querySelectorAll('.match-tile')].every(b => !b.disabled));
        tile = f.q('[data-id="0"]');
        board.onpointerdown({target:tile,button:0,pointerId:2,clientX:0,clientY:0});
        f.w.document.elementFromPoint = () => f.q('[data-row="0"] .match-empty');
        board.onpointermove({pointerId:2,clientX:20,clientY:20});
        board.onpointerup({pointerId:2,type:'pointerup',clientX:20,clientY:20});
        assert.ok(f.q('[data-row="0"] [data-id="0"]'));
        assert.equal(f.q('.match-drag-copy'),null);
    } finally {f.dom.window.close();}
});
test('checking answers permanently disables undo while still allowing corrections', () => {
    const f=fixture();
    try {
        f.place(0,0);f.place(2,1);f.place(1,2);
        assert.equal(f.q('.match-undo').disabled,false);
        f.click('.match-check');
        assert.equal(f.q('.match-undo').disabled,true);
        // A direct handler call must also be rejected after grading.
        f.q('.match-undo').onclick();
        assert.equal(f.q('[data-row="1"] [data-id]').dataset.id,'2');
        f.place(1,1);
        assert.equal(f.q('.match-undo').disabled,true);
        f.q('.match-undo').onclick();
        assert.equal(f.q('[data-row="1"] [data-id]').dataset.id,'1');
        f.click('.match-check');f.click('.match-check');
        assert.deepEqual(f.scores,[1]);
    } finally {f.dom.window.close();}
});
