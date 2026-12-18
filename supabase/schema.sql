-- StudyTime : base de données.
-- À coller en entier dans Supabase > SQL Editor, puis « Run ». Peut être relancé sans risque.

-- ─── Classes ─────────────────────────────────────────────────────────────
create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  code text not null unique,
  created_by uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.class_members (
  class_id uuid not null references public.classes (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  display_name text not null default '',
  joined_at timestamptz not null default now(),
  primary key (class_id, user_id)
);

-- ─── Données (fiches, cours, emploi du temps, devoirs…) ──────────────────
create table if not exists public.items (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  collection text not null,
  data jsonb not null default '{}'::jsonb,
  -- Rempli = partagé avec cette classe. Vide = privé.
  class_id uuid references public.classes (id) on delete set null,
  updated_at timestamptz not null default now()
);
alter table public.items add column if not exists class_id uuid references public.classes (id) on delete set null;

create index if not exists items_user_idx on public.items (user_id, collection);
create index if not exists items_class_idx on public.items (class_id) where class_id is not null;

-- ─── Fonctions utilitaires ───────────────────────────────────────────────
-- « security definer » : lit class_members sans repasser par ses propres règles (évite une boucle).
create or replace function public.is_member(cid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from class_members where class_id = cid and user_id = auth.uid())
$$;

-- Créer une classe : génère un code de 6 caractères et inscrit le créateur.
create or replace function public.create_class(class_name text, my_name text default '')
returns public.classes language plpgsql security definer set search_path = public as $$
declare
  c classes;
  new_code text;
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; -- sans 0/O, 1/I/L pour éviter les confusions
begin
  if auth.uid() is null then raise exception 'Connexion requise'; end if;
  loop
    select string_agg(substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1), '')
      into new_code from generate_series(1, 6);
    exit when not exists (select 1 from classes where code = new_code);
  end loop;
  insert into classes (name, code, created_by) values (trim(class_name), new_code, auth.uid()) returning * into c;
  insert into class_members (class_id, user_id, display_name) values (c.id, auth.uid(), trim(my_name));
  return c;
end $$;

-- Rejoindre une classe avec son code.
create or replace function public.join_class(class_code text, my_name text default '')
returns public.classes language plpgsql security definer set search_path = public as $$
declare
  c classes;
begin
  if auth.uid() is null then raise exception 'Connexion requise'; end if;
  select * into c from classes where code = upper(trim(class_code));
  if c.id is null then raise exception 'Code de classe inconnu'; end if;
  insert into class_members (class_id, user_id, display_name)
    values (c.id, auth.uid(), trim(my_name))
    on conflict (class_id, user_id) do update set display_name = excluded.display_name;
  return c;
end $$;

-- ─── Sécurité (Row Level Security) ───────────────────────────────────────
alter table public.classes enable row level security;
alter table public.class_members enable row level security;
alter table public.items enable row level security;

drop policy if exists "classes: membres" on public.classes;
create policy "classes: membres" on public.classes
  for select using (public.is_member(id));
drop policy if exists "classes: renommer (créateur)" on public.classes;
create policy "classes: renommer (créateur)" on public.classes
  for update using (created_by = auth.uid()) with check (created_by = auth.uid());

drop policy if exists "membres: voir ma classe" on public.class_members;
create policy "membres: voir ma classe" on public.class_members
  for select using (public.is_member(class_id));
drop policy if exists "membres: quitter" on public.class_members;
create policy "membres: quitter" on public.class_members
  for delete using (user_id = auth.uid());
drop policy if exists "membres: changer mon nom" on public.class_members;
create policy "membres: changer mon nom" on public.class_members
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Anciennes règles de la v0.1 (remplacées ci-dessous).
drop policy if exists "items: lire les miens" on public.items;
drop policy if exists "items: créer les miens" on public.items;
drop policy if exists "items: modifier les miens" on public.items;
drop policy if exists "items: supprimer les miens" on public.items;

-- Je vois mes données + celles partagées avec une classe dont je suis membre.
drop policy if exists "items: lire" on public.items;
create policy "items: lire" on public.items
  for select using (user_id = auth.uid() or (class_id is not null and public.is_member(class_id)));
-- Je ne crée, modifie et supprime que les miennes, et je ne partage qu'avec mes classes.
drop policy if exists "items: créer" on public.items;
create policy "items: créer" on public.items
  for insert with check (user_id = auth.uid() and (class_id is null or public.is_member(class_id)));
drop policy if exists "items: modifier" on public.items;
create policy "items: modifier" on public.items
  for update using (user_id = auth.uid())
  with check (user_id = auth.uid() and (class_id is null or public.is_member(class_id)));
drop policy if exists "items: supprimer" on public.items;
create policy "items: supprimer" on public.items
  for delete using (user_id = auth.uid());

grant execute on function public.create_class(text, text) to authenticated;
grant execute on function public.join_class(text, text) to authenticated;
revoke execute on function public.create_class(text, text) from public, anon;
revoke execute on function public.join_class(text, text) from public, anon;
revoke execute on function public.is_member(uuid) from public, anon;
grant execute on function public.is_member(uuid) to authenticated;

-- ─── Droits d'accès pour les utilisateurs connectés ──────────────────────
-- (Les nouveaux projets Supabase ne les donnent plus automatiquement.)
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.items to authenticated;
grant select, update on public.classes to authenticated;
grant select, update, delete on public.class_members to authenticated;
