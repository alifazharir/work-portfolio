# Data contract and planned database

## Frontend data model

The shared content files contain 47 records and eight section definitions. The contact collection includes LinkedIn, GitHub and WhatsApp. Stable UUIDs identify records. Section keys identify fixed presentation components. A row’s period and status describe the activity. The published flag controls portfolio visibility independently.

| Table or collection | Public section | Content |
| --- | --- | --- |
| profile | about | Single display name, introduction, biography and interests. Also supplies the hero and site name. |
| metrics | about | Quantitative facts with a label and display value. |
| photos | about | Ordered homepage images with accessible titles. |
| education | about | Degree, university, period, location and GPA. |
| experiences | experience | Employment and teaching roles, dates and responsibilities. |
| projects | work | Applied projects with optional repository and demo links. |
| publications | work | Published work and manuscripts with status, methods, summaries and optional resource links. |
| certifications | recognition | Professional exams and training, displayed in full. Internship certificates belong to their respective experience galleries. |
| achievements | achievements | Awards, conference presentations and competitions. |
| activities | activities | Organizational positions, service and committees. |
| skills | skills | Named competency groups and their items. |
| social_links | contact | Footer icons for approved HTTPS links or a public mailto address. |
| sections | — | Section heading, key, publication state and display order. |

Records share `id`, `section_key`, `title`, `short_title`, `subtitle`, `category`, `period`, `location`, `status`, `summary`, `details[]`, `tags[]`, `highlight`, `link_url`, `repo_url`, `demo_url`, `artwork`, `image_path`, `file_path`, `featured`, `published`, `sort_order` and `updated_at`. The editor exposes the fields used by each presentation. Text dates preserve the precision provided by the CV. The updated timestamp identifies a content revision.

For metrics, `auto_projects` counts published projects, excluding drafts and publications. The stored `highlight` remains available for manual mode.

Homepage numbers store their labels in `title` and numeric display values in `highlight`. Education uses `highlight_label` for the grade scale. Work roles sort by `start_month` (YYYY-MM). Work roles and organizations can supply `institution_logo` as a filename in `public/icons/`. Optional `link_label` overrides the default reference text. The work grid places featured entries first. The portfolio omits sections without visible records. Contacts remain in the footer.

Projects, publications, experiences, activities, certifications and achievements may include an ordered `gallery` of objects shaped like `{"path":"media/presenter.jpg","caption":"Sertifikat pemakalah MSSS 2026","caption_en":"MSSS 2026 presenter certificate"}`. Shared media paths resolve relative to the configured site base. Browser-local images use generated file keys in IndexedDB. The viewer shows an optional primary image before the gallery. The gallery and captions can be edited independently of the primary image and PDF.

The supported illustration codes are `grid`, `finance`, `forecast`, `survival`, `spatial`, `pension`, `pulse`, `efficiency`, `regression` and `gdp`. Fixed interface labels and translated skill icon names use `public/content/id.json`.

## Bilingual records

- Each record and section stores primary content directly in its original fields. The Indonesian view renders this content verbatim, including English names or titles. Optional `en` fields supply English text for the same record. An empty object means both views use the same text.
- `en` may override only the text keys in `src/data/localization.mjs`. Lists such as `tags` and `details` keep the same number and order of lines, retaining the original where no translation is provided. IDs, links, dates used for sorting, numbers, media paths and publishing controls are shared.
- Each gallery item stores `caption` and an optional `caption_en`. Missing translations fall back to the primary caption. Legacy local records without `en` recover the primary text of unchanged fields from the bundled record, keeping local edits.
- For a future database adapter, store an optional JSONB object of English fields per record and section plus a nullable English caption on media. Validate translation keys and array lengths before publishing. No migration is required for the local editor.

## Service contract

Components import `portfolio` from `src/data/service.js`. The active adapter is browser-local.

| Method | Result and behavior |
| --- | --- |
| snapshot() | Published sections and ordered records, including a collection discriminator. |
| list(kind, {page, size}) | An editor page with rows and total count, including drafts. |
| save(kind, previous, values, files) | Insert when previous is null, otherwise update the matching revision. Accept optional image, gallery and PDF attachments. |
| remove(kind, row) | Delete one record after checking its revision. |
| setPublished(kind, row, bool) | Set record or section visibility after checking its revision. |
| publicImage(path) | Resolve a recognized bundled image relative to the configured base URL. Return an empty string for browser file keys. |
| asset(path) | Return a browser-local Blob for rendering or download. |
| subscribe(callback) | Subscribe to changes and return an unsubscribe function. |

The local adapter commits records and attachments together in one IndexedDB transaction. It keeps overrides and deletion markers separate from the seed. A fresh browser receives the seed. Same-origin tabs use change notifications to refresh public content. Concurrent saves compare the revision the editor originally opened.

## Candidate Supabase schema

The proposal predates the expanded frontend. Before applying any migration, reconcile the new achievements section key, the optional positive integer `home_limit` on work and achievements, the metrics and photos collections, timeline dates, labels, logos and artwork options. Plan an ordered gallery table with parent references, captions and storage keys. Child media should follow the parent record and section visibility. Migrate uploaded files separately from browser-local references. No SQL has been applied.

The future SQL in `database/proposed/001_portfolio.sql` describes the collection tables and section foreign keys, a single-profile constraint, ordering indexes, revision timestamps, an invoker-rights public feed and a published snapshot function. It also proposes an administrator membership table referencing `auth.users`, row policies, and a private attachment bucket. The file sits outside the build, deployment and migration-discovery paths.

## Integration sequence after frontend review

1. Create a Supabase project, select its region and configure the allowed site and redirect URLs for the deployed portfolio.
2. Review the candidate SQL and the project's exposed schemas and existing policies. In a dedicated integration environment, promote the reviewed SQL into a real migration and apply it with the project's migration tooling. Import the two JSON files using their stable IDs. Insert section definitions before content rows.
3. Create the owner's account in **Authentication → Users** and record the account UUID. A trusted database administrator grants membership in `portfolio_private.administrators(user_id)`. Keep membership writes outside the browser API. Disable public signup for the owner-managed site.
4. Implement the Supabase adapter behind the service contract. Add the session and authorization gate at the studio entry. The adapter will use the project URL and publishable key. Server-side maintenance credentials belong in a trusted environment.
5. Implement private object uploads, authorized reads and cleanup after failed or abandoned writes. Check publication state and section visibility on each public read. Plan upload recovery separately from database mutations.
6. Test anonymous reads, ordinary authenticated users and authorized administrators against the integrated backend. Test draft visibility, unpublishing, cross-user access, concurrent edits, file visibility, password recovery and session expiry.
7. Configure the adapter's public build variables in GitHub Actions and deploy the reviewed frontend. Public reads should then use the runtime snapshot and a short refresh interval or change subscription. A content edit should require only a database update.

Supabase documents table row policies and storage object policies separately. [Database row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security) · [Storage access control](https://supabase.com/docs/guides/storage/security/access-control)
