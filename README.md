# Skilled Up Institute — website + admin CMS

A redesigned version of skilledup.edu.au with a built-in admin panel, so staff can update courses and content without a developer.

**Stack:** Node.js (18+) · Express · EJS templates · JSON-file storage (`data/db.json`) · no database server needed.

## Run it

```bash
npm install
npm start          # http://localhost:3000   admin: http://localhost:3000/admin
```

On first start the app creates `data/db.json` with starter content and writes the initial admin login to `data/initial-admin.txt`. You must change that password on first sign-in; delete the file afterwards.

To set the first admin password yourself, start with `ADMIN_PASSWORD=... npm start` on a fresh install.
`npm run reset-data` wipes all content back to the starter data. **This deletes your edits.**

## What the admin can manage

| Section | What it controls |
|---|---|
| **Applications** | Online applications from `/apply`. Filter by status (New → In review → Awaiting documents → Offer sent → Accepted → Enrolled, or Not proceeding / Withdrawn), search, assign to a staff member, add internal notes, open uploaded documents, email the applicant from templates, print or save as PDF, export to CSV, delete. Every status change is logged with who and when. |
| **Courses** | Add, edit, duplicate, reorder, publish or unpublish courses. Fields include code, CRICOS, duration, fees, locations, study options/pricing, outcomes, careers, entry requirements, units of competency and a cover image. |
| **Course areas** | The industry categories used on the homepage, in filters and in the footer. |
| **Pages** | Rich-text pages (About, CEO message, fees, international info and so on). Choose whether each appears in the About or Student Info menu. |
| **Documents & links** | Handbooks, policies, forms and fee schedules shown on `/student-info`. You can upload a file or link to one. |
| **Testimonials** | Student reviews for the homepage. The section stays hidden until at least one is published. |
| **Enquiries** | Submissions from the contact form and course enquiry forms. You can mark them read, delete them or export them to CSV. |
| **Media library** | Upload images and PDFs and copy their URLs into pages. |
| **Site settings** | Homepage hero text and image, announcement bar, logo, phone/email/address, campuses, department contacts, RTO/CRICOS numbers, portal links, social links and the footer acknowledgement. |
| **Account & users** | Change your password and add or remove admin users. |

## Content notes

- Course facts (codes, CRICOS codes, durations, fees, locations, unit lists) were carried over from the current site. All descriptive copy is newly written. **Please have staff check every course** before going live.
- Pages that had no content to carry over (CEO message, Studying with SKUP, Audit Report, agents) are saved as **drafts** with placeholder text. Fill them in and publish them from **Pages**.
- Student handbook, policy and form links currently point to the existing pages on skilledup.edu.au. Upload the actual PDFs in **Documents & links** to replace them.
- No student reviews were copied. Add them in **Testimonials**, but only ones you have permission to use.
- The official Skilled Up logo is built in (`public/img/`). Uploading a logo in **Site settings** replaces it.

## Online applications

Applicants choose a course at `/apply` (or click **Apply now** on any course page) and complete a step-by-step form based on Skilled Up's Student Application Form and enrolment information capture form:

- Course and start date, then personal details, contact and address, citizenship and background, education/USI/employment, the pre-enrolment review, and documents and declaration.
- International courses add passport, OSHC, English test and agent questions. Building & Construction courses add the Skills First declaration.
- Documents (PDF, JPG, PNG or HEIC, up to 10 MB each) upload **directly to private storage** with one-time signed URLs, so they never pass through the web server. Staff open them through links that expire after 5 minutes.
- Answers are saved as a draft on the applicant's device until they submit. ID numbers, signatures and files are never stored in the draft.
- On submit, the applicant gets a reference number (`SU-YYYY-XXXXXX`) and a "what happens next" page. The application appears in **Admin → Applications** with a badge on the sidebar.

**Supabase setup:** run sections 4 and 5 of [`supabase/setup.sql`](supabase/setup.sql). They create the `applications` table (RLS on, no public access) and the private `application-files` bucket. `/healthz` shows `"applications":"ready"` once this is done.

## Forgot the admin password?

`ADMIN_PASSWORD` is used **only once**, to create the first admin account. After the first sign-in you choose a new password, and the old one stops working. To reset:

1. In Vercel, go to **Settings → Environment Variables** and add `ADMIN_RESET_PASSWORD` with a temporary password (at least 8 characters). Then **Redeploy**.
2. Sign in as `admin` with that temporary password. You'll be asked to choose a new one.
3. The reset works **once per value**. You can delete the variable afterwards. To reset again later, set a different value.

Too many wrong attempts lock sign-in for 15 minutes from that connection.

## Deploying

### Vercel + Supabase (free tiers — `vercel.json` included)

Vercel's filesystem is read-only, so content is stored in Supabase: a database row for the site content and a Storage bucket for uploads. The app switches to Supabase automatically when `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are set.

1. **Supabase:** create a project, open **SQL Editor → New query**, paste [`supabase/setup.sql`](supabase/setup.sql) and click **Run**.
2. **Supabase keys:** in **Project Settings → API**, copy the **Project URL** and the **service_role** secret key. Never put the service_role key in front-end code or share it.
3. **Vercel:** in the project, go to **Settings → Environment Variables** and add:
   - `SUPABASE_URL`: the Project URL
   - `SUPABASE_SERVICE_ROLE_KEY`: the service_role key
   - `ADMIN_PASSWORD`: the first admin password. It's used only on the very first start; you'll be asked to change it at first sign-in.
4. **Redeploy** from the Vercel **Deployments** tab. Then open `/admin` and sign in as `admin`.

Limits on Vercel: each upload can be at most 4 MB, and public pages may take up to about 10 seconds to show admin edits. Supabase free projects pause after a week with no activity. Normal site traffic keeps the project active; if it does pause, restore it from the Supabase dashboard.

### Render (`render.yaml` included)

1. In the Render dashboard choose **New → Blueprint** and connect this GitHub repository.
2. Render reads `render.yaml` and creates a **Starter** web service in Singapore with a 1 GB persistent disk mounted at `/var/data`. Persistent disks require a paid instance.
3. When asked, enter an `ADMIN_PASSWORD`. It is used only on the first start, while the disk is empty. You'll be asked to change it at first sign-in.
4. Once the deploy finishes, open `https://<your-service>.onrender.com/admin` and sign in as `admin`.
5. Optional: add `skilledup.edu.au` under **Settings → Custom Domains** and update DNS as Render instructs.

Every push to `main` redeploys automatically. Your content stays on the disk.

### Any other Node host

Run `npm ci && npm start` with these environment variables:

- `DATA_DIR=/path/on/persistent/disk` holds the database, session secret and uploads
- `NODE_ENV=production` enables secure cookies, so serve the site over HTTPS
- `SESSION_SECRET=<long random string>`
- `ADMIN_PASSWORD=<first admin password>`
- `PORT` if your host requires it

Back up the `DATA_DIR` folder regularly. It holds all of the site's content. On Render, disk snapshots are taken daily.
