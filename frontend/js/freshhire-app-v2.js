/* ============================================================
   FreshHire — Main Application Logic
   API Base: same origin
   ============================================================ */

const API = '/api';

async function demoFetch(endpoint, options = {}) {
  const path = new URL(endpoint, 'https://freshhire.invalid').pathname.replace(/^\/api(?=\/|$)/, '') || '/';
  const method = (options.method || 'GET').toUpperCase();
  const payload = options.body ? JSON.parse(options.body) : {};
  const response = (body, status = 200) => ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  });
  const newId = prefix => `${prefix}-${window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;
  const publicUser = account => ({
    id: account.id,
    name: account.name,
    email: account.email,
    phone: account.phone || '',
    qualification: account.qualification || '',
    city: account.city || '',
  });
  const getAccounts = () => JSON.parse(localStorage.getItem('freshhire_demo_accounts') || '[]');
  const getApplications = () => JSON.parse(localStorage.getItem('freshhire_demo_applications') || '[]');

  if (method === 'GET' && path === '/jobs') {
    return response({ jobs: window.FRESHHIRE_DEMO_JOBS });
  }

  if (method === 'GET' && path.startsWith('/jobs/')) {
    const jobId = decodeURIComponent(path.slice('/jobs/'.length));
    const job = window.FRESHHIRE_DEMO_JOBS.find(item => item.id === jobId);
    return job ? response({ job }) : response({ error: 'Job not found' }, 404);
  }

  if (method === 'POST' && path === '/auth/login') {
    const email = String(payload.email || '').trim().toLowerCase();
    const accounts = [...window.FRESHHIRE_DEMO_ACCOUNTS, ...getAccounts()];
    const account = accounts.find(item =>
      item.email.toLowerCase() === email && item.password === payload.password
    );
    if (!account) return response({ error: 'Invalid email or password' }, 401);
    return response({ user: publicUser(account), token: newId('demo-session') });
  }

  if (method === 'POST' && path === '/auth/register') {
    const email = String(payload.email || '').trim().toLowerCase();
    const accounts = getAccounts();
    if (!payload.name || !email || !payload.password) {
      return response({ error: 'Name, email, and password are required' }, 400);
    }
    const demoEmails = window.FRESHHIRE_DEMO_ACCOUNTS.map(item => item.email);
    if (demoEmails.includes(email) || accounts.some(item => item.email.toLowerCase() === email)) {
      return response({ error: 'An account with this email already exists' }, 409);
    }
    const account = {
      id: newId('demo-user'),
      name: String(payload.name).trim(),
      email,
      password: payload.password,
      phone: payload.phone || '',
      qualification: payload.qualification || '',
      city: payload.city || '',
    };
    accounts.push(account);
    localStorage.setItem('freshhire_demo_accounts', JSON.stringify(accounts));
    return response({ user: publicUser(account), token: newId('demo-session') });
  }

  if (method === 'POST' && path === '/auth/logout') {
    return response({ message: 'Signed out' });
  }

  if (method === 'GET' && path === '/applications') {
    if (!state.user) return response({ error: 'Please sign in to view applications' }, 401);
    const applications = getApplications().filter(item => item.user_id === state.user.id);
    return response({ applications });
  }

  if (method === 'POST' && path === '/applications/apply') {
    if (!state.user) return response({ error: 'Please sign in to apply' }, 401);
    const job = window.FRESHHIRE_DEMO_JOBS.find(item => item.id === payload.jobId);
    if (!job) return response({ error: 'Job not found' }, 404);
    const applications = getApplications();
    if (applications.some(item => item.user_id === state.user.id && item.job_id === job.id)) {
      return response({ error: 'You have already applied for this job' }, 409);
    }
    const application = {
      id: newId('demo-application'),
      user_id: state.user.id,
      job_id: job.id,
      job_title: job.title,
      company: job.company,
      location: job.location,
      cgpa: payload.cgpa || null,
      other_qualifications: payload.otherQualifications || null,
      resume_filename: payload.resumeFilename || null,
      applied_date: new Date().toISOString(),
      status: 'pending',
    };
    applications.push(application);
    localStorage.setItem('freshhire_demo_applications', JSON.stringify(applications));
    return response({ application });
  }

  return response({ error: 'Demo API route not found' }, 404);
}

/* ─── State ─────────────────────────────────────────────── */
let state = {
  user: null,
  token: null,
  jobs: [],
  applications: [],
  currentJob: null,
  pendingApplication: null,
  appFilter: 'all',
  searchTimer: null,
  categoryFilter: '',
};

/* ─── Init ───────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  restoreSession();
  loadFeaturedJobs();
  scrollNavbarEffect();
});

/* ─── Session ────────────────────────────────────────────── */
function restoreSession() {
  const saved = localStorage.getItem('freshhire_session');
  if (saved) {
    try {
      const { user, token } = JSON.parse(saved);
      state.user = user;
      state.token = token;
      updateNavUI();
    } catch { localStorage.removeItem('freshhire_session'); }
  }
}

function saveSession() {
  localStorage.setItem('freshhire_session', JSON.stringify({ user: state.user, token: state.token }));
}

/* ─── Nav & Page Routing ─────────────────────────────────── */
function showPage(name) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const target = document.getElementById('page-' + name);
  if (target) { target.classList.add('active'); window.scrollTo({ top: 0, behavior: 'smooth' }); }

  // Update nav active states
  document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
  const activeNav = document.getElementById('nav-' + (name === 'home' ? 'home' : name === 'jobs' ? 'jobs' : name === 'applications' ? 'apps' : name === 'profile' ? 'profile' : null));
  if (activeNav) activeNav.classList.add('active');

  // Trigger page-specific loads
  if (name === 'jobs') loadJobs();
  if (name === 'applications') loadApplications();
  if (name === 'profile') loadProfile();
}

function requireAuth(callback) {
  if (state.user) { callback(); }
  else { showToast('Please sign in to continue', 'info'); showPage('login'); }
}

function updateNavUI() {
  const loggedIn = !!state.user;
  document.getElementById('btn-login').style.display    = loggedIn ? 'none' : '';
  document.getElementById('btn-register').style.display = loggedIn ? 'none' : '';
  document.getElementById('btn-logout').style.display   = loggedIn ? '' : 'none';

  const nameEl = document.getElementById('nav-user-name');
  if (loggedIn) {
    nameEl.style.display = '';
    nameEl.textContent = '👋 ' + state.user.name.split(' ')[0];
  } else {
    nameEl.style.display = 'none';
  }
}

function scrollNavbarEffect() {
  window.addEventListener('scroll', () => {
    document.getElementById('navbar').classList.toggle('scrolled', window.scrollY > 20);
  });
}

/* ─── Auth: Login ────────────────────────────────────────── */
async function handleLogin(e) {
  e.preventDefault();
  const email    = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  const btn      = document.getElementById('login-btn');

  btn.disabled = true;
  btn.innerHTML = '<div class="spinner" style="width:18px;height:18px;border-width:2px;"></div> Signing in...';

  try {
    const res = await demoFetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();

    if (!res.ok) throw new Error(data.error || data.message || 'Login failed');

    state.user  = data.user;
    state.token = data.token;
    saveSession();
    updateNavUI();
    showToast(`Welcome back, ${data.user.name.split(' ')[0]}! 🎉`, 'success');
    continuePendingApplication();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = 'Sign In';
  }
}

/* ─── Auth: Register ─────────────────────────────────────── */
async function handleRegister(e) {
  e.preventDefault();
  const name          = document.getElementById('reg-name').value.trim();
  const email         = document.getElementById('reg-email').value.trim();
  const phone         = document.getElementById('reg-phone').value.trim();
  const qualification = document.getElementById('reg-qualification').value.trim();
  const city          = document.getElementById('reg-city').value.trim();
  const password      = document.getElementById('reg-password').value;
  const confirm       = document.getElementById('reg-confirm').value;
  const btn           = document.getElementById('register-btn');

  if (password !== confirm) { showToast('Passwords do not match', 'error'); return; }

  btn.disabled = true;
  btn.innerHTML = '<div class="spinner" style="width:18px;height:18px;border-width:2px;"></div> Creating account...';

  try {
    const res = await demoFetch(`${API}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password, phone, qualification, city })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || data.message || 'Registration failed');

    state.user  = data.user;
    state.token = data.token;
    saveSession();
    updateNavUI();
    showToast(`Welcome to FreshHire, ${name.split(' ')[0]}! 🚀`, 'success');
    document.getElementById('register-form').reset();
    continuePendingApplication();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = 'Create My Account';
  }
}

/* ─── Auth: Logout ───────────────────────────────────────── */
async function logout() {
  try {
    if (state.token) {
      await demoFetch(`${API}/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${state.token}` }
      });
    }
  } catch { /* silent */ }
  state.user  = null;
  state.token = null;
  localStorage.removeItem('freshhire_session');
  updateNavUI();
  showToast('You have been signed out.', 'info');
  showPage('home');
}

/* ─── Jobs: Load Featured (Home) ─────────────────────────── */
async function loadFeaturedJobs() {
  const el = document.getElementById('featured-jobs');
  try {
    const res  = await demoFetch(`${API}/jobs`);
    const jobs = await res.json();
    state.jobs = Array.isArray(jobs) ? jobs : jobs.jobs || [];
    const featured = state.jobs.slice(0, 6);

    if (!featured.length) {
      el.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><div class="empty-icon">🔍</div><div class="empty-title">No jobs found</div><p class="empty-desc">Check back soon — new listings are added daily!</p></div>`;
      return;
    }
    el.innerHTML = featured.map(job => renderJobCard(job)).join('');
  } catch {
    el.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><div class="empty-icon">⚡</div><div class="empty-title">Couldn't load jobs</div><p class="empty-desc">Make sure the backend server is running on port 3001.</p></div>`;
  }
}

/* ─── Jobs: Load (Jobs Page) ─────────────────────────────── */
async function loadJobs() {
  const grid       = document.getElementById('jobs-grid');
  const countEl    = document.getElementById('jobs-count');
  const searchVal  = (document.getElementById('jobs-search')?.value || '').trim();
  const typeFilter = document.getElementById('filter-type')?.value || '';
  const locFilter  = document.getElementById('filter-location')?.value || '';
  const sortBy     = document.getElementById('sort-jobs')?.value || 'newest';

  // Checkbox filters
  const checkedTypes = Array.from(document.querySelectorAll('#f-ft, #f-pt, #f-co, #f-rm'))
    .filter(cb => cb.checked).map(cb => cb.value);
  const checkedCats = Array.from(document.querySelectorAll('#f-eng, #f-dev, #f-ana, #f-des, #f-mkt, #f-fin'))
    .filter(cb => cb.checked).map(cb => cb.value);

  grid.innerHTML = `<div class="loading-overlay" style="grid-column:1/-1;"><div class="spinner"></div></div>`;
  countEl.textContent = 'Loading jobs...';

  try {
    const res  = await demoFetch(`${API}/jobs`);
    let   jobs = await res.json();
    const allJobs = Array.isArray(jobs) ? jobs : (jobs.jobs || []);
    state.jobs = allJobs;
    jobs = [...allJobs];

    // Update filter counts dynamically in sidebar
    const countFT = allJobs.filter(j => j.type === 'Full-time').length;
    const countPT = allJobs.filter(j => j.type === 'Part-time').length;
    const countCO = allJobs.filter(j => j.type === 'Contract').length;
    const countRM = allJobs.filter(j => j.type === 'Remote').length;
    const elFT = document.querySelector('label[for="f-ft"] .filter-count');
    const elPT = document.querySelector('label[for="f-pt"] .filter-count');
    const elCO = document.querySelector('label[for="f-co"] .filter-count');
    const elRM = document.querySelector('label[for="f-rm"] .filter-count');
    if (elFT) elFT.textContent = countFT;
    if (elPT) elPT.textContent = countPT;
    if (elCO) elCO.textContent = countCO;
    if (elRM) elRM.textContent = countRM;

    // Client-side filters
    if (searchVal) {
      const q = searchVal.toLowerCase();
      jobs = jobs.filter(j => `${j.title} ${j.company} ${j.description} ${j.category} ${j.location}`.toLowerCase().includes(q));
    }

    // Type filtering (Dropdown takes precedence if selected, otherwise checkboxes)
    if (typeFilter) {
      jobs = jobs.filter(j => j.type === typeFilter);
    } else if (checkedTypes.length > 0) {
      jobs = jobs.filter(j => checkedTypes.includes(j.type));
    }

    // Location filtering
    if (locFilter) {
      jobs = jobs.filter(j => (j.location || '').toLowerCase().includes(locFilter.toLowerCase()));
    }

    // Category filtering (Home pill or sidebar checkboxes)
    if (state.categoryFilter) {
      jobs = jobs.filter(j => j.category === state.categoryFilter);
    } else if (checkedCats.length > 0) {
      jobs = jobs.filter(j => checkedCats.includes(j.category));
    }

    // Sorting
    if (sortBy === 'salary') {
      jobs.sort((a, b) => {
        const getSal = s => {
          const numbers = (s || '').match(/\d+/g);
          return numbers ? Math.max(...numbers.map(Number)) : 0;
        };
        return getSal(b.salary) - getSal(a.salary);
      });
    } else {
      jobs.sort((a, b) => new Date(b.posted || 0) - new Date(a.posted || 0));
    }

    countEl.textContent = `${jobs.length} job${jobs.length !== 1 ? 's' : ''} found`;

    if (!jobs.length) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><div class="empty-icon">🔍</div><div class="empty-title">No jobs match your filters</div><p class="empty-desc">Try adjusting your search or clearing filters.</p><button class="btn btn-secondary" onclick="clearFilters()">Clear Filters</button></div>`;
      return;
    }
    grid.innerHTML = jobs.map(job => renderJobCard(job, true)).join('');
  } catch {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><div class="empty-icon">⚡</div><div class="empty-title">Connection error</div><p class="empty-desc">Please check your connection and try again.</p></div>`;
  }
}

/* ─── Salary Formatter ───────────────────────────────────── */
function formatSalary(sal) {
  if (!sal) return 'Salary N/A';
  return String(sal).replace(/â‚¹/g, '₹').replace(/â€”/g, '—');
}

/* ─── Jobs: Render Card ──────────────────────────────────── */
function renderJobCard(job, showApply = false) {
  const logoLetter = (job.company || 'J').charAt(0).toUpperCase();
  const logoColors = ['#4f8cff','#a855f7','#00e5ff','#22c55e','#f59e0b','#ef4444'];
  const logoColor  = logoColors[logoLetter.charCodeAt(0) % logoColors.length];
  const typeColor  = { 'Full-time': 'blue', 'Part-time': 'orange', 'Contract': 'purple', 'Remote': 'cyan' }[job.type] || 'blue';
  const posted     = job.posted ? new Date(job.posted).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '';
  const desc       = job.description ? job.description.slice(0, 120) + (job.description.length > 120 ? '...' : '') : '';

  return `
  <div class="card job-card" onclick="openJobModal('${job.id}')">
    <div class="job-card-header">
      <div style="display:flex; gap:0.75rem; align-items:flex-start;">
        <div class="company-logo" style="background:${logoColor}20; color:${logoColor}; border:1px solid ${logoColor}40;">${logoLetter}</div>
        <div>
          <div class="job-title">${escHtml(job.title)}</div>
          <div class="job-company">${escHtml(job.company)}</div>
        </div>
      </div>
      <span class="badge badge-${typeColor}">${job.type || ''}</span>
    </div>

    <div class="job-meta">
      ${job.location ? `<div class="job-meta-item"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>${escHtml(job.location)}</div>` : ''}
      ${job.category ? `<div class="job-meta-item"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v16"/></svg>${escHtml(job.category)}</div>` : ''}
      ${posted ? `<div class="job-meta-item"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>${posted}</div>` : ''}
    </div>

    ${desc ? `<p class="job-description">${escHtml(desc)}</p>` : ''}

    <div class="job-footer">
      <div class="job-salary">${escHtml(formatSalary(job.salary))}</div>
      <div style="display:flex; gap:0.5rem; align-items:center;">
        ${job.required_qualification ? `<span class="badge badge-purple" style="font-size:0.7rem;">${escHtml(job.required_qualification.split(' ').slice(0,3).join(' '))}</span>` : ''}
        <button class="btn btn-primary btn-sm" onclick="event.stopPropagation(); openJobModal('${job.id}')">View</button>
      </div>
    </div>
  </div>`;
}

/* ─── Job Detail Modal ───────────────────────────────────── */
async function openJobModal(jobId) {
  document.getElementById('modal-job').classList.add('open');
  document.getElementById('modal-job-content').innerHTML = '<div class="loading-overlay"><div class="spinner"></div></div>';
  document.body.style.overflow = 'hidden';

  try {
    const res = await demoFetch(`${API}/jobs/${jobId}`);
    const data = await res.json();
    const listedJob = state.jobs.find(item => item.id === jobId);
    const job = { ...listedJob, ...(data.job || data) };
    state.currentJob = job;

    const logoLetter = (job.company || 'J').charAt(0).toUpperCase();
    const logoColors = ['#4f8cff','#a855f7','#00e5ff','#22c55e','#f59e0b','#ef4444'];
    const logoColor  = logoColors[logoLetter.charCodeAt(0) % logoColors.length];
    const reqs = Array.isArray(job.requirements) ? job.requirements : (typeof job.requirements === 'string' ? JSON.parse(job.requirements || '[]') : []);
    const description = job.description || job.job_description || listedJob?.description || 'Job details coming soon.';

    document.getElementById('modal-job-content').innerHTML = `
      <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:1rem; margin-bottom:1.5rem; flex-wrap:wrap;">
        <div style="display:flex; gap:1rem; align-items:center;">
          <div class="company-logo" style="width:64px;height:64px;font-size:1.5rem; background:${logoColor}20; color:${logoColor}; border:1px solid ${logoColor}40;">${logoLetter}</div>
          <div>
            <h2 class="heading-1">${escHtml(job.title)}</h2>
            <p class="text-muted" style="font-size:0.95rem; font-weight:500;">${escHtml(job.company)}</p>
          </div>
        </div>
        <div class="job-salary" style="font-size:1.35rem; font-weight:700; color:#4f8cff;">${escHtml(formatSalary(job.salary))}</div>
      </div>

      <div class="job-meta" style="margin-bottom:1.5rem; display:flex; gap:0.5rem; flex-wrap:wrap;">
        ${job.location ? `<span class="badge badge-blue">📍 ${escHtml(job.location)}</span>` : ''}
        ${job.type     ? `<span class="badge badge-purple">💼 ${escHtml(job.type)}</span>` : ''}
        ${job.category ? `<span class="badge badge-cyan">🏷 ${escHtml(job.category)}</span>` : ''}
        <span class="badge badge-green" style="font-weight:600; font-size:0.85rem;">🟢 Application Open</span>
      </div>

      ${job.company_description ? `
        <div style="margin-bottom:1.5rem;">
          <h3 class="heading-2" style="margin-bottom:0.4rem; color:var(--clr-text-muted); font-size:0.8rem; text-transform:uppercase; letter-spacing:0.05em;">About the Company</h3>
          <p style="font-size:0.95rem; color:#cbd5e1; line-height:1.75;">${escHtml(job.company_description)}</p>
        </div>
      ` : ''}

      <div style="margin-bottom:1.5rem;">
        <h3 class="heading-2" style="margin-bottom:0.4rem; color:var(--clr-text-muted); font-size:0.8rem; text-transform:uppercase; letter-spacing:0.05em;">Job Description</h3>
        <p class="job-detail-description" style="font-size:0.95rem; color:#cbd5e1; line-height:1.75; white-space:pre-line;">${escHtml(description)}</p>
      </div>

      ${reqs.length ? `
        <div style="margin-bottom:1.5rem;">
          <h3 class="heading-2" style="margin-bottom:0.6rem; color:var(--clr-text-muted); font-size:0.8rem; text-transform:uppercase; letter-spacing:0.05em;">Key Requirements</h3>
          <ul style="display:flex; flex-direction:column; gap:0.5rem;">
            ${reqs.map(r => `<li style="display:flex; gap:0.75rem; align-items:flex-start; font-size:0.92rem; color:#cbd5e1;"><span style="color:#22c55e; font-weight:bold; margin-top:1px;">✓</span>${escHtml(r)}</li>`).join('')}
          </ul>
        </div>
      ` : ''}

      ${job.required_qualification ? `
        <div style="background:rgba(79,140,255,0.08); border:1px solid rgba(79,140,255,0.25); border-radius:12px; padding:1rem; margin-bottom:1.5rem; display:flex; gap:0.75rem; align-items:center;">
          <span style="font-size:1.3rem;">🎓</span>
          <div>
            <div style="font-size:0.8rem; color:var(--clr-text-muted); margin-bottom:2px;">Required Qualification</div>
            <div style="font-weight:600; font-size:0.95rem; color:#f8fafc;">${escHtml(job.required_qualification)}</div>
          </div>
        </div>
      ` : ''}

      <div style="display:flex; gap:0.75rem; flex-wrap:wrap; margin-top:1rem;">
        <button class="btn btn-primary btn-lg" style="flex:1; justify-content:center; font-weight:600;" onclick="openApplyModal('${job.id}', '${escHtml(job.title)}')">Apply Now 🚀</button>
        <button class="btn btn-ghost" onclick="closeJobModal()">Close</button>
      </div>
    `;
  } catch (err) {
    document.getElementById('modal-job-content').innerHTML = '<p class="text-muted" style="text-align:center; padding:2rem;">Could not load job details.</p>';
  }
}

function closeJobModal() {
  document.getElementById('modal-job').classList.remove('open');
  document.body.style.overflow = '';
}

/* ─── Apply Modal ────────────────────────────────────────── */
async function openApplyModal(jobId, jobTitle) {
  if (!state.user || !state.token) {
    state.pendingApplication = { jobId, jobTitle };
    closeJobModal();
    showToast('Please sign in or create an account to apply.', 'info');
    showPage('login');
    return;
  }

  state.currentJob = { ...state.currentJob, id: jobId, title: jobTitle };
  document.getElementById('apply-job-title').textContent = `📋 ${jobTitle}`;
  document.getElementById('modal-apply').classList.add('open');
}

function continuePendingApplication() {
  const pendingApplication = state.pendingApplication;
  state.pendingApplication = null;

  if (pendingApplication) {
    openApplyModal(pendingApplication.jobId, pendingApplication.jobTitle);
    return;
  }

  showPage('home');
}

function closeApplyModal() {
  document.getElementById('modal-apply').classList.remove('open');
  document.getElementById('apply-form').reset();
}

async function submitApplication(e) {
  e.preventDefault();
  const btn  = document.getElementById('apply-btn');
  const cgpa = document.getElementById('apply-cgpa').value.trim();
  const quals = document.getElementById('apply-quals').value.trim();
  const resume = document.getElementById('apply-resume').files[0];

  btn.disabled = true;
  btn.innerHTML = '<div class="spinner" style="width:18px;height:18px;border-width:2px;"></div> Submitting...';

  try {
    const payload = {
      jobId: state.currentJob?.id,
      cgpa: cgpa || null,
      otherQualifications: quals || null
    };

    if (resume) payload.resumeFilename = resume.name;

    const res = await demoFetch(`${API}/applications/apply`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${state.token}`
      },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || data.message || 'Application failed');

    showToast('Application submitted! 🎉', 'success');
    closeApplyModal();
    closeJobModal();
    loadJobs();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = 'Submit Application 🚀';
  }
}

/* ─── Applications Page ──────────────────────────────────── */
async function loadApplications() {
  const el = document.getElementById('applications-list');
  el.innerHTML = '<div class="loading-overlay"><div class="spinner"></div></div>';

  try {
    const res  = await demoFetch(`${API}/applications`, { headers: { Authorization: `Bearer ${state.token}` } });
    const data = await res.json();
    state.applications = Array.isArray(data) ? data : (data.applications || []);
    renderApplications();
  } catch {
    el.innerHTML = `<div class="empty-state"><div class="empty-icon">⚡</div><div class="empty-title">Error loading applications</div><p class="empty-desc">Please ensure you're signed in and the server is running.</p></div>`;
  }
}

function filterApps(status, tabEl) {
  state.appFilter = status;
  document.querySelectorAll('#page-applications .tab').forEach(t => t.classList.remove('active'));
  if (tabEl) tabEl.classList.add('active');
  renderApplications();
}

function renderApplications() {
  const el   = document.getElementById('applications-list');
  let apps   = state.applications;
  if (state.appFilter !== 'all') apps = apps.filter(a => a.status === state.appFilter);

  if (!apps.length) {
    el.innerHTML = `<div class="empty-state card"><div class="empty-icon">📭</div><div class="empty-title">No applications ${state.appFilter !== 'all' ? 'with status "' + state.appFilter + '"' : 'yet'}</div><p class="empty-desc">Start applying to jobs to see them tracked here.</p><button class="btn btn-primary" onclick="showPage('jobs')">Browse Jobs</button></div>`;
    return;
  }

  el.innerHTML = apps.map(app => {
    const statusIcons = { pending: '⏳', accepted: '✅', rejected: '❌' };
    const statusBadge = { pending: 'badge-orange', accepted: 'badge-green', rejected: 'badge-red' };
    const date = app.applied_date ? new Date(app.applied_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
    return `
    <div class="card" style="cursor:default;">
      <div style="display:flex; align-items:flex-start; justify-content:space-between; flex-wrap:wrap; gap:1rem;">
        <div>
          <h3 class="heading-2" style="margin-bottom:0.25rem;">${escHtml(app.job_title || app.title || 'Job Position')}</h3>
          <p class="text-muted" style="font-size:0.88rem;">${escHtml(app.company || '')}${app.location ? ` · ${escHtml(app.location)}` : ''}</p>
        </div>
        <div style="display:flex; gap:0.75rem; align-items:center; flex-wrap:wrap;">
          <span class="badge ${statusBadge[app.status] || 'badge-blue'}">${statusIcons[app.status] || ''} ${app.status ? app.status.charAt(0).toUpperCase() + app.status.slice(1) : 'Unknown'}</span>
          ${date ? `<span style="font-size:0.8rem; color:var(--clr-text-muted);">${date}</span>` : ''}
        </div>
      </div>
      ${app.cgpa ? `<div style="margin-top:0.75rem; font-size:0.85rem; color:var(--clr-text-muted);">CGPA: <strong style="color:var(--clr-text);">${escHtml(app.cgpa)}</strong></div>` : ''}
    </div>`;
  }).join('');
}

/* ─── Profile Page ───────────────────────────────────────── */
async function loadProfile() {
  const el = document.getElementById('profile-card');
  if (!state.user) { el.innerHTML = '<p class="text-muted" style="text-align:center; padding:2rem;">Not signed in.</p>'; return; }

  el.innerHTML = `
    <div style="display:flex; gap:1.5rem; align-items:center; margin-bottom:2rem; flex-wrap:wrap;">
      <div style="width:80px;height:80px;border-radius:50%;background:var(--grad-brand);display:flex;align-items:center;justify-content:center;font-size:2rem;font-weight:800;color:#fff;flex-shrink:0;">
        ${state.user.name.charAt(0).toUpperCase()}
      </div>
      <div>
        <h2 class="heading-1">${escHtml(state.user.name)}</h2>
        <p class="text-muted" style="font-size:0.9rem;">${escHtml(state.user.email)}</p>
        <div class="badge badge-green" style="margin-top:0.5rem;">Demo account</div>
      </div>
    </div>

    <div style="display:grid; grid-template-columns:1fr 1fr; gap:1.25rem; margin-bottom:2rem;">
      <div style="background:rgba(255,255,255,0.03); border:1px solid var(--clr-border); border-radius:12px; padding:1.25rem;">
        <div style="font-size:0.75rem; color:var(--clr-text-muted); text-transform:uppercase; letter-spacing:0.05em; margin-bottom:0.5rem;">Phone</div>
        <div style="font-weight:600;">${state.user.phone ? escHtml(state.user.phone) : '<span class="text-muted">Not provided</span>'}</div>
      </div>
      <div style="background:rgba(255,255,255,0.03); border:1px solid var(--clr-border); border-radius:12px; padding:1.25rem;">
        <div style="font-size:0.75rem; color:var(--clr-text-muted); text-transform:uppercase; letter-spacing:0.05em; margin-bottom:0.5rem;">City</div>
        <div style="font-weight:600;">${state.user.city ? escHtml(state.user.city) : '<span class="text-muted">Not provided</span>'}</div>
      </div>
      <div style="background:rgba(255,255,255,0.03); border:1px solid var(--clr-border); border-radius:12px; padding:1.25rem; grid-column:1/-1;">
        <div style="font-size:0.75rem; color:var(--clr-text-muted); text-transform:uppercase; letter-spacing:0.05em; margin-bottom:0.5rem;">Qualification</div>
        <div style="font-weight:600;">${state.user.qualification ? escHtml(state.user.qualification) : '<span class="text-muted">Not provided</span>'}</div>
      </div>
    </div>

    <div style="display:flex; gap:1rem; flex-wrap:wrap;">
      <button class="btn btn-primary" onclick="showPage('jobs')">🔍 Browse Jobs</button>
      <button class="btn btn-ghost" onclick="showPage('applications')">📋 My Applications</button>
      <button class="btn btn-secondary" onclick="logout()" style="margin-left:auto;">Sign Out</button>
    </div>
  `;
}

/* ─── Search & Filters ───────────────────────────────────── */
function debounceSearch() {
  clearTimeout(state.searchTimer);
  state.searchTimer = setTimeout(loadJobs, 350);
}

function searchJobs() {
  const q = document.getElementById('hero-search').value.trim();
  document.getElementById('jobs-search').value = q;
  showPage('jobs');
}

function filterByCategory(cat) {
  state.categoryFilter = cat;
  document.querySelectorAll('.category-pill').forEach(p => {
    const pCat = p.textContent.replace(/^[^\w]*/,'').trim().split(' ').slice(-1)[0];
    p.classList.toggle('active', cat === '' ? p.textContent.trim() === 'All' : pCat === cat || p.textContent.includes(cat));
  });
  showPage('jobs');
}

function clearFilters() {
  document.getElementById('jobs-search').value = '';
  document.getElementById('filter-type').value = '';
  document.getElementById('filter-location').value = '';
  document.querySelectorAll('.filter-option input[type="checkbox"]').forEach(c => c.checked = false);
  state.categoryFilter = '';
  loadJobs();
}

/* ─── Utilities ──────────────────────────────────────────── */
function escHtml(str) {
  if (!str) return '';
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function togglePasswordVisibility(inputId, btn) {
  const input = document.getElementById(inputId);
  if (input.type === 'password') { input.type = 'text'; btn.textContent = '🙈'; }
  else { input.type = 'password'; btn.textContent = '👁'; }
}

/* ─── Toast System ───────────────────────────────────────── */
function showToast(message, type = 'info') {
  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  const container = document.getElementById('toast-container');
  const toast     = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${icons[type] || 'ℹ️'}</span><span>${escHtml(message)}</span>`;
  container.appendChild(toast);
  requestAnimationFrame(() => { requestAnimationFrame(() => { toast.classList.add('show'); }); });
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 400);
  }, 4000);
}

/* ─── Close modals on backdrop click ────────────────────── */
document.getElementById('modal-job').addEventListener('click', function(e) {
  if (e.target === this) closeJobModal();
});
document.getElementById('modal-apply').addEventListener('click', function(e) {
  if (e.target === this) closeApplyModal();
});
