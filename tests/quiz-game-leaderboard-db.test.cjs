const test=require('node:test');const assert=require('node:assert/strict');
const fs=require('fs');const path=require('path');const {PGlite}=require('@electric-sql/pglite');
const sql=file=>fs.readFileSync(path.join(__dirname,'../supabase',file),'utf8');
test('per-game totals, scoped reset, legacy preservation and receipt idempotence',async()=>{
const db=new PGlite();
const student='11111111-1111-4111-8111-111111111111',admin='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const a='cccccccc-cccc-4ccc-8ccc-cccccccccccc',b='dddddddd-dddd-4ddd-8ddd-dddddddddddd';
try {
await db.exec(`create role anon;create role authenticated;create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
grant usage on schema auth to anon,authenticated;grant execute on function auth.uid() to anon,authenticated;
create table public.profiles(id uuid primary key,role text);
create table public.quizzes(id uuid primary key,questions jsonb,published boolean);
insert into auth.users values('${student}'),('${admin}');
insert into public.profiles values('${student}','elev'),('${admin}','admin');
insert into public.quizzes values('${a}','[{},{}]',true),('${b}','[{},{}]',true);`);
await db.exec(sql('quiz-leaderboard.sql'));
const login=async(id,role='authenticated')=>{await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);await db.exec('set role '+role)};
const submit=(n,quiz,points)=>db.query('select public.submit_quiz_score($1,$2,$3,2)',[`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`,quiz,points]);
const board=async quiz=>(await db.query('select * from public.get_quiz_game_leaderboard($1)',[quiz])).rows;
await login(student);await submit(1,a,2);
await db.exec('reset role');await db.exec(sql('quiz-game-leaderboard.sql'));await db.exec(sql('quiz-game-leaderboard.sql'));
await login(student);assert.equal((await board(a)).length,0);
await submit(2,a,1);await submit(3,b,2);await submit(3,b,2);
assert.equal(Number((await board(a))[0].points),1);assert.equal(Number((await board(b))[0].points),2);
assert.equal(Number((await db.query('select * from public.get_quiz_leaderboard()')).rows[0].points),5);
await assert.rejects(()=>db.query('select * from public.quiz_game_leaderboard_entries'),e=>e.code==='42501');
await assert.rejects(()=>db.query('select public.reset_quiz_game_leaderboard($1)',[a]),e=>e.code==='42501');
await login(student,'anon');await assert.rejects(()=>board(a),e=>e.code==='42501');
await login(admin);await db.query('select public.reset_quiz_game_leaderboard($1)',[a]);
assert.equal((await board(a)).length,0);assert.equal(Number((await board(b))[0].points),2);
await login(student);await submit(2,a,1);assert.equal((await board(a)).length,0);
await submit(4,a,2);assert.equal(Number((await board(a))[0].points),2);
}finally{await db.close()}
});
