-- La base de SCULT (Postgres : Neon en ligne, Postgres embarqué en local).
-- Ce fichier se rejoue sans risque : tout y est « if not exists ».
--   npm run db:migrate            applique le schéma
--   npm run db:migrate -- --reset efface tout puis l'applique (jamais en production)
--
-- Conventions : montants en centimes d'euro, TTC (la boutique vend TTC) ;
-- dates en timestamptz ; les jours se comptent à l'heure de Paris.

-- — Comptes de l'admin —
create table if not exists admin_users (
  id            uuid primary key default gen_random_uuid(),
  email         text not null unique,
  name          text not null,
  password_hash text not null,
  is_active     boolean not null default true,
  last_login_at timestamptz,
  created_at    timestamptz not null default now()
);

-- Tentatives de connexion : sert à bloquer après trop d'échecs (partagé entre les instances, contrairement à une mémoire locale).
create table if not exists login_attempts (
  id         bigserial primary key,
  key        text not null,
  ok         boolean not null,
  created_at timestamptz not null default now()
);
create index if not exists login_attempts_key_idx on login_attempts (key, created_at desc);

-- — Catalogue —
create table if not exists products (
  id              uuid primary key default gen_random_uuid(),
  slug            text not null unique,
  name            text not null,
  description     text not null default '',
  category_slug   text,
  category_name   text,
  seo_title       text,
  seo_description text,
  images          jsonb not null default '[]'::jsonb,   -- [{ url, alt, width, height }]
  position        integer not null default 0,
  is_active       boolean not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- Une variante = un article vendu, reconnu à son SKU.
-- `stock_variant_id` : un pack n'a pas de stock à lui, il puise dans celui d'une autre
-- variante (`unit_count` pots par pack vendu). Son `stock` reste alors à 0 et ne sert pas.
-- `cost_cents` : prix de revient d'une unité vendue (un pack : laisser vide, il se déduit du pot).
create table if not exists variants (
  id               uuid primary key default gen_random_uuid(),
  product_id       uuid not null references products(id) on delete cascade,
  sku              text not null unique,
  name             text not null,
  price_cents      integer not null check (price_cents >= 0),
  compare_at_cents integer check (compare_at_cents is null or compare_at_cents >= 0),
  cost_cents       integer check (cost_cents is null or cost_cents >= 0),
  stock            integer not null default 0,           -- peut passer sous zéro : une commande payée n'est jamais refusée
  low_stock_at     integer not null default 20 check (low_stock_at >= 0),
  stock_variant_id uuid references variants(id) on delete set null,
  unit_count       integer not null default 1 check (unit_count > 0),
  weight_grams     integer,
  preorder_allowed boolean not null default false,
  preorder_eta     text,
  position         integer not null default 0,
  is_active        boolean not null default true,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists variants_product_idx on variants (product_id, position);

-- — Clients : une ligne par adresse e-mail, créée à la première commande —
create table if not exists customers (
  id             uuid primary key default gen_random_uuid(),
  email          text not null unique,                  -- en minuscules
  name           text not null default '',
  note           text,
  first_order_at timestamptz,
  created_at     timestamptz not null default now()
);

-- — Commandes : elles naissent payées (Stripe confirme, puis la commande est écrite) —
create table if not exists orders (
  id               uuid primary key default gen_random_uuid(),
  reference        text not null unique,                -- SCT-XXXXXX
  status           text not null default 'paid'
                   check (status in ('paid', 'preparing', 'shipped', 'delivered', 'cancelled', 'refunded')),
  customer_id      uuid references customers(id) on delete set null,
  email            text not null,
  name             text not null default '',
  address_line1    text not null default '',
  address_line2    text,
  postal_code      text not null default '',
  city             text not null default '',
  country_code     text not null default '',
  subtotal_cents   integer not null check (subtotal_cents >= 0),
  discount_cents   integer not null default 0 check (discount_cents >= 0),
  shipping_cents   integer not null default 0 check (shipping_cents >= 0),
  vat_cents        integer not null default 0 check (vat_cents >= 0),
  total_cents      integer not null check (total_cents >= 0),
  cost_cents       integer,                             -- prix de revient des articles, figé à la commande ; null si un coût manquait
  refund_cents     integer not null default 0 check (refund_cents >= 0),
  promo_code       text,
  payment_method   text not null default 'stripe',
  external_ref     text unique,                         -- identifiant de la session Stripe : une session = une commande
  tracking_carrier text,
  tracking_number  text,
  admin_note       text,
  stock_returned   boolean not null default false,      -- le stock de cette commande a été remis en rayon
  created_at       timestamptz not null default now(),
  paid_at          timestamptz not null default now(),
  prepared_at      timestamptz,
  shipped_at       timestamptz,
  delivered_at     timestamptz,
  cancelled_at     timestamptz,
  refunded_at      timestamptz,
  updated_at       timestamptz not null default now()
);
create index if not exists orders_paid_at_idx on orders (paid_at desc);
create index if not exists orders_status_idx on orders (status, paid_at desc);
create index if not exists orders_customer_idx on orders (customer_id, paid_at desc);

create table if not exists order_lines (
  id               uuid primary key default gen_random_uuid(),
  order_id         uuid not null references orders(id) on delete cascade,
  variant_id       uuid references variants(id) on delete set null,
  sku              text not null,
  name             text not null,
  unit_price_cents integer not null check (unit_price_cents >= 0),
  unit_cost_cents  integer,
  quantity         integer not null check (quantity > 0),
  units            integer not null check (units > 0),   -- pots réellement sortis : quantité × pots par article
  line_cents       integer not null check (line_cents >= 0)
);
create index if not exists order_lines_order_idx on order_lines (order_id);
create index if not exists order_lines_sku_idx on order_lines (sku);

-- Le fil d'une commande : payée, préparée, expédiée, note, remboursement… et qui l'a fait.
create table if not exists order_events (
  id         bigserial primary key,
  order_id   uuid not null references orders(id) on delete cascade,
  type       text not null,
  detail     text,
  actor      text,
  created_at timestamptz not null default now()
);
create index if not exists order_events_order_idx on order_events (order_id, created_at);

-- Chaque entrée ou sortie de stock. Le compteur `variants.stock` et ce journal bougent dans la même transaction.
create table if not exists stock_movements (
  id          bigserial primary key,
  variant_id  uuid not null references variants(id) on delete cascade,
  order_id    uuid references orders(id) on delete set null,
  delta       integer not null,
  stock_after integer not null,
  reason      text not null check (reason in ('order', 'return', 'restock', 'adjust', 'seed')),
  note        text,
  actor       text,
  created_at  timestamptz not null default now()
);
create index if not exists stock_movements_variant_idx on stock_movements (variant_id, created_at desc);
create index if not exists stock_movements_order_idx on stock_movements (order_id);

-- — Codes promo —
create table if not exists promo_codes (
  id                 uuid primary key default gen_random_uuid(),
  code               text not null unique,              -- en majuscules
  label              text,
  discount_type      text not null default 'percent' check (discount_type in ('percent', 'fixed', 'free_pot')),  -- free_pot : un pot offert pour un pot acheté (ticket à gratter)
  discount_value     integer not null check (discount_value > 0),   -- pourcentage, ou centimes
  min_subtotal_cents integer not null default 0 check (min_subtotal_cents >= 0),
  max_uses           integer check (max_uses is null or max_uses > 0),
  uses_count         integer not null default 0 check (uses_count >= 0),
  starts_at          timestamptz,
  ends_at            timestamptz,
  is_active          boolean not null default true,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

-- — Audience : ce que font les visiteurs, pour le taux de conversion —
-- Aucune donnée personnelle : pas d'adresse IP, pas de compte ; `session_id` est un identifiant
-- tiré au hasard dans l'onglet du visiteur, oublié à sa fermeture.
create table if not exists events (
  id         bigserial primary key,
  type       text not null check (type in ('visit', 'product_view', 'add_to_cart', 'checkout_start')),
  session_id text not null,
  path       text,
  sku        text,
  source     text,                                      -- d'où vient la visite : « direct », un site, ou utm_source
  device     text check (device is null or device in ('mobile', 'desktop')),
  created_at timestamptz not null default now()
);
create index if not exists events_created_idx on events (created_at);
create index if not exists events_type_idx on events (type, created_at);

-- — Réglages de la boutique (clé → valeur) —
create table if not exists settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);

-- — Sendcloud : l'étiquette d'une commande (ajouté le 2026-11-26) —
alter table orders add column if not exists sendcloud_parcel_id bigint;
alter table orders add column if not exists sendcloud_status text;        -- le dernier état donné par le transporteur, en clair
alter table orders add column if not exists tracking_url text;            -- le lien de suivi donné par Sendcloud
alter table orders add column if not exists label_created_at timestamptz;
create unique index if not exists orders_sendcloud_parcel_idx on orders (sendcloud_parcel_id) where sendcloud_parcel_id is not null;

-- — Liste d'attente : les adresses à prévenir à la sortie (ajouté le 2026-11-27) —
-- Tant que la boutique n'est pas ouverte (réglage `shopOpen`), le site ne vend pas : il inscrit.
create table if not exists waitlist (
  id          bigserial primary key,
  email       text not null unique,                    -- en minuscules
  source      text,                                    -- d'où venait la visite : « direct », un site, ou utm_source (tiktok…)
  device      text check (device is null or device in ('mobile', 'desktop')),
  created_at  timestamptz not null default now(),
  notified_at timestamptz                              -- le jour où l'e-mail de sortie est parti
);
create index if not exists waitlist_created_idx on waitlist (created_at desc);

-- — Campagnes d'e-mails (ajouté le 2026-11-28) —
-- Une campagne : un e-mail écrit dans l'admin, envoyé à une audience figée au moment du lancement.
create table if not exists campaigns (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,                           -- nom interne, jamais envoyé
  ref         text not null unique,                    -- « mail-lancement » : la provenance (utm_source) des liens de l'e-mail
  subject     text not null default '',
  preheader   text not null default '',                -- la ligne d'aperçu, après l'objet
  title       text not null default '',
  body        text not null default '',                -- paragraphes séparés par une ligne vide ; **gras**
  cta_label   text not null default '',
  cta_url     text not null default '',
  audience    text not null default 'waitlist' check (audience in ('waitlist', 'customers', 'all', 'tickets')),
  status      text not null default 'draft' check (status in ('draft', 'sending', 'sent', 'cancelled')),
  total       integer not null default 0,              -- destinataires, figés au lancement
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  started_at  timestamptz,
  finished_at timestamptz
);
-- L'image au-dessus du titre (2026-12-25, à la place du bouffon) : une clé de CAMPAIGN_VISUALS (lib/notify/templates.ts),
-- vérifiée par le site ; inconnue, c'est le pot.
alter table campaigns add column if not exists visual text not null default 'pot';

-- Un destinataire d'une campagne. `sending` : pris par un envoi en cours (évite d'écrire deux fois à la même adresse).
create table if not exists campaign_recipients (
  id          bigserial primary key,
  campaign_id uuid not null references campaigns(id) on delete cascade,
  email       text not null,
  status      text not null default 'queued' check (status in ('queued', 'sending', 'sent', 'failed')),
  error       text,
  claimed_at  timestamptz,
  sent_at     timestamptz,
  unique (campaign_id, email)
);
create index if not exists campaign_recipients_status_idx on campaign_recipients (campaign_id, status);

-- Les adresses qui ne veulent plus rien recevoir : aucune campagne ne leur écrit.
create table if not exists email_optouts (
  email       text primary key,                        -- en minuscules
  campaign_id uuid references campaigns(id) on delete set null,   -- l'e-mail d'où la personne s'est désinscrite
  created_at  timestamptz not null default now()
);

-- — Ticket à gratter (ajouté le 2026-12-04) —
-- Un tirage par visiteur, fait par le serveur ; le gain est remis contre une adresse e-mail (un ticket par adresse),
-- sous la forme d'un code promo à usage unique (`promo_codes`, nom interne « Ticket à gratter »).
-- `visitor_hash` : une empreinte de l'adresse IP (hachée avec un secret, jamais l'adresse elle-même), pour qu'on ne
-- puisse pas regratter à l'infini depuis la même connexion. Lots et probabilités : src/lib/content/ticket.ts.
alter table promo_codes drop constraint if exists promo_codes_discount_type_check;
alter table promo_codes add constraint promo_codes_discount_type_check check (discount_type in ('percent', 'fixed', 'free_pot'));
create table if not exists scratch_tickets (
  id           uuid primary key default gen_random_uuid(),
  token        text not null unique,                    -- porté par un cookie du visiteur
  visitor_hash text not null,
  prize        text not null check (prize in ('p5', 'p20', 'pot')),
  email        text unique,                             -- en minuscules ; nul tant que le gain n'est pas réclamé
  promo_code   text,
  source       text,
  device       text check (device is null or device in ('mobile', 'desktop')),
  created_at   timestamptz not null default now(),
  claimed_at   timestamptz
);
create index if not exists scratch_tickets_visitor_idx on scratch_tickets (visitor_hash, created_at desc);
-- `email_key` (ajouté le 2026-12-08) : l'adresse ramenée à sa forme de base (sans « +truc » ; sans points pour Gmail),
-- pour qu'une même boîte ne réclame pas plusieurs tickets sous des variantes. L'unicité est vérifiée par le code
-- (src/lib/store/tickets.ts), pas par un index unique : des lignes d'avant pourraient déjà se recouper.
alter table scratch_tickets add column if not exists email_key text;
update scratch_tickets set email_key = case
    when split_part(email, '@', 2) in ('gmail.com', 'googlemail.com') then replace(split_part(split_part(email, '@', 1), '+', 1), '.', '') || '@gmail.com'
    else split_part(split_part(email, '@', 1), '+', 1) || '@' || split_part(email, '@', 2) end
  where email is not null and email_key is null;
create index if not exists scratch_tickets_email_key_idx on scratch_tickets (email_key);

-- — Campagnes : filtres d'audience et gagnants du ticket à gratter (ajouté le 2026-12-04) —
-- `filters` : les critères choisis dans l'admin (nombre de commandes, dernière commande, pays, montant, lot du
-- ticket…), appliqués au moment où les destinataires sont figés. `tickets` : ceux qui ont réclamé un gain.
alter table campaigns drop constraint if exists campaigns_audience_check;
alter table campaigns add constraint campaigns_audience_check check (audience in ('waitlist', 'customers', 'all', 'tickets'));
alter table campaigns add column if not exists filters jsonb not null default '{}'::jsonb;

-- — Traçabilité et audience (ajouté le 2026-12-16 : « dans le dashboard admin tout doit être traçable ») —
-- Trois choses : d'où vient chaque commande (plateforme, campagne, influenceur, appareil, moyen de paiement) ;
-- les partenaires (influenceurs) et leurs codes ; une ligne par visite, pour les visites par jour, les pays et
-- les visiteurs en ligne.

-- Les partenaires : influenceurs, salles, médias. `slug` est ce qu'on met dans leur lien (`?ref=slug`).
create table if not exists partners (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  slug       text not null unique,                      -- minuscules, chiffres, tirets
  platform   text not null default 'autre',             -- tiktok, instagram, youtube, snapchat, salle, autre
  handle     text,                                      -- son compte ou son lien
  note       text,
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- Un code promo peut appartenir à un partenaire : une commande passée avec ce code lui est attribuée.
alter table promo_codes add column if not exists partner_id uuid references partners(id) on delete set null;

-- Une ligne par visite (un onglet ouvert sur le site). Toujours sans donnée personnelle : pas d'adresse IP (le pays
-- en est déduit à l'arrivée, l'adresse n'est pas gardée), pas de compte, pas de cookie ; `session_id` est
-- l'identifiant tiré au hasard dans l'onglet, celui de la table `events`.
create table if not exists visits (
  session_id   text primary key,
  started_at   timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),      -- avancé toutes les 30 s tant que l'onglet est à l'écran
  source       text not null default 'direct',          -- la plateforme : utm_source, sinon le site d'où on arrive
  medium       text,                                    -- utm_medium
  campaign     text,                                    -- utm_campaign
  ref          text,                                    -- le lien d'un partenaire (?ref=…)
  landing      text,                                    -- la première page vue
  path         text,                                    -- la dernière page vue
  device       text check (device is null or device in ('mobile', 'desktop')),
  country      text,                                    -- code à deux lettres, ou nul si inconnu
  pages        integer not null default 1
);
create index if not exists visits_started_idx on visits (started_at);
create index if not exists visits_seen_idx on visits (last_seen_at);
-- Les visites d'avant cette table, reprises de `events` (sans pays ni campagne : on ne les mesurait pas).
insert into visits (session_id, started_at, last_seen_at, source, landing, path, device, pages)
  select session_id, min(created_at), max(created_at), coalesce((array_agg(source order by created_at) filter (where source is not null))[1], 'direct'),
         (array_agg(path order by created_at) filter (where path is not null))[1], (array_agg(path order by created_at desc) filter (where path is not null))[1],
         (array_agg(device order by created_at) filter (where device is not null))[1], greatest(1, count(*) filter (where type in ('visit', 'product_view'))::int)
    from events where type in ('visit', 'product_view', 'add_to_cart') group by session_id
  on conflict (session_id) do nothing;

-- La provenance d'une commande, figée au paiement : la visite qui l'a passée (plateforme, campagne, lien de
-- partenaire, appareil, pays, page d'arrivée), le partenaire à qui elle revient (son code promo, sinon son lien),
-- et le moyen de paiement lu chez Stripe (card, apple_pay, google_pay, paypal, link…) avec la marque de la carte.
-- Nul pour les commandes d'avant, et pour un visiteur dont le navigateur refuse le suivi.
alter table orders add column if not exists session_id text;
alter table orders add column if not exists source text;
alter table orders add column if not exists medium text;
alter table orders add column if not exists campaign text;
alter table orders add column if not exists ref text;
alter table orders add column if not exists device text;
alter table orders add column if not exists landing text;
alter table orders add column if not exists visit_country text;
alter table orders add column if not exists partner_id uuid references partners(id) on delete set null;
alter table orders add column if not exists payment_type text;
alter table orders add column if not exists card_brand text;
create index if not exists orders_partner_idx on orders (partner_id, paid_at desc);

-- — Demandes des professionnels et des affiliés (ajouté le 2026-12-16 : pages /b2b et /affiliation) —
-- Ce que quelqu'un envoie par le formulaire d'une de ces deux pages, pour qu'on lui réponde : rien n'est automatique.
-- `company` : la société ou la salle (B2B) ; `platform` et `handle` : le réseau et le compte (affiliation).
create table if not exists partner_requests (
  id         uuid primary key default gen_random_uuid(),
  kind       text not null check (kind in ('b2b', 'affiliation')),
  name       text not null,
  email      text not null,                              -- en minuscules
  company    text,
  platform   text,
  handle     text,
  country    text,
  message    text,
  source     text,                                       -- d'où venait la visite
  status     text not null default 'new' check (status in ('new', 'done')),
  created_at timestamptz not null default now()
);
create index if not exists partner_requests_status_idx on partner_requests (status, created_at desc);
