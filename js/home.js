/* home.js – the interactive parts of the home page */

document.addEventListener('DOMContentLoaded', async () => {
  const { esc, niceDate, bloodBadge, statusBadge } = App;

  /* ---------- Numbers (from the data) ---------- */
  const stats = await DB.publicStats();
  document.getElementById('statDonors').dataset.count = stats.donors;
  document.getElementById('statOrgs').dataset.count = stats.organizations;
  document.getElementById('statDonations').dataset.count = stats.donations;
  document.getElementById('heroBadge').textContent = `${stats.openRequests} hospital request${stats.openRequests === 1 ? '' : 's'} open right now`;

  /* ---------- Live requests (cards) ---------- */
  const requests = await DB.latestRequests(4);

  document.getElementById('requestCards').innerHTML = requests.length
    ? requests.map((r, i) => `
      <div class="card request-card tilt reveal in-view" style="animation-delay:${i * 90}ms">
        <div class="row" style="justify-content:space-between">${bloodBadge(r.bloodGroup)}${statusBadge(r.urgency)}</div>
        <h3 style="margin:6px 0 0">${esc(r.orgName)}</h3>
        <p><i data-icon="map"></i> ${esc(r.orgCity)}</p>
        <p>${r.units} unit${r.units > 1 ? 's' : ''} needed by <strong>${niceDate(r.neededBy)}</strong></p>
        <a class="btn btn-sm btn-ghost" href="login.html?role=donor">I can help <i data-icon="arrow"></i></a>
      </div>`).join('')
    : '<p class="muted">No open requests right now. That is good news!</p>';
  App.drawIcons(document.getElementById('requestCards'));

  /* ---------- Blood group checker ---------- */
  const picker = document.getElementById('groupPicker');
  picker.innerHTML = DB.BLOOD_GROUPS.map((g) => `<button type="button" data-group="${g}">${g}</button>`).join('');
  const showGroup = (g) => {
    picker.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.group === g));
    document.getElementById('giveTo').innerHTML = DB.CAN_GIVE[g].map((x) => `<span class="tag tag-ember">${x}</span>`).join('');
    document.getElementById('receiveFrom').innerHTML = DB.CAN_RECEIVE[g].map((x) => `<span class="tag">${x}</span>`).join('');
  };
  picker.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) showGroup(b.dataset.group); });
  showGroup('O+');

  /* ---------- Eligibility checker ---------- */
  document.getElementById('eligibilityForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = Validate.values(e.target);
    const problems = [];
    const age = Number(v.age), weight = Number(v.weight);
    if (!v.age || !v.weight) problems.push('Please enter your age and weight.');
    else {
      if (age < 18) problems.push('You must be at least 18 years old.');
      if (age > 65) problems.push('Donors must be 65 or younger.');
      if (weight < 45) problems.push('You must weigh at least 45 kg.');
    }
    if (v.last) {
      const next = DB.addDays(v.last, DB.GAP_DAYS);
      if (next > DB.today()) problems.push(`You can donate again from ${niceDate(next)}.`);
    }
    if (!v.healthy) problems.push('Please donate only when you feel completely healthy.');
    if (!v.noTattoo) problems.push('Please wait 6 months after a tattoo or piercing.');

    document.getElementById('eligibilityResult').innerHTML = problems.length
      ? `<div class="alert alert-warn check-result"><strong>Not yet.</strong><br>${problems.map(esc).join('<br>')}</div>`
      : `<div class="alert alert-success check-result"><strong>Great news, you can donate!</strong><br><a class="link" href="register.html">Register now</a> and book your first slot.</div>`;
  });
});
