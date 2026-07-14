
/* ===================== Storage helpers (talks to the Node server) ===================== */
function cryptoId(){
  return 'id_' + Math.random().toString(36).slice(2,10) + Date.now().toString(36);
}

let DATA = null;

async function loadData(){
  try{
    const res = await fetch('/api/data');
    if(!res.ok) throw new Error('bad response');
    DATA = await res.json();
  }catch(e){
    showToast('Could not reach the server — check your connection', true);
    DATA = { doctors: [], assistants: [], receptionPin: '1234', adminPin: '1234', complaints: [] };
  }
  return DATA;
}

async function saveData(silent){
  try{
    const res = await fetch('/api/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(DATA)
    });
    if(!res.ok) throw new Error('bad response');
    if(!silent) showToast('Saved');
  }catch(e){
    showToast('Could not save — check your connection', true);
  }
}

function showToast(msg, isErr){
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'toast show' + (isErr ? ' err' : '');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(()=> t.className='toast', 1800);
}

/* ===================== Session ===================== */
let SESSION = null; // { role: 'admin'|'reception'|'assistant', name, doctorId, assistantId }

/* ===================== Status config ===================== */
const STATUSES = [
  { key:'New', label:'New', cls:'st-New' },
  { key:'In Progress', label:'In Progress', cls:'st-InProgress' },
  { key:'Called - Resolved', label:'Called · Resolved', cls:'st-CalledResolved' },
  { key:'Called - No Answer', label:'Called · No Answer', cls:'st-CalledNoAnswer' },
  { key:'Appointment Booked', label:'Appointment Booked', cls:'st-AppointmentBooked' },
  { key:'Closed', label:'Closed', cls:'st-Closed' },
];
function statusCfg(key){ return STATUSES.find(s=>s.key===key) || STATUSES[0]; }

/* ===================== Icons ===================== */
const ICON_TOOTH = `<svg class="tooth" viewBox="0 0 24 24"><path d="M12 2c-2.2 0-3.6 1-4.8 1-1.3 0-2.5-.7-3.6-.2C2.2 3.4 1.5 5 1.6 7c.1 2 .9 3.6 1.4 5.6.5 2 .6 4.6 1.4 6.7.6 1.6 1.4 2.7 2.5 2.7 1.4 0 1.5-2.6 1.9-4.4.3-1.5.6-2.9 1.7-2.9s1.4 1.4 1.7 2.9c.4 1.8.5 4.4 1.9 4.4 1.1 0 1.9-1.1 2.5-2.7.8-2.1.9-4.7 1.4-6.7.5-2 1.3-3.6 1.4-5.6.1-2-.6-3.6-2-4.2-1.1-.5-2.3.2-3.6.2C15.6 3 14.2 2 12 2z"/></svg>`;
const ICON_SEARCH = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>`;
const ICON_LOCK = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 10V8a6 6 0 1112 0v2h1a1 1 0 011 1v9a1 1 0 01-1 1H5a1 1 0 01-1-1v-9a1 1 0 011-1h1zm2 0h8V8a4 4 0 10-8 0v2z"/></svg>`;

/* ===================== Render root ===================== */
const app = document.getElementById('app');

function render(){
  if(!SESSION){ renderLogin(); return; }
  renderShell();
}

/* ===================== LOGIN ===================== */
let loginRole = 'reception';
let loginError = '';

function renderLogin(){
  app.innerHTML = `
  <div class="login-wrap">
    <div class="login-card">
      <div class="login-logo">${ICON_TOOTH}<span>Zekri Dental Clinic</span></div>
      <p class="login-sub">Patient follow-up tracker — staff sign in</p>

      <div class="roletabs" role="tablist">
        <div class="roletab ${loginRole==='reception'?'active':''}" data-role="reception">Reception</div>
        <div class="roletab ${loginRole==='assistant'?'active':''}" data-role="assistant">Doctor Assistant</div>
        <div class="roletab ${loginRole==='admin'?'active':''}" data-role="admin">Community Manager</div>
      </div>

      <form id="loginForm">
        ${loginRole==='reception' ? `
          <label for="f-name">Your name</label>
          <input id="f-name" type="text" placeholder="e.g. Sara" required />
          <label for="f-pin">Reception access code</label>
          <input id="f-pin" type="password" placeholder="Access code" required />
        ` : ''}
        ${loginRole==='admin' ? `
          <label for="f-name">Your name</label>
          <input id="f-name" type="text" placeholder="e.g. Yacine" required />
          <label for="f-pin">Admin access code</label>
          <input id="f-pin" type="password" placeholder="Access code" required />
        ` : ''}
        ${loginRole==='assistant' ? `
          <label for="f-assistant">You are</label>
          <select id="f-assistant" required>
            <option value="">Select your name…</option>
            ${DATA.assistants.map(a=>{
              const doc = DATA.doctors.find(d=>d.id===a.doctorId);
              return `<option value="${a.id}">${escapeHtml(a.name)} — ${doc?escapeHtml(doc.name):'Unassigned'}</option>`;
            }).join('')}
          </select>
          <label for="f-pin">Your access code</label>
          <input id="f-pin" type="password" placeholder="Access code" required />
          ${DATA.assistants.length===0 ? `<p class="hint">No assistant accounts yet — ask your Community Manager to create one from the Admin dashboard.</p>` : ''}
        ` : ''}

        ${loginError ? `<div class="login-error">${escapeHtml(loginError)}</div>` : ''}
        <button class="btn btn-primary login-submit" type="submit">Sign in</button>
      </form>
      <p class="hint" style="margin-top:16px;">Internal tool for Zekri Dental Clinic staff only.</p>
    </div>
  </div>`;

  app.querySelectorAll('.roletab').forEach(el=>{
    el.addEventListener('click', ()=>{ loginRole = el.dataset.role; loginError=''; renderLogin(); });
  });

  app.querySelector('#loginForm').addEventListener('submit', (e)=>{
    e.preventDefault();
    doLogin();
  });
}

function doLogin(){
  loginError = '';
  if(loginRole==='reception'){
    const name = app.querySelector('#f-name').value.trim();
    const pin = app.querySelector('#f-pin').value.trim();
    if(pin !== DATA.receptionPin){ loginError='Incorrect access code.'; renderLogin(); return; }
    if(!name){ loginError='Please enter your name.'; renderLogin(); return; }
    SESSION = { role:'reception', name };
  } else if(loginRole==='admin'){
    const name = app.querySelector('#f-name').value.trim();
    const pin = app.querySelector('#f-pin').value.trim();
    if(pin !== DATA.adminPin){ loginError='Incorrect access code.'; renderLogin(); return; }
    if(!name){ loginError='Please enter your name.'; renderLogin(); return; }
    SESSION = { role:'admin', name };
  } else {
    const assistantId = app.querySelector('#f-assistant').value;
    const pin = app.querySelector('#f-pin').value.trim();
    const a = DATA.assistants.find(x=>x.id===assistantId);
    if(!a){ loginError='Please select your name.'; renderLogin(); return; }
    if(pin !== a.pin){ loginError='Incorrect access code.'; renderLogin(); return; }
    SESSION = { role:'assistant', name:a.name, doctorId:a.doctorId, assistantId:a.id };
  }
  render();
}

function logout(){
  SESSION = null;
  loginError = '';
  render();
}

/* ===================== Shell (shared layout) ===================== */
let activeTab = 'inbox'; // used only for admin: inbox | doctors | staff

function renderShell(){
  const roleLabel = SESSION.role==='admin' ? 'Community Manager' : SESSION.role==='reception' ? 'Reception' : 'Doctor Assistant';
  app.innerHTML = `
    <div class="topbar">
      <div class="brand">${ICON_TOOTH}<div>Zekri Dental Clinic<small>Follow-up Tracker</small></div></div>
      <div class="who">
        <span class="rolepill">${roleLabel}</span>
        <span><b>${escapeHtml(SESSION.name)}</b></span>
        <button class="btn btn-ghost btn-sm" id="logoutBtn">Sign out</button>
      </div>
    </div>
    <main id="main"></main>
    <p class="footer-note">Zekri Dental Clinic internal tool · not for patient use</p>
  `;
  document.getElementById('logoutBtn').addEventListener('click', logout);

  if(SESSION.role==='admin') renderAdmin();
  else if(SESSION.role==='reception') renderReception();
  else renderAssistant();
}

/* ===================== Shared bits ===================== */
function escapeHtml(str){
  return String(str||'').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function fmtDate(iso){
  const d = new Date(iso);
  return d.toLocaleDateString(undefined,{month:'short',day:'numeric'}) + ' · ' + d.toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'});
}
function statusBadge(key){
  const cfg = statusCfg(key);
  return `<span class="status ${cfg.cls}"><span class="dot"></span>${cfg.label}</span>`;
}
function doctorName(id){
  const d = DATA.doctors.find(x=>x.id===id);
  return d ? d.name : '—';
}

/* ===================== RECEPTION DASHBOARD ===================== */
let recSearch = '', recStatusFilter = '', recDoctorFilter = '';

function renderReception(){
  const main = document.getElementById('main');
  main.innerHTML = `
    <div class="pagehead">
      <div><h1>Log a patient request</h1><p>Add a new complaint or appointment request for a doctor to follow up on.</p></div>
    </div>

    <div class="card formcard" style="margin-bottom:22px;">
      <h3>New entry</h3>
      <form id="newComplaintForm">
        <div class="formrow">
          <div><label for="nc-name">Patient name</label><input id="nc-name" type="text" required /></div>
          <div><label for="nc-phone">Phone number</label><input id="nc-phone" type="tel" required /></div>
        </div>
        <div class="formrow">
          <div><label for="nc-doctor">Doctor</label>
            <select id="nc-doctor" required>
              <option value="">Select doctor…</option>
              ${DATA.doctors.map(d=>`<option value="${d.id}">${escapeHtml(d.name)}</option>`).join('')}
            </select>
          </div>
          <div><label for="nc-subject">Complaint / request subject</label><input id="nc-subject" type="text" placeholder="e.g. wants an earlier appointment" required /></div>
        </div>
        <button class="btn btn-primary" style="margin-top:16px;" type="submit">Add entry</button>
      </form>
    </div>

    <div class="pagehead"><div><h1>All entries</h1><p>Read-only — assistants update status as they call patients back.</p></div></div>
    <div class="toolbar">
      <div class="search"><span>${ICON_SEARCH}</span><input id="rec-search" type="text" placeholder="Search patient name or phone…" value="${escapeHtml(recSearch)}"/></div>
      <select id="rec-doctor-filter"><option value="">All doctors</option>${DATA.doctors.map(d=>`<option value="${d.id}" ${recDoctorFilter===d.id?'selected':''}>${escapeHtml(d.name)}</option>`).join('')}</select>
      <select id="rec-status-filter"><option value="">All statuses</option>${STATUSES.map(s=>`<option value="${s.key}" ${recStatusFilter===s.key?'selected':''}>${s.label}</option>`).join('')}</select>
    </div>
    <div id="rec-list" class="card"></div>
  `;

  main.querySelector('#newComplaintForm').addEventListener('submit', async (e)=>{
    e.preventDefault();
    const entry = {
      id: cryptoId(),
      patientName: main.querySelector('#nc-name').value.trim(),
      phone: main.querySelector('#nc-phone').value.trim(),
      subject: main.querySelector('#nc-subject').value.trim(),
      doctorId: main.querySelector('#nc-doctor').value,
      status: 'New',
      comments: [],
      createdBy: SESSION.name,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    DATA.complaints.unshift(entry);
    await saveData(true);
    showToast('Entry added');
    e.target.reset();
    renderRecList();
  });

  main.querySelector('#rec-search').addEventListener('input', (e)=>{ recSearch=e.target.value; renderRecList(); });
  main.querySelector('#rec-doctor-filter').addEventListener('change', (e)=>{ recDoctorFilter=e.target.value; renderRecList(); });
  main.querySelector('#rec-status-filter').addEventListener('change', (e)=>{ recStatusFilter=e.target.value; renderRecList(); });

  renderRecList();
}

function filteredComplaints(list){
  return list.filter(c=>{
    const s = (recSearch||'').toLowerCase();
    const matchesSearch = !s || c.patientName.toLowerCase().includes(s) || c.phone.toLowerCase().includes(s);
    const matchesDoctor = !recDoctorFilter || c.doctorId===recDoctorFilter;
    const matchesStatus = !recStatusFilter || c.status===recStatusFilter;
    return matchesSearch && matchesDoctor && matchesStatus;
  });
}

function renderRecList(){
  const wrap = document.getElementById('rec-list');
  const list = filteredComplaints(DATA.complaints);
  if(list.length===0){
    wrap.innerHTML = `<div class="empty"><b>No entries yet</b>Log your first patient request using the form above.</div>`;
    return;
  }
  wrap.innerHTML = `<table>
    <thead><tr><th>Patient</th><th>Phone</th><th>Doctor</th><th>Subject</th><th>Status</th><th>Logged</th></tr></thead>
    <tbody>
      ${list.map(c=>`
        <tr>
          <td>${escapeHtml(c.patientName)}</td>
          <td><a class="phone" href="tel:${escapeHtml(c.phone)}">${escapeHtml(c.phone)}</a></td>
          <td>${escapeHtml(doctorName(c.doctorId))}</td>
          <td>${escapeHtml(c.subject)}</td>
          <td>${statusBadge(c.status)}</td>
          <td class="muted">${fmtDate(c.createdAt)}</td>
        </tr>
      `).join('')}
    </tbody>
  </table>`;
}

/* ===================== ASSISTANT DASHBOARD ===================== */
let asSearch = '', asStatusFilter = '', openRowId = null;

function renderAssistant(){
  const main = document.getElementById('main');
  const doc = DATA.doctors.find(d=>d.id===SESSION.doctorId);
  main.innerHTML = `
    <div class="pagehead">
      <div><h1>${doc ? escapeHtml(doc.name)+'\u2019s patients' : 'Your patients'}</h1><p>Call back patients and update their status. Patient details and subject are locked.</p></div>
    </div>
    <div class="toolbar">
      <div class="search"><span>${ICON_SEARCH}</span><input id="as-search" type="text" placeholder="Search patient name or phone…" value="${escapeHtml(asSearch)}"/></div>
      <select id="as-status-filter"><option value="">All statuses</option>${STATUSES.map(s=>`<option value="${s.key}" ${asStatusFilter===s.key?'selected':''}>${s.label}</option>`).join('')}</select>
    </div>
    <div id="as-list"></div>
  `;
  main.querySelector('#as-search').addEventListener('input', (e)=>{ asSearch=e.target.value; renderAsList(); });
  main.querySelector('#as-status-filter').addEventListener('change', (e)=>{ asStatusFilter=e.target.value; renderAsList(); });
  renderAsList();
}

function renderAsList(){
  const wrap = document.getElementById('as-list');
  let list = DATA.complaints.filter(c=>c.doctorId===SESSION.doctorId);
  const s = (asSearch||'').toLowerCase();
  list = list.filter(c=> (!s || c.patientName.toLowerCase().includes(s) || c.phone.toLowerCase().includes(s)) && (!asStatusFilter || c.status===asStatusFilter));
  // New/In Progress first
  const rank = k => ({'New':0,'In Progress':1,'Called - No Answer':2,'Appointment Booked':3,'Called - Resolved':4,'Closed':5}[k] ?? 9);
  list.sort((a,b)=> rank(a.status)-rank(b.status) || new Date(b.createdAt)-new Date(a.createdAt));

  if(list.length===0){
    wrap.innerHTML = `<div class="card"><div class="empty"><b>Nothing here</b>No matching patient requests for your queue right now.</div></div>`;
    return;
  }

  wrap.innerHTML = `<div class="card">` + list.map(c=>{
    const open = openRowId===c.id;
    return `
    <div class="tag-row" style="flex-direction:column; align-items:stretch; padding:0;">
      <div class="tag-row" data-toggle="${c.id}" style="cursor:pointer;">
        <span class="name">${escapeHtml(c.patientName)}</span>
        <a class="phone" href="tel:${escapeHtml(c.phone)}" onclick="event.stopPropagation()">${escapeHtml(c.phone)}</a>
        <span class="muted" style="min-width:160px;">${escapeHtml(c.subject)}</span>
        ${statusBadge(c.status)}
        <span class="muted" style="min-width:20px; text-align:right;">${open?'▲':'▼'}</span>
      </div>
      ${open ? `
      <div class="detail">
        <label for="status-${c.id}">Update status</label>
        <select id="status-${c.id}" data-status-for="${c.id}">
          ${STATUSES.map(st=>`<option value="${st.key}" ${c.status===st.key?'selected':''}>${st.label}</option>`).join('')}
        </select>

        <label style="margin-top:14px;">Comments</label>
        ${c.comments.length===0 ? `<p class="hint" style="margin:4px 0 0;">No comments yet.</p>` :
          c.comments.map(cm=>`<div class="comment">${escapeHtml(cm.text)}<div class="meta">${escapeHtml(cm.author)} · ${fmtDate(cm.time)}</div></div>`).join('')}
        <div class="addcomment">
          <textarea id="newcomment-${c.id}" placeholder="Add a note about this call…"></textarea>
          <button class="btn btn-primary btn-sm" data-addcomment="${c.id}">Add</button>
        </div>

        <div class="locked" style="margin-top:14px;">${ICON_LOCK} Patient name, phone and subject are locked — contact reception to correct these.</div>
      </div>` : ''}
    </div>`;
  }).join('') + `</div>`;

  wrap.querySelectorAll('[data-toggle]').forEach(el=>{
    el.addEventListener('click', ()=>{
      const id = el.dataset.toggle;
      openRowId = openRowId===id ? null : id;
      renderAsList();
    });
  });
  wrap.querySelectorAll('[data-status-for]').forEach(el=>{
    el.addEventListener('click', e=>e.stopPropagation());
    el.addEventListener('change', async ()=>{
      const c = DATA.complaints.find(x=>x.id===el.dataset.statusFor);
      c.status = el.value;
      c.updatedAt = new Date().toISOString();
      await saveData(true);
      showToast('Status updated');
      renderAsList();
    });
  });
  wrap.querySelectorAll('[data-addcomment]').forEach(el=>{
    el.addEventListener('click', async (e)=>{
      e.stopPropagation();
      const id = el.dataset.addcomment;
      const ta = document.getElementById('newcomment-'+id);
      const text = ta.value.trim();
      if(!text) return;
      const c = DATA.complaints.find(x=>x.id===id);
      c.comments.push({ author: SESSION.name, text, time: new Date().toISOString() });
      c.updatedAt = new Date().toISOString();
      await saveData(true);
      showToast('Comment added');
      renderAsList();
    });
  });
}

/* ===================== ADMIN DASHBOARD ===================== */
let admSearch='', admDoctorFilter='', admStatusFilter='';

function renderAdmin(){
  const main = document.getElementById('main');
  main.innerHTML = `
    <div class="pagehead">
      <div><h1>Community Manager dashboard</h1><p>Full view across all doctors, plus staff and doctor management.</p></div>
    </div>
    <div class="roletabs" style="max-width:420px; margin-bottom:18px;">
      <div class="roletab ${activeTab==='inbox'?'active':''}" data-tab="inbox">All entries</div>
      <div class="roletab ${activeTab==='doctors'?'active':''}" data-tab="doctors">Doctors</div>
      <div class="roletab ${activeTab==='staff'?'active':''}" data-tab="staff">Staff &amp; access</div>
    </div>
    <div id="admin-body"></div>
  `;
  main.querySelectorAll('[data-tab]').forEach(el=>{
    el.addEventListener('click', ()=>{ activeTab = el.dataset.tab; renderAdmin(); });
  });
  if(activeTab==='inbox') renderAdminInbox();
  else if(activeTab==='doctors') renderAdminDoctors();
  else renderAdminStaff();
}

function renderAdminInbox(){
  const body = document.getElementById('admin-body');
  body.innerHTML = `
    <div class="card formcard" style="margin-bottom:18px;">
      <h3>Log a new entry</h3>
      <form id="admNewForm">
        <div class="formrow">
          <div><label for="a-name">Patient name</label><input id="a-name" type="text" required /></div>
          <div><label for="a-phone">Phone number</label><input id="a-phone" type="tel" required /></div>
        </div>
        <div class="formrow">
          <div><label for="a-doctor">Doctor</label>
            <select id="a-doctor" required><option value="">Select doctor…</option>${DATA.doctors.map(d=>`<option value="${d.id}">${escapeHtml(d.name)}</option>`).join('')}</select>
          </div>
          <div><label for="a-subject">Subject</label><input id="a-subject" type="text" required /></div>
        </div>
        <button class="btn btn-primary" style="margin-top:14px;" type="submit">Add entry</button>
      </form>
    </div>
    <div class="toolbar">
      <div class="search"><span>${ICON_SEARCH}</span><input id="adm-search" type="text" placeholder="Search patient name or phone…" value="${escapeHtml(admSearch)}"/></div>
      <select id="adm-doctor-filter"><option value="">All doctors</option>${DATA.doctors.map(d=>`<option value="${d.id}" ${admDoctorFilter===d.id?'selected':''}>${escapeHtml(d.name)}</option>`).join('')}</select>
      <select id="adm-status-filter"><option value="">All statuses</option>${STATUSES.map(s=>`<option value="${s.key}" ${admStatusFilter===s.key?'selected':''}>${s.label}</option>`).join('')}</select>
    </div>
    <div id="adm-list" class="card"></div>
  `;
  body.querySelector('#admNewForm').addEventListener('submit', async (e)=>{
    e.preventDefault();
    DATA.complaints.unshift({
      id: cryptoId(),
      patientName: body.querySelector('#a-name').value.trim(),
      phone: body.querySelector('#a-phone').value.trim(),
      subject: body.querySelector('#a-subject').value.trim(),
      doctorId: body.querySelector('#a-doctor').value,
      status: 'New', comments: [], createdBy: SESSION.name,
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    });
    await saveData(true);
    showToast('Entry added');
    e.target.reset();
    renderAdmList();
  });
  body.querySelector('#adm-search').addEventListener('input', e=>{ admSearch=e.target.value; renderAdmList(); });
  body.querySelector('#adm-doctor-filter').addEventListener('change', e=>{ admDoctorFilter=e.target.value; renderAdmList(); });
  body.querySelector('#adm-status-filter').addEventListener('change', e=>{ admStatusFilter=e.target.value; renderAdmList(); });
  renderAdmList();
}

function renderAdmList(){
  const wrap = document.getElementById('adm-list');
  const s = (admSearch||'').toLowerCase();
  const list = DATA.complaints.filter(c=>{
    const matchesSearch = !s || c.patientName.toLowerCase().includes(s) || c.phone.toLowerCase().includes(s);
    const matchesDoctor = !admDoctorFilter || c.doctorId===admDoctorFilter;
    const matchesStatus = !admStatusFilter || c.status===admStatusFilter;
    return matchesSearch && matchesDoctor && matchesStatus;
  });
  if(list.length===0){
    wrap.innerHTML = `<div class="empty"><b>No entries match</b>Try adjusting your search or filters.</div>`;
    return;
  }
  wrap.innerHTML = `<table>
    <thead><tr><th>Patient</th><th>Phone</th><th>Doctor</th><th>Subject</th><th>Status</th><th>Logged by</th><th></th></tr></thead>
    <tbody>
      ${list.map(c=>`
        <tr>
          <td>${escapeHtml(c.patientName)}</td>
          <td><a class="phone" href="tel:${escapeHtml(c.phone)}">${escapeHtml(c.phone)}</a></td>
          <td>${escapeHtml(doctorName(c.doctorId))}</td>
          <td>${escapeHtml(c.subject)}</td>
          <td>${statusBadge(c.status)}</td>
          <td class="muted">${escapeHtml(c.createdBy)}<br><span class="muted">${fmtDate(c.createdAt)}</span></td>
          <td><button class="btn btn-danger btn-sm" data-del="${c.id}">Delete</button></td>
        </tr>
      `).join('')}
    </tbody>
  </table>`;
  wrap.querySelectorAll('[data-del]').forEach(el=>{
    el.addEventListener('click', async ()=>{
      if(!confirm('Delete this entry permanently?')) return;
      DATA.complaints = DATA.complaints.filter(c=>c.id!==el.dataset.del);
      await saveData(true);
      showToast('Entry deleted');
      renderAdmList();
    });
  });
}

function renderAdminDoctors(){
  const body = document.getElementById('admin-body');
  body.innerHTML = `
    <div class="grid2">
      <div class="card formcard">
        <h3>Add a doctor</h3>
        <form id="addDocForm">
          <label for="d-name">Doctor name</label>
          <input id="d-name" type="text" placeholder="e.g. Dr. Lina Boudiaf" required />
          <label for="d-spec">Specialty (optional)</label>
          <input id="d-spec" type="text" placeholder="e.g. Orthodontics" />
          <button class="btn btn-primary" style="margin-top:14px;" type="submit">Add doctor</button>
        </form>
      </div>
      <div class="card">
        <div style="padding:14px 14px 4px;"><h3 style="margin:0; font-size:14.5px;">Doctors (${DATA.doctors.length})</h3></div>
        ${DATA.doctors.map(d=>`
          <div class="tag-row">
            <span class="name">${escapeHtml(d.name)}<br><span class="muted" style="font-weight:400;">${escapeHtml(d.specialty||'')}</span></span>
            <button class="btn btn-danger btn-sm" data-deldoc="${d.id}">Remove</button>
          </div>
        `).join('') || `<div class="empty">No doctors yet.</div>`}
      </div>
    </div>
  `;
  body.querySelector('#addDocForm').addEventListener('submit', async (e)=>{
    e.preventDefault();
    DATA.doctors.push({ id:cryptoId(), name: body.querySelector('#d-name').value.trim(), specialty: body.querySelector('#d-spec').value.trim() });
    await saveData(true);
    showToast('Doctor added');
    renderAdminDoctors();
  });
  body.querySelectorAll('[data-deldoc]').forEach(el=>{
    el.addEventListener('click', async ()=>{
      const id = el.dataset.deldoc;
      const linkedAssistants = DATA.assistants.filter(a=>a.doctorId===id).length;
      const linkedComplaints = DATA.complaints.filter(c=>c.doctorId===id).length;
      if(linkedAssistants || linkedComplaints){
        if(!confirm(`This doctor has ${linkedAssistants} assistant account(s) and ${linkedComplaints} entries linked. Remove anyway? Linked assistants will lose doctor access and entries will remain but show as unassigned.`)) return;
      }
      DATA.doctors = DATA.doctors.filter(d=>d.id!==id);
      await saveData(true);
      showToast('Doctor removed');
      renderAdminDoctors();
    });
  });
}

function renderAdminStaff(){
  const body = document.getElementById('admin-body');
  body.innerHTML = `
    <div class="grid2">
      <div class="card formcard">
        <h3>Add a doctor assistant account</h3>
        ${DATA.doctors.length===0 ? `<p class="hint">Add a doctor first, then create their assistant's account here.</p>` : `
        <form id="addAssistantForm">
          <label for="as-name">Assistant name</label>
          <input id="as-name" type="text" required />
          <label for="as-doctor">Linked doctor</label>
          <select id="as-doctor" required>${DATA.doctors.map(d=>`<option value="${d.id}">${escapeHtml(d.name)}</option>`).join('')}</select>
          <label for="as-pin">Access code (PIN)</label>
          <input id="as-pin" type="text" placeholder="e.g. 5521" required />
          <button class="btn btn-primary" style="margin-top:14px;" type="submit">Create account</button>
        </form>`}
      </div>
      <div class="card">
        <div style="padding:14px 14px 4px;"><h3 style="margin:0; font-size:14.5px;">Assistant accounts (${DATA.assistants.length})</h3></div>
        ${DATA.assistants.map(a=>`
          <div class="tag-row">
            <span class="name">${escapeHtml(a.name)}<br><span class="muted" style="font-weight:400;">${escapeHtml(doctorName(a.doctorId))} · code ${escapeHtml(a.pin)}</span></span>
            <button class="btn btn-danger btn-sm" data-delas="${a.id}">Remove</button>
          </div>
        `).join('') || `<div class="empty">No assistant accounts yet.</div>`}
      </div>
    </div>

    <div class="card formcard" style="margin-top:16px;">
      <h3>Shared access codes</h3>
      <div class="formrow">
        <div><label for="rec-pin-edit">Reception access code</label><input id="rec-pin-edit" type="text" value="${escapeHtml(DATA.receptionPin)}" /></div>
        <div><label for="adm-pin-edit">Community Manager access code</label><input id="adm-pin-edit" type="text" value="${escapeHtml(DATA.adminPin)}" /></div>
      </div>
      <button class="btn btn-primary" id="savePins" style="margin-top:14px;">Save access codes</button>
      <p class="hint">Anyone with the reception code can log entries as reception staff; anyone with the admin code has full access. Share these only with trusted staff.</p>
    </div>
  `;

  const addForm = body.querySelector('#addAssistantForm');
  if(addForm){
    addForm.addEventListener('submit', async (e)=>{
      e.preventDefault();
      DATA.assistants.push({
        id: cryptoId(),
        name: body.querySelector('#as-name').value.trim(),
        doctorId: body.querySelector('#as-doctor').value,
        pin: body.querySelector('#as-pin').value.trim(),
      });
      await saveData(true);
      showToast('Assistant account created');
      renderAdminStaff();
    });
  }
  body.querySelectorAll('[data-delas]').forEach(el=>{
    el.addEventListener('click', async ()=>{
      if(!confirm('Remove this assistant account?')) return;
      DATA.assistants = DATA.assistants.filter(a=>a.id!==el.dataset.delas);
      await saveData(true);
      showToast('Account removed');
      renderAdminStaff();
    });
  });
  body.querySelector('#savePins').addEventListener('click', async ()=>{
    DATA.receptionPin = body.querySelector('#rec-pin-edit').value.trim() || DATA.receptionPin;
    DATA.adminPin = body.querySelector('#adm-pin-edit').value.trim() || DATA.adminPin;
    await saveData();
  });
}

/* ===================== Boot ===================== */
(async function boot(){
  app.innerHTML = `<div class="login-wrap"><p class="muted">Loading…</p></div>`;
  await loadData();
  render();

  // light polling so staff see each other's updates without a manual refresh
  setInterval(async ()=>{
    if(!SESSION) return;
    // don't disrupt an open comment box / assistant detail row mid-typing
    if(openRowId) return;
    try{
      const res = await fetch('/api/data');
      if(!res.ok) return;
      DATA = await res.json();
      render();
    }catch(e){ /* ignore transient errors, e.g. brief network blip */ }
  }, 15000);
})();
