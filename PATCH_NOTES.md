# ExitExaminer — Patched build (Dec 2026)

## What was fixed

### Domain / multi-tenant routing
- Root domain `ethioexitexamprep.xyz` (and `www`) now correctly shows the **marketing landing page**, not login with a fake “ethioexitexamprep” tenant.
- Backend middleware supports production subdomains: `college.ethioexitexamprep.xyz`.
- Frontend root detection, Login branding, post-login redirects, and API base URL are aligned for localhost, EC2, and production.

### Student analytics (clear metrics)
- Average score, velocity/trend (improving · declining · stable), plain-language readiness label, mastery ratio, per-subject Ready / Needs work / Critical.
- Analytics UI surfaces these without architecture changes.

### Student Dashboard — Exam Readiness Checklist (new)
- Actionable checklist driven by existing `/dashboard/` data: question coverage, topic average, full-mock readiness, weak subjects.
- Each incomplete item has a one-click next action (practice / mock / analytics).
- Shown only to students (not admins).

### Bugfix
- Removed stray `5173` token that broke Dashboard.tsx parsing after the loading state.

## Deploy steps

1. **Backend**
   ```bash
   cd backend
   # update .env: SECRET_KEY, DATABASE_URL, BASE_URL_DOMAIN, CHAPA keys
   pip install -r requirements.txt
   python manage.py migrate
   python manage.py collectstatic --noinput
   # restart gunicorn / systemd service
   ```

2. **Frontend**
   ```bash
   cd frontend
   pnpm install   # or npm install
   pnpm build     # or npm run build
   # copy dist/ to nginx web root (or your static host)
   ```

3. **Nginx (typical)**
   - Apex + www serve SPA (`try_files $uri /index.html`)
   - `/api/` proxy_pass to Django/gunicorn
   - Optional: wildcard `*.ethioexitexamprep.xyz` same SPA + API

4. Hard-refresh the browser after deploy (old JS bundles cache aggressively).

## Files changed in this patch
- `backend/config/middleware.py`
- `backend/exams/views.py` (StudentAnalyticsView)
- `frontend/src/app/App.tsx`
- `frontend/src/app/pages/Login.tsx`
- `frontend/src/app/api/client.tsx`
- `frontend/src/app/components/Analytics.tsx`
- `frontend/src/app/components/Dashboard.tsx`

## Update — Competency dropdown empty + focus practice API (Dec 18)

### Bug: Target Competency Area dropdown empty on React admin
**Cause:** `CompetencyAreaViewSet` required `user.department` and filtered by department category. University ADMIN accounts usually have no personal department, so the API returned `[]`. Django admin was unaffected (no such filter).

**Fix:**
- University ADMIN / TEACHER see all competency areas from books subscribed to their university.
- Students still filtered by department category when set.
- Platform owner on root uses `/owner/master-competencies/`.
- Upload page shows a clear empty-state message when books/subscriptions are missing.
- Dropdown shows book title + question count.
- `QuestionViewSet` no longer blanks out for admins without a department.

### Enhancement: Focus weak areas API
- `GET /api/exams/questions/focus-weak/?limit=25`
- Returns practice questions from competency areas where the student averages &lt; 60%.
- If no history yet, returns a mixed practice set.
- Ready for ExamList / ExamSession to consume (wire when you want a “Drill weak areas” button).

### Setup reminder for colleges
1. Owner creates Exam Book + Competency Areas (master library).
2. Owner (or system) creates **University Book Subscription** for that college.
3. College admin opens Content Factory → Target Competency Area dropdown should list modules.

## Owner UI — Competency Areas + Book Subscriptions (React)

### `/owner/library` (MasterLibrary)
- **Manage Content** on each Exam Book opens a panel to list / add / delete **Competency Areas**.
- Create module: name + duration (minutes); API `POST /api/owner/master-competencies/` with `{ name, book, duration_minutes }`.
- Filter list: `GET /api/owner/master-competencies/?book=<id>`.

### `/owner/universities` (OwnerTenantManager)
- **Unlock books** per institution.
- Lists all master books; Unlock / Revoke via:
  - `GET  /api/owner/institutions/<id>/subscriptions/`
  - `POST /api/owner/institutions/<id>/subscribe/`   body `{ book_id }`
  - `POST /api/owner/institutions/<id>/unsubscribe/` body `{ book_id }`

### Recommended owner workflow
1. Library → New Publication (Exam Book + category)
2. Library → Manage Content → add Competency Areas
3. Tenants → Unlock books for the college
4. College admin Content Factory → Target Competency Area dropdown fills

## UI / brand system + Chapa payment hardening

### Brand / UX
- Tenant `primary_color` drives soft page canvas (`--app-canvas`), glows, and nav active state.
- `theme.css` defaults favor lower-contrast surfaces for long study sessions.
- `.app-canvas` utility: gentle brand-tinted radial washes instead of flat harsh greens.
- Login redesigned for light canvas + primary CTA (readable, calmer).
- MobileLayout sidebar uses brand primary; active nav uses translucent white + brand glow (works for any college color).
- Owner detection includes production apex hosts, not only localhost.

### Chapa fixes
- `return_url` no longer hard-coded only to `*.localhost:5173` — uses FRONTEND_BASE_DOMAIN / production subdomain pattern.
- `BASE_URL_DOMAIN` cleaned if env has duplicated prefix.
- Initialize validates credits range and requires tenant.
- Webhook: only credits on success; marks FAILED on failure; verifies with Chapa API when status missing; idempotent (no double credit).
- `verify_chapa_payment()` helper for server-side confirmation.

## Cleanup + mobile nav + full mock timer + auto-subscribe (2026-12-19)

### Removed
- for_random_backup.tsx, DashboardLayout.tsx, AdminDashboard.tsx (unrouted)
- middlewareOld.py
- Large commented blocks in ExamSession
- AdminDashboard import from App.tsx

### Mobile bottom nav
- Outer shell no longer uses overflow-hidden (fixed nav was clipped on mobile)
- Bottom nav: fixed, z-100, white bar + primary active state, safe-area padding
- pb-24 content padding; 100dvh height

### Full exit mock duration
- GET /api/exams/questions/full-mock/ returns questions + duration_minutes
- duration_minutes = SUM of competency_area.duration_minutes in unlocked scope
- ExamSession uses that sum for the timer; attempt created with competency_area=null
- submit_exam overtime check uses the same sum for full mocks

### Payment
- Chapa webhook SUCCESS auto-creates UniversityBookSubscription for all ExamBooks
