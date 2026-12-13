# Using the local portfolio studio

Open **Studio lokal** in the footer or append `admin/` to the site’s base path. Anyone can open this browser-local demo. All changes, including publishing, affect only the current browser profile, origin and site path. The studio has no sign-in or connection to a shared database.

## Work and organizations

Use **Experience → Add entry** for employment, internships and teaching roles. Enter a title, organization, period and summary. Use **Timeline start (YYYY-MM)** for the chronological position. The latest role sits at the right. Add one responsibility per line under **Details**.

Use **Organizations & service** for association roles, committee work and volunteering. Enter the full role under **Title** and a shorter version under **Card title** when useful. The card displays the role, organization and period. Clicking it reveals the full title, description, duties, tags and any supporting media.

Keep **Published** unchecked to save a draft. Select **Save changes**, then publish the row to preview it in another tab. An entry about a draft manuscript can be publicly visible. Its **Activity status** describes the work itself.

## Edit, unpublish and delete

Use the pencil to edit, the eye to change visibility and the trash control to delete. Deletion requires confirmation. Draft rows stay in the studio. Unpublishing the final visible entry hides the corresponding section. If another tab has changed a row you are editing, reopen it to see the new version before saving.

In **Section order**, lower numbers appear earlier. Each collection also has its own display order. **Contact** always occupies the footer. Its visibility setting controls the footer group and its menu link. The profile in **About** supplies the homepage name and introduction.

For projects or research, select **Featured** to place a record first in Selected work. Use **Card title** to abbreviate a long title. Use **Resource URL** and **Resource link text** for references, and the repository and demo URL fields for projects. **Type / Jenis** controls the category beside a certification or achievement. Dates are in the expanded view.

## Homepage previews

In **Section order**, edit **Selected work** or **Achievements** and set **Items shown on homepage** to a positive whole number. Both default to three. The visitor can use **Show all** to expand the current list or filter, and **Show less** to collapse it. Separate pages always show the full selection. **Certifications** has its own visibility control and shows all published entries.

The homepage combines projects and publications. Featured entries come first, followed by other entries, each group in display order. The starting order is survival analysis, FINDES and cardiovascular risk. Change **Featured** and **Display order** in Projects or Publications to adjust the preview. For Achievements, change **Display order** alone.

## Images and documents

- Use **Featured photos** for the formal portrait and activity photos shown on the homepage. The first published image appears initially. Use the dots below it to switch images. Enter a descriptive title for accessibility.
- Use **Gallery images** in experiences, organizations, projects, publications, certifications or achievements to add one or more JPEG, PNG or WebP files. Each image may be up to 5 MB. Add a short descriptive caption to each image. Remove individual items with the trash control beside the caption and save.
- Where available, the primary image also appears in the viewer. A separate **Supporting document** field accepts one PDF up to 5 MB.
- Images and files are committed with the record when saved. Uploading a file does not change the JSON or the files shipped in the site. Keep private identifiers out of all media intended for publication.

## Numbers and footer icons

Use **Homepage numbers** to add a value, label and display order. Values can include a decimal, percent sign or trailing plus sign.

In **Contact links**, edit the existing **LinkedIn**, **GitHub** or **WhatsApp** entry to change its destination. Publish a contact titled **Email** with a public `mailto:` link or **ORCID** with a profile URL to activate its icon. Only add approved public destinations. The email and ORCID icons are inactive until configured.

## Lasting changes

Changes in this demo can be lost if browser storage is cleared. Maintain shared source records in `public/content/records.json` and translations in `public/content/id.json`. Place reviewed images under `public/media/` and reference the files by their site-relative paths. Rebuild to share those changes. The future Supabase phase will introduce authenticated, shared publishing.
