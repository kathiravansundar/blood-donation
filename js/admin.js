/* admin.js – the admin panel */

document.addEventListener('DOMContentLoaded', async () => {
  const { esc, niceDate, statusBadge, bloodBadge, toast } = App;
  const me = await App.requireRole('admin');

  const $ = (id) => document.getElementById(id);
  $('navUser').textContent = me.name;
  const showTab = App.setupTabs();
  document.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => showTab(b.dataset.go)));

  /* ---------- Numbers + chart ---------- */
  async function drawOverview() {
    const s = await DB.adminOverview();
    $('sDonors').textContent = s.donors;
    $('sOrgs').textContent = s.organizations;
    $('sPending').textContent = s.pendingOrgs;
    $('pendingCount').textContent = s.pendingOrgs;
    $('sDonations').textContent = s.donations;
    $('sCompleted').textContent = s.completed;
    $('sOpen').textContent = s.openRequests;

    const most = Math.max(1, ...Object.values(s.byGroup));
    $('bars').innerHTML = DB.BLOOD_GROUPS.map((g) => `
      <div class="bar"><b>${g}</b><span class="bar-track"><span class="bar-fill" data-width="${(s.byGroup[g] / most) * 100}"></span></span><span>${s.byGroup[g]}</span></div>
    `).join('');
    // Grow the bars after they are drawn
    requestAnimationFrame(() => document.querySelectorAll('.bar-fill').forEach((el) => { el.style.width = el.dataset.width + '%'; }));
  }

  /* ---------- Organizations waiting for approval ---------- */
  let users = [];
  async function loadUsers() {
    users = await DB.allUsers();
    const pending = users.filter((u) => u.role === 'org' && u.status === 'pending');
    $('pendingList').innerHTML = pending.length
      ? pending.map((u) => `
        <div class="card request-card">
          <div class="row" style="justify-content:space-between"><span class="tag tag-ember">${esc(u.orgType)}</span>${statusBadge(u.status)}</div>
          <h3 style="margin:4px 0 0">${esc(u.name)}</h3>
          <p>Licence: <strong>${esc(u.license)}</strong></p>
          <p>${App.icon('map')} ${esc(u.address || '')}, ${esc(u.city)}</p>
          <p>${App.icon('phone')} ${esc(u.phone)} · ${esc(u.email)}</p>
          <p class="small muted">Registered ${niceDate(u.createdAt)}</p>
          <div class="actions">
            <button class="btn btn-sm btn-success" type="button" data-user="${u.id}" data-status="active">Approve</button>
            <button class="btn btn-sm btn-danger" type="button" data-user="${u.id}" data-status="rejected">Reject</button>
          </div>
        </div>`).join('')
      : '<div class="card empty span-all">No organizations are waiting. All caught up!</div>';
    drawUsers();
  }

  /* ---------- All users table (with search and filters) ---------- */
  function drawUsers() {
    const q = $('userSearch').value.trim().toLowerCase();
    const role = $('userRole').value;
    const status = $('userStatus').value;
    const list = users.filter((u) =>
      (!role || u.role === role) &&
      (!status || u.status === status) &&
      (!q || [u.name, u.email, u.city].join(' ').toLowerCase().includes(q)));

    $('userRows').innerHTML = list.length
      ? list.map((u) => `
        <tr>
          <td><strong>${esc(u.name)}</strong></td>
          <td>${u.role === 'org' ? '<span class="tag tag-ember">Organization</span>' : '<span class="tag">Donor</span>'}</td>
          <td>${esc(u.email)}</td>
          <td>${esc(u.phone)}</td>
          <td>${esc(u.city)}</td>
          <td>${u.role === 'donor' ? bloodBadge(u.bloodGroup) : esc(u.orgType)}</td>
          <td class="small">${niceDate(u.createdAt)}</td>
          <td>${statusBadge(u.status)}</td>
          <td class="actions">
            ${u.status === 'active'
              ? `<button class="btn btn-sm btn-ghost" type="button" data-user="${u.id}" data-status="blocked">Block</button>`
              : `<button class="btn btn-sm btn-success" type="button" data-user="${u.id}" data-status="active">${u.status === 'pending' ? 'Approve' : 'Activate'}</button>`}
            <button class="btn btn-sm btn-danger" type="button" data-delete="${u.id}" data-name="${esc(u.name)}">Delete</button>
          </td>
        </tr>`).join('')
      : '<tr><td colspan="9" class="empty">No accounts match.</td></tr>';
  }
  ['userSearch', 'userRole', 'userStatus'].forEach((id) => $(id).addEventListener('input', drawUsers));

  /* ---------- Donations ---------- */
  async function drawDonations() {
    const filter = $('donationFilter').value;
    const list = (await DB.allDonations()).filter((d) => !filter || d.status === filter);
    $('donationRows').innerHTML = list.length
      ? list.map((d) => `
        <tr>
          <td><strong>${niceDate(d.date)}</strong></td>
          <td>${esc(d.time)}</td>
          <td>${esc(d.donorName)}</td>
          <td>${bloodBadge(d.donorGroup)}</td>
          <td>${esc(d.venueName)}</td>
          <td>${statusBadge(d.status)}</td>
          <td class="actions">${d.status === 'Booked'
            ? `<button class="btn btn-sm btn-success" type="button" data-donation="${d.id}" data-status="Completed">Completed</button>
               <button class="btn btn-sm btn-danger" type="button" data-donation="${d.id}" data-status="Cancelled">Cancel</button>`
            : ''}</td>
        </tr>`).join('')
      : '<tr><td colspan="7" class="empty">No donations.</td></tr>';
  }
  $('donationFilter').addEventListener('change', drawDonations);

  /* ---------- Requests ---------- */
  async function drawRequests() {
    const list = await DB.allRequests();
    const open = list.filter((r) => r.status === 'Open');
    $('latestRequests').innerHTML = open.length
      ? open.slice(0, 5).map((r) => `
        <div class="row gap" style="padding:10px 0;border-bottom:1px solid var(--border)">
          ${bloodBadge(r.bloodGroup)}<span><strong style="color:var(--heading)">${esc(r.orgName)}</strong><br><span class="muted small">${r.units} unit(s) · by ${niceDate(r.neededBy)}</span></span>
          <span class="push">${statusBadge(r.urgency)}</span>
        </div>`).join('')
      : '<div class="empty">No open requests.</div>';

    $('requestRows').innerHTML = list.length
      ? list.map((r) => `
        <tr>
          <td>${bloodBadge(r.bloodGroup)}</td>
          <td><strong>${r.units}</strong></td>
          <td>${esc(r.orgName)}</td>
          <td>${esc(r.orgCity)}</td>
          <td>${statusBadge(r.urgency)}</td>
          <td>${niceDate(r.neededBy)}</td>
          <td>${r.responders.length}</td>
          <td>${statusBadge(r.status)}</td>
          <td>${r.status === 'Open' ? `<button class="btn btn-sm btn-ghost" type="button" data-req="${r.id}">Close</button>` : ''}</td>
        </tr>`).join('')
      : '<tr><td colspan="9" class="empty">No requests.</td></tr>';
  }

  const redrawAll = async () => { await drawOverview(); await loadUsers(); await drawDonations(); await drawRequests(); };

  /* ---------- Buttons ---------- */
  document.addEventListener('click', async (e) => {
    const userBtn = e.target.closest('[data-user]');
    const delBtn = e.target.closest('[data-delete]');
    const donBtn = e.target.closest('[data-donation]');
    const reqBtn = e.target.closest('[data-req]');
    try {
      if (userBtn) {
        await DB.setUserStatus(userBtn.dataset.user, userBtn.dataset.status);
        const words = { active: 'approved / activated', blocked: 'blocked', rejected: 'rejected' };
        toast(`Account ${words[userBtn.dataset.status]}.`);
        await redrawAll();
      }
      if (delBtn && confirm(`Delete ${delBtn.dataset.name}? Their bookings and requests will be removed too.`)) {
        await DB.deleteUser(delBtn.dataset.delete);
        toast('Account deleted.');
        await redrawAll();
      }
      if (donBtn) {
        await DB.setDonationStatus(donBtn.dataset.donation, donBtn.dataset.status);
        toast(`Donation marked ${donBtn.dataset.status.toLowerCase()}.`);
        await redrawAll();
      }
      if (reqBtn) {
        await DB.setRequestStatus(reqBtn.dataset.req, 'Closed');
        toast('Request closed.');
        await redrawAll();
      }
    } catch (err) { toast(err.message, 'error'); }
  });

  $('resetBtn').addEventListener('click', async () => {
    if (!confirm('Put back the original sample data? Everything added since will be lost, and you will be logged out.')) return;
    await DB.resetDemo();
    location.href = 'login.html?role=admin';
  });

  redrawAll();
});
