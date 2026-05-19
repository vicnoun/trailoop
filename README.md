# TrailBE

Répertoire de traces GPX trail & gravel en Belgique. Multilingue FR / NL / EN.
Inspiré de [randopitons.re](https://randopitons.re/).

## Stack

- **Next.js 14** (App Router, TypeScript)
- **Supabase** (Postgres + Auth + Storage)
- **Tailwind CSS**
- **next-intl** (FR / NL / EN)
- **Leaflet** (carte OSM) + **Recharts** (profil altimétrique)

## Fonctionnalités

- Page d'accueil avec dernières traces approuvées, stats et accès par région
- Moteur de recherche avec filtres : type (trail/gravel/both), région, distance, D+, difficulté ≥ N, technicité ≥ N, beauté ≥ N
- Tri : récentes / distance / D+ / beauté
- Page trace : description, caractéristiques (distance, D+, D-, pente moy., difficulté, technicité, beauté, région, type), carte OSM, profil altimétrique, galerie photo, commentaires
- Téléchargement du fichier GPX original
- Comptes utilisateurs (signup email + mot de passe)
- Soumission de trace : upload GPX → analyse automatique (distance, D+, D-, pente, bbox, geojson, profil) → soumission pour validation admin
- Upload de photos jointes à la trace
- Section commentaires (utilisateurs connectés)
- **Modération admin** : page `/admin` réservée au rôle admin. Approuve / refuse les traces en attente. Seules les traces **approved** sont publiques.

## Démarrage local

```bash
npm install
cp .env.example .env.local
# remplir NEXT_PUBLIC_SUPABASE_URL / ANON_KEY / SERVICE_ROLE_KEY
npm run dev
```

Ouvrir <http://localhost:3000>. La redirection middleware envoie sur `/fr`.

## Configuration Supabase

1. Créer un projet sur <https://supabase.com>.
2. Dans **SQL Editor**, exécuter `supabase/migrations/0001_init.sql`.
3. Dans **Storage**, créer deux buckets **publics** : `gpx` et `photos`.
   ```sql
   insert into storage.buckets (id, name, public) values ('gpx','gpx',true) on conflict do nothing;
   insert into storage.buckets (id, name, public) values ('photos','photos',true) on conflict do nothing;
   ```
   Puis Storage → policies → "Allow authenticated uploads" pour chaque bucket :
   ```sql
   create policy "auth_upload_gpx" on storage.objects for insert
     to authenticated with check (bucket_id = 'gpx');
   create policy "auth_upload_photos" on storage.objects for insert
     to authenticated with check (bucket_id = 'photos');
   create policy "public_read_gpx" on storage.objects for select using (bucket_id = 'gpx');
   create policy "public_read_photos" on storage.objects for select using (bucket_id = 'photos');
   ```
4. Récupérer URL / anon key / service-role key dans Settings → API.
5. Promouvoir un user en admin :
   ```sql
   update public.profiles set role = 'admin' where id = 'YOUR_USER_UUID';
   ```

## Déploiement recommandé : Vercel

Coût zéro pour démarrer, intégration Next.js parfaite, déploiement Git.

1. Pousser le dépôt sur GitHub.
2. <https://vercel.com> → **New Project** → importer le repo.
3. Renseigner les variables d'environnement :
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
4. Deploy. Vercel construit + déploie. Branche `main` = production, PRs = preview.
5. Configurer le domaine perso (ex: `trailbe.be`) dans Vercel → Settings → Domains.

### Alternatives d'hébergement

| Option | Coût | Notes |
|---|---|---|
| **Vercel** | gratuit jusqu'à ~100 GB-h | recommandé |
| **Netlify** | gratuit similaire | OK, adapter le build |
| **Cloudflare Pages** | gratuit | adapter Next.js (edge) |
| **VPS (Hetzner, OVH)** | 4–5 €/mois | Docker + Caddy, plus de contrôle |

Supabase free tier : 500 MB DB, 1 GB storage, 50k MAU. Suffit pour démarrer.

## Structure

```
app/[locale]/
  page.tsx                — accueil
  search/page.tsx         — moteur de recherche + filtres
  traces/[id]/page.tsx    — détail trace
  login/, signup/         — auth
  submit/page.tsx         — proposer trace
  admin/page.tsx          — modération
components/               — UI (Navbar, TraceCard, TraceMap, ElevationProfile, FilterPanel, CommentSection, PhotoGallery, Rating)
lib/
  supabase-browser.ts     — client Supabase navigateur
  supabase-server.ts      — client Supabase serveur (SSR + service role)
  gpx.ts                  — parser GPX + calculs (distance, D+, D-, bbox, profil, geojson simplifié)
  format.ts               — helpers
messages/                 — fr.json / nl.json / en.json
supabase/migrations/      — SQL schema + RLS
i18n.ts, middleware.ts    — config next-intl
types/db.ts               — types TS
```

## Calculs GPX (`lib/gpx.ts`)

À la soumission, le GPX est parsé côté **client** (rapide, pas de charge serveur) :

- **Distance** : haversine entre points consécutifs (km).
- **D+ / D-** : moyenne mobile sur 5 points + seuil 1 m pour ignorer le bruit GPS.
- **Pente moyenne** : `D+ / distance` (m/km).
- **Bbox** : pour cadrer la carte.
- **GeoJSON simplifié** (Douglas-Peucker, tol ≈ 15 m) : ligne légère pour les cartes vignettes et la fiche.
- **Profil altimétrique** : ré-échantillonné à ~200 points pour Recharts.

Les valeurs sont stockées en base à l'insertion : pas de recalcul côté serveur, lecture rapide.

## RLS / sécurité

- Traces : `select` public uniquement pour `status = 'approved'`. Auteurs voient leurs traces en attente. Admins voient tout.
- Photos & commentaires : visibilité héritée de la trace.
- `insert` traces / commentaires : utilisateur connecté uniquement (`author_id = auth.uid()`).
- `update`/`delete` traces : auteur ou admin.
- Promotion admin manuelle via SQL (cf. plus haut).

## Idées d'extension

- Recherche full-text sur titre / description (`tsvector`).
- Carte d'ensemble multi-traces sur la page recherche.
- Notation utilisateur (vs notation auteur).
- Export GPX recoupé sur une zone.
- Type d'engin (vélo gravel, fatbike, etc.).
- Saisonnalité, exposition, type de revêtement.
- Newsletter / nouveauté par région.

## Licence

Code : MIT. Contenu utilisateur : CC-BY-SA recommandé.
