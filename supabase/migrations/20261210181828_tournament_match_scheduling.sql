-- Store real schedule metadata and bind fixtures to the tournament entries.
alter table public.tournament_entries
  add constraint tournament_entries_id_owner_tournament_key
  unique (id, owner_id, tournament_id);

alter table public.tournament_matches
  add column home_entry_id uuid,
  add column away_entry_id uuid,
  add column scheduled_at timestamptz,
  add column venue text,
  add constraint tournament_matches_venue_length
    check (venue is null or char_length(btrim(venue)) <= 100),
  add constraint tournament_matches_entry_pair
    check ((home_entry_id is null) = (away_entry_id is null)),
  add constraint tournament_matches_distinct_entries
    check (home_entry_id is null or home_entry_id <> away_entry_id),
  add constraint tournament_matches_home_entry_fkey
    foreign key (home_entry_id, owner_id, tournament_id)
    references public.tournament_entries (id, owner_id, tournament_id)
    on delete cascade,
  add constraint tournament_matches_away_entry_fkey
    foreign key (away_entry_id, owner_id, tournament_id)
    references public.tournament_entries (id, owner_id, tournament_id)
    on delete cascade;

create index tournament_matches_scheduled_idx
  on public.tournament_matches (tournament_id, scheduled_at)
  where scheduled_at is not null;
