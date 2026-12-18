/* donor.js – the donor dashboard */

document.addEventListener('DOMContentLoaded', async () => {
  const { esc, niceDate, statusBadge, bloodBadge, toast } = App;
  let me = await App.requireRole('donor'); // sends you to login.html if you are not a donor

  const $ = (id) => document.getElementById(id);
  const showTab = App.setupTabs();
  document.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => showTab(b.dataset.go)));

  if (new URLSearchParams(location.search).get('welcome')) {
    $('welcome').className = 'alert alert-success';
    $('welcome').textContent = 'Welcome to LifeLine! Your donor account is ready. Book your first donation below.';
  }

  /* ---------- Header + profile ---------- */
  function drawHeader() {
    $('hello').textContent = `Hello, ${me.name.split(' ')[0]}`;
    $('subline').innerHTML = `${bloodBadge(me.bloodGroup)} &nbsp;${esc(me.city)} · ${esc(me.age)} years · ${esc(me.weight)} kg`;
    $('navUser').textContent = me.name;
    $('myGroup').textContent = me.bloodGroup;
    $('avatar').textContent = App.initials(me.name);
    $('profileName').textContent = me.name;
    $('profileEmail').textContent = me.email;
  }

  /* ---------- Numbers, upcoming booking, history ---------- */
  async function drawDonations() {
    const list = await DB.myDonations();
    const done = list.filter((d) => d.status === 'Completed');
    const booked = list.find((d) => d.status === 'Booked');
    const nextOk = await DB.nextEligibleDate();

    $('sDone').textContent = done.length;
    $('sLives').textContent = done.length * 3;
    $('sNext').textContent = booked ? niceDate(booked.date) : 'None';
    $('sNextWhere').textContent = booked ? `${booked.time} · ${booked.venueName}` : 'Book a slot any time';
    $('sEligible').textContent = nextOk ? niceDate(nextOk) : 'Now';

    $('upcoming').innerHTML = booked
      ? `<div class="request-card">
           <div class="row" style="justify-content:space-between"><strong style="font-size:1.3rem;color:var(--heading)">${niceDate(booked.date)}</strong>${statusBadge(booked.status)}</div>
           <p>${App.icon('clock')} ${esc(booked.time)} &nbsp; ${App.icon('map')} ${esc(booked.venueName)}, ${esc(booked.venueCity)}</p>
           ${booked.notes ? `<p class="small">Note: ${esc(booked.notes)}</p>` : ''}
           <div><button class="btn btn-sm btn-danger" type="button" data-cancel="${booked.id}">Cancel booking</button></div>
         </div>`
      : `<div class="empty">No booking yet.<br><br><button class="btn btn-sm btn-red" type="button" data-go-book>Book a donation</button></div>`;

    $('historyRows').innerHTML = list.length
      ? list.map((d) => `
        <tr>
          <td><strong>${niceDate(d.date)}</strong></td>
          <td>${esc(d.time)}</td>
          <td>${esc(d.venueName || 'Centre removed')}<br><span class="muted small">${esc(d.venueCity || '')}</span></td>
          <td>${statusBadge(d.status)}</td>
          <td>${d.status === 'Booked' ? `<button class="btn btn-sm btn-danger" type="button" data-cancel="${d.id}">Cancel</button>` : ''}</td>
        </tr>`).join('')
      : '<tr><td colspan="5" class="empty">You have not booked any donations yet.</td></tr>';

    // Warn on the booking form if the donor has to wait
    const msg = $('bookMessage');
    if (booked) { msg.className = 'alert alert-info'; msg.textContent = `You already have a booking on ${niceDate(booked.date)}. Cancel it first if you want a different slot.`; }
    else if (nextOk) { msg.className = 'alert alert-warn'; msg.textContent = `Your last donation was less than ${DB.GAP_DAYS} days ago. You can book from ${niceDate(nextOk)}.`; }
    else { msg.className = 'alert'; msg.textContent = ''; }
    $('date').min = nextOk || DB.today();
  }

  /* ---------- Matching requests ---------- */
  async function drawRequests() {
    const list = await DB.requestsForMe();
    $('reqCount').textContent = list.length;
    const card = (r) => `
      <div class="card request-card">
        <div class="row" style="justify-content:space-between">${bloodBadge(r.bloodGroup)}${statusBadge(r.urgency)}</div>
        <h3 style="margin:4px 0 0">${esc(r.orgName)}</h3>
        <p>${App.icon('map')} ${esc(r.orgCity)} &nbsp; ${App.icon('phone')} ${esc(r.orgPhone)}</p>
        <p>${r.units} unit${r.units > 1 ? 's' : ''} needed by <strong>${niceDate(r.neededBy)}</strong>${r.patient ? ` · ${esc(r.patient)}` : ''}</p>
        <div>${r.iResponded
          ? '<span class="status status-completed">You offered to help</span>'
          : `<button class="btn btn-sm btn-red" type="button" data-respond="${r.id}">I can donate</button>`}</div>
      </div>`;
    $('requestList').innerHTML = list.length ? list.map(card).join('') : '<p class="muted">No open requests for your blood group right now.</p>';
    $('overviewRequests').innerHTML = list.length
      ? list.slice(0, 3).map((r) => `
        <div class="row gap" style="padding:10px 0;border-bottom:1px solid var(--border)">
          ${bloodBadge(r.bloodGroup)}<span><strong style="color:var(--heading)">${esc(r.orgName)}</strong><br><span class="muted small">${r.units} unit(s) · by ${niceDate(r.neededBy)}</span></span>
          <span class="push">${statusBadge(r.urgency)}</span>
        </div>`).join('')
      : '<div class="empty">No urgent requests for your group.</div>';
  }

  /* ---------- Booking form ---------- */
  const venues = await DB.venues();
  App.fillSelect($('venueId'), venues.map((v) => ({ value: v.id, label: `${v.name} – ${v.city}` })), 'Choose a centre…');
  const slots = [];
  for (let h = 8; h <= 18; h++) { slots.push(`${String(h).padStart(2, '0')}:00`); if (h < 18) slots.push(`${String(h).padStart(2, '0')}:30`); }
  App.fillSelect($('time'), slots, 'Choose a time…');

  $('venueId').addEventListener('change', () => {
    const v = venues.find((x) => x.id === $('venueId').value);
    $('venueInfo').innerHTML = v ? `<strong style="color:var(--heading)">${esc(v.name)}</strong><br>${esc(v.address || '')}<br>${esc(v.city)}` : 'Choose a centre to see its address.';
  });

  $('bookForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const allTicked = (v, all) => (all.q1 && all.q2 && all.q3 && all.q4 ? '' : 'Please confirm all four health questions. If one is not true, please wait and book later.');
    const v = Validate.form(form, {
      venueId: [Validate.required],
      date: [Validate.required, Validate.notPast],
      time: [Validate.required, Validate.workingHours],
      q1: [allTicked],
    });
    if (!v) return;
    try {
      await DB.bookDonation(v);
      form.reset();
      $('venueInfo').textContent = 'Choose a centre to see its address.';
      toast('Booking confirmed! See you at the centre.');
      await drawDonations();
      showTab('overview');
    } catch (err) {
      $('bookMessage').className = 'alert alert-error';
      $('bookMessage').textContent = err.message;
    }
  });

  /* ---------- Buttons inside lists ---------- */
  document.addEventListener('click', async (e) => {
    const cancel = e.target.closest('[data-cancel]');
    const respond = e.target.closest('[data-respond]');
    if (e.target.closest('[data-go-book]')) showTab('book');
    try {
      if (cancel && confirm('Cancel this booking?')) {
        await DB.cancelDonation(cancel.dataset.cancel);
        toast('Booking cancelled.');
        await drawDonations();
      }
      if (respond) {
        await DB.respondToRequest(respond.dataset.respond);
        toast('Thank you! The hospital can now see your name and phone number.');
        await drawRequests();
      }
    } catch (err) { toast(err.message, 'error'); }
  });

  /* ---------- Profile ---------- */
  App.fillSelect($('pGroup'), DB.BLOOD_GROUPS);
  const fillProfile = () => {
    const f = $('profileForm');
    f.name.value = me.name; f.bloodGroup.value = me.bloodGroup; f.gender.value = me.gender || 'Male';
    f.age.value = me.age; f.weight.value = me.weight; f.phone.value = me.phone; f.city.value = me.city;
  };
  $('profileForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const v = Validate.form(e.target, {
      name: [Validate.required, Validate.name],
      bloodGroup: [Validate.required],
      age: [Validate.required, Validate.age],
      weight: [Validate.required, Validate.weight],
      phone: [Validate.required, Validate.phone],
      city: [Validate.required],
    });
    if (!v) return;
    me = await DB.updateProfile({ ...v, age: Number(v.age), weight: Number(v.weight) });
    drawHeader();
    drawRequests();
    toast('Profile saved.');
  });
  App.setupPasswordForm($('passwordForm'));

  drawHeader();
  fillProfile();
  drawDonations();
  drawRequests();
});
