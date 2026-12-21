-- Run after quiz-leaderboard.sql. Preserves legacy totals and score receipts.
-- Historical totals cannot be split by quiz: old receipts do not store quiz_id.
begin;
create table if not exists public.quiz_game_leaderboard_entries (
    quiz_id uuid not null references public.quizzes(id) on delete cascade,
    user_id uuid not null references auth.users(id) on delete cascade,
    points bigint not null default 0 check (points >= 0),
    games bigint not null default 0 check (games >= 0),
    primary key (quiz_id, user_id)
);
alter table public.quiz_game_leaderboard_entries enable row level security;
revoke all on public.quiz_game_leaderboard_entries from public, anon, authenticated;

create or replace function public.submit_quiz_score(
    p_attempt_id uuid, p_quiz_id uuid, p_correct integer, p_total integer
)
returns void language plpgsql security definer set search_path = '' as $$
declare
    player_id uuid := auth.uid();
    question_count integer;
    inserted integer;
begin
    if player_id is null or not exists (
        select 1 from public.profiles where id = player_id and role = 'elev'
    ) then
        raise exception 'Doar elevii autentificați pot înregistra puncte.' using errcode = '42501';
    end if;

    if p_attempt_id is null or p_quiz_id is null or p_correct is null or p_total is null
       or p_total < 1 or p_correct < 0 or p_correct > p_total then
        raise exception 'Rezultat invalid.' using errcode = '22023';
    end if;

    select jsonb_array_length(q.questions::jsonb) into question_count
    from public.quizzes q
    where q.id = p_quiz_id and q.published and jsonb_typeof(q.questions::jsonb) = 'array';

    if question_count is null or question_count <> p_total then
        raise exception 'Quiz-ul nu este disponibil sau numărul de întrebări nu corespunde.' using errcode = '22023';
    end if;

    -- Aceeași ordine pentru salvare și resetare, fără rezultate parțiale.
    perform pg_catalog.pg_advisory_xact_lock(748162901);
    insert into public.quiz_score_receipts(attempt_id, user_id)
    values (p_attempt_id, player_id) on conflict (attempt_id) do nothing;
    get diagnostics inserted = row_count;
    if inserted = 0 then return; end if;

    insert into public.quiz_game_leaderboard_entries(quiz_id, user_id, points, games)
    values (p_quiz_id, player_id, p_correct, 1)
    on conflict (quiz_id, user_id) do update
    set points = public.quiz_game_leaderboard_entries.points + excluded.points,
        games = public.quiz_game_leaderboard_entries.games + 1;

    insert into public.quiz_leaderboard_entries(user_id, points, games)
    values (player_id, p_correct, 1)
    on conflict (user_id) do update
    set points = public.quiz_leaderboard_entries.points + excluded.points,
        games = public.quiz_leaderboard_entries.games + 1;
end;
$$;


create or replace function public.get_quiz_game_leaderboard(p_quiz_id uuid)
returns table(user_id uuid, display_name text, points bigint, games bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
    if auth.uid() is null then
        raise exception 'Autentifică-te pentru a vedea clasamentul.' using errcode = '42501';
    end if;
    if p_quiz_id is null or not exists (
        select 1 from public.quizzes q where q.id = p_quiz_id and q.published
    ) then
        raise exception 'Jocul nu este disponibil.' using errcode = '22023';
    end if;
    return query
    select entry.user_id, 'Elev ' || left(entry.user_id::text, 8), entry.points, entry.games
    from public.quiz_game_leaderboard_entries entry
    join public.profiles profile on profile.id = entry.user_id and profile.role = 'elev'
    where entry.quiz_id = p_quiz_id
    order by entry.points desc, entry.user_id;
end;
$$;
create or replace function public.reset_quiz_game_leaderboard(p_quiz_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
    if auth.uid() is null or not exists (
        select 1 from public.profiles where id = auth.uid() and role = 'admin'
    ) then
        raise exception 'Doar administratorul poate goli clasamentul.' using errcode = '42501';
    end if;
    if p_quiz_id is null then
        raise exception 'Selectează un joc.' using errcode = '22023';
    end if;
    perform pg_catalog.pg_advisory_xact_lock(748162901);
    delete from public.quiz_game_leaderboard_entries where quiz_id = p_quiz_id;
end;
$$;
revoke all on function public.get_quiz_game_leaderboard(uuid) from public, anon;
revoke all on function public.reset_quiz_game_leaderboard(uuid) from public, anon;
grant execute on function public.get_quiz_game_leaderboard(uuid) to authenticated;
grant execute on function public.reset_quiz_game_leaderboard(uuid) to authenticated;
notify pgrst, 'reload schema';
commit;
