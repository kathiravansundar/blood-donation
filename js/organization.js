/* organization.js – the hospital / blood bank dashboard */

document.addEventListener('DOMContentLoaded', async () => {
  const { esc, niceDate, statusBadge, bloodBadge, toast } = App;
  let me = await App.requireRole('org');

  const $ = (id) => document.getElementById(id);
  const showTab = App.setupTabs();
  document.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => showTab(b.dataset.go)));

  function drawHeader() {
    $('orgTitle').textContent = me.name;
    $('subline').innerHTML = `<span class="tag tag-ember">${esc(me.orgType)}</span> &nbsp;${esc(me.city)} · Licence ${esc(me.license)}`;
    $('navUser').textContent = me.name;
    $('avatar').textContent = App.initials(me.name);
    $('profileName').textContent = me.name;
    $('profileEmail').textContent = me.email;
  }

  /* ---------- My requests ---------- */
  async function drawRequests() {
    const list = await DB.myRequests();
    const open = list.filter((r) => r.status === 'Open');
    $('sOpen').textContent = open.length;
    $('sResp').textContent = open.reduce((n, r) => n + r.responderList.length, 0);

    $('requestRows').innerHTML = list.length
      ? list.map((r) => `
        <tr>
          <td>${bloodBadge(r.bloodGroup)}</td>
          <td><strong>${r.units}</strong></td>
          <td>${statusBadge(r.urgency)}</td>
          <td>${niceDate(r.neededBy)}</td>
          <td>${esc(r.patient) || '<span class="muted">–</span>'}</td>
          <td>${r.responderList.length
            ? r.responderList.map((d) => `<div class="small"><strong>${esc(d.name)}</strong> (${esc(d.bloodGroup)}) · ${esc(d.phone)}</div>`).join('')
            : '<span class="muted small">No one yet</span>'}</td>
          <td>${statusBadge(r.status)}</td>
          <td class="actions">${r.status === 'Open'
            ? `<button class="btn btn-sm btn-success" type="button" data-req="${r.id}" data-status="Fulfilled">Fulfilled</button>
               <button class="btn btn-sm btn-ghost" type="button" data-req="${r.id}" data-status="Closed">Close</button>`
            : `<button class="btn btn-sm btn-ghost" type="button" data-req="${r.id}" data-status="Open">Re-open</button>`}</td>
        </tr>`).join('')
      : '<tr><td colspan="8" class="empty">No requests yet. Click "Post blood request" to add one.</td></tr>';
  }

  /* ---------- Appointments at our centre ---------- */
  async function drawAppointments() {
    const list = await DB.appointmentsAtMyCentre();
    const upcoming = list.filter((d) => d.status === 'Booked');
    $('sAppt').textContent = upcoming.length;
    $('apptCount').textContent = upcoming.length;
    $('sDone').textContent = list.filter((d) => d.status === 'Completed').length;

    $('apptRows').innerHTML = list.length
      ? list.map((d) => `
        <tr>
          <td><strong>${niceDate(d.date)}</strong></td>
          <td>${esc(d.time)}</td>
          <td>${esc(d.donorName)}</td>
          <td>${bloodBadge(d.donorGroup)}</td>
          <td>${esc(d.donorPhone)}</td>
          <td class="small">${esc(d.notes) || '<span class="muted">–</span>'}</td>
          <td>${statusBadge(d.status)}</td>
          <td class="actions">${d.status === 'Booked'
            ? `<button class="btn btn-sm btn-success" type="button" data-appt="${d.id}" data-status="Completed">Donated</button>
               <button class="btn btn-sm btn-danger" type="button" data-appt="${d.id}" data-status="Cancelled">No-show</button>`
            : ''}</td>
        </tr>`).join('')
      : '<tr><td colspan="8" class="empty">No donors have booked at your centre yet.</td></tr>';
  }

  /* ---------- Post a request ---------- */
  App.fillSelect($('bloodGroup'), DB.BLOOD_GROUPS);
  $('neededBy').min = DB.today();
  $('neededBy').value = DB.addDays(DB.today(), 2);
  $('bloodGroup').addEventListener('change', () => {
    const g = $('bloodGroup').value;
    $('previewGroup').textContent = g || '–';
    $('previewList').innerHTML = g
      ? DB.CAN_RECEIVE[g].map((x) => `<span class="tag tag-ember">${x}</span>`).join('')
      : '<span class="muted small">Choose a blood group.</span>';
  });

  $('requestForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const v = Validate.form(e.target, {
      bloodGroup: [Validate.required],
      units: [Validate.required, Validate.units],
      neededBy: [Validate.required, Validate.notPast],
    });
    if (!v) return;
    try {
      await DB.createRequest(v);
      e.target.reset();
      $('neededBy').value = DB.addDays(DB.today(), 2);
      toast('Request posted. Matching donors can see it now.');
      await drawRequests();
      showTab('requests');
    } catch (err) { toast(err.message, 'error'); }
  });

  /* ---------- Find donors ---------- */
  App.fillSelect($('searchGroup'), DB.BLOOD_GROUPS, 'Patient needs (any group)');
  async function search() {
    const v = Validate.values($('searchForm'));
    const list = await DB.findDonors(v);
    $('searchNote').textContent = v.bloodGroup
      ? `${list.length} donor(s) whose blood can be given to a ${v.bloodGroup} patient${v.city ? ' in ' + v.city : ''}.`
      : `${list.length} active donor(s)${v.city ? ' in ' + v.city : ''}.`;
    $('donorRows').innerHTML = list.length
      ? list.map((d) => `<tr><td><strong>${esc(d.name)}</strong></td><td>${bloodBadge(d.bloodGroup)}</td><td>${esc(d.city)}</td><td>${esc(d.age)}</td><td>${esc(d.phone)}</td></tr>`).join('')
      : '<tr><td colspan="5" class="empty">No donors found. Try another city.</td></tr>';
  }
  $('searchForm').addEventListener('submit', (e) => { e.preventDefault(); search(); });

  /* ---------- Buttons inside tables ---------- */
  document.addEventListener('click', async (e) => {
    const req = e.target.closest('[data-req]');
    const appt = e.target.closest('[data-appt]');
    try {
      if (req) {
        await DB.setRequestStatus(req.dataset.req, req.dataset.status);
        toast(`Request marked ${req.dataset.status.toLowerCase()}.`);
        await drawRequests();
      }
      if (appt) {
        await DB.setDonationStatus(appt.dataset.appt, appt.dataset.status);
        toast(appt.dataset.status === 'Completed' ? 'Donation recorded. Thank the donor!' : 'Marked as no-show.');
        await drawAppointments();
      }
    } catch (err) { toast(err.message, 'error'); }
  });

  /* ---------- Profile ---------- */
  const f = $('profileForm');
  f.name.value = me.name; f.orgType.value = me.orgType; f.license.value = me.license;
  f.address.value = me.address || ''; f.phone.value = me.phone; f.city.value = me.city;
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const v = Validate.form(f, {
      name: [Validate.required, Validate.orgName],
      license: [Validate.required],
      address: [Validate.required],
      phone: [Validate.required, Validate.phone],
      city: [Validate.required],
    });
    if (!v) return;
    me = await DB.updateProfile(v);
    drawHeader();
    toast('Profile saved.');
  });
  App.setupPasswordForm($('passwordForm'));

  drawHeader();
  drawRequests();
  drawAppointments();
  search();
});
