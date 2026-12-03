-- Ενοικιάσεις αυτοκινήτων: βάση δεδομένων και αρχεία στο Supabase
-- Κάθε χρήστης βλέπει και αλλάζει ΜΟΝΟ τα δικά του στοιχεία και αρχεία.

create table if not exists public.items (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('cars','rentals','customers','logs','settings')),
  data jsonb not null,
  updated_at timestamptz not null default now()
);
create index if not exists items_user_kind on public.items(user_id, kind);

alter table public.items enable row level security;

drop policy if exists "own items select" on public.items;
drop policy if exists "own items insert" on public.items;
drop policy if exists "own items update" on public.items;
drop policy if exists "own items delete" on public.items;
create policy "own items select" on public.items for select to authenticated using (user_id = auth.uid());
create policy "own items insert" on public.items for insert to authenticated with check (user_id = auth.uid());
create policy "own items update" on public.items for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own items delete" on public.items for delete to authenticated using (user_id = auth.uid());

-- Ιδιωτικός χώρος αρχείων (ταυτότητες, άδειες, τιμολόγια, φωτογραφίες), έως 20 MB ανά αρχείο
insert into storage.buckets (id, name, public, file_size_limit)
values ('files', 'files', false, 20971520)
on conflict (id) do update set public = false, file_size_limit = 20971520;

drop policy if exists "own files select" on storage.objects;
drop policy if exists "own files insert" on storage.objects;
drop policy if exists "own files update" on storage.objects;
drop policy if exists "own files delete" on storage.objects;
create policy "own files select" on storage.objects for select to authenticated using (bucket_id = 'files' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own files insert" on storage.objects for insert to authenticated with check (bucket_id = 'files' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own files update" on storage.objects for update to authenticated using (bucket_id = 'files' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own files delete" on storage.objects for delete to authenticated using (bucket_id = 'files' and (storage.foldername(name))[1] = auth.uid()::text);
