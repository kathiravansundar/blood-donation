/* ============================================================
   store.js – the ONLY file that reads or saves data.

   Right now (front end only) everything is saved in the
   browser with localStorage, so the site works without any
   server or database.

   Later, when the PHP + SQLite backend is ready, you only
   change the inside of these functions to call PHP, e.g.

     async login(email, password, role) {
       const res = await fetch('api/auth.php?action=login', {
         method: 'POST', body: JSON.stringify({ email, password, role })
       });
       return res.json();
     }

   Every page already uses "await DB.something()", so no page
   code has to change.
   ============================================================ */

const DB = (() => {
  const DATA_KEY = 'lifeline-data-v1';
  const SESSION_KEY = 'lifeline-session';

  const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

  // Who each blood group can GIVE to
  const CAN_GIVE = {
    'O-': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
    'O+': ['O+', 'A+', 'B+', 'AB+'],
    'A-': ['A-', 'A+', 'AB-', 'AB+'],
    'A+': ['A+', 'AB+'],
    'B-': ['B-', 'B+', 'AB-', 'AB+'],
    'B+': ['B+', 'AB+'],
    'AB-': ['AB-', 'AB+'],
    'AB+': ['AB+'],
  };
  // Who each blood group can RECEIVE from (worked out from CAN_GIVE)
  const CAN_RECEIVE = {};
  BLOOD_GROUPS.forEach((g) => {
    CAN_RECEIVE[g] = BLOOD_GROUPS.filter((d) => CAN_GIVE[d].includes(g));
  });

  const GAP_DAYS = 90; // days a donor must wait between two donations

  /* ---------- small helpers ---------- */
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  // Dates are kept as 'YYYY-MM-DD' text in the user's own time zone
  const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const today = () => ymd(new Date());
  const addDays = (dateStr, n) => {
    const d = new Date(dateStr + 'T00:00:00');
    d.setDate(d.getDate() + n);
    return ymd(d);
  };
  const daysBetween = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 86400000);
  const fail = (message) => { throw new Error(message); };
  // Never send the password back to the page
  const safeUser = (u) => { if (!u) return null; const { password, ...rest } = u; return rest; };

  /* ---------- sample data (shown the first time the site opens) ---------- */
  function sampleData() {
    const t = today();
    const users = [
      { id: 'admin1', role: 'admin', name: 'Site Admin', email: 'admin@lifeline.com', password: 'admin123', phone: '9000000001', city: 'Chennai', status: 'active', createdAt: addDays(t, -120) },

      { id: 'org1', role: 'org', name: 'City General Hospital', orgType: 'Hospital', license: 'TN-HOS-2041', email: 'hospital@lifeline.com', password: 'org123', phone: '9000000002', city: 'Chennai', address: 'Anna Salai, Chennai', status: 'active', createdAt: addDays(t, -100) },
      { id: 'org2', role: 'org', name: 'Red Cross Blood Bank', orgType: 'Blood bank', license: 'TN-BB-1180', email: 'redcross@lifeline.com', password: 'org123', phone: '9000000003', city: 'Salem', address: 'Omalur Road, Salem', status: 'active', createdAt: addDays(t, -90) },
      { id: 'org3', role: 'org', name: 'Hope Care Clinic', orgType: 'Clinic', license: 'TN-CL-7731', email: 'hopecare@lifeline.com', password: 'org123', phone: '9000000004', city: 'Coimbatore', address: 'RS Puram, Coimbatore', status: 'pending', createdAt: addDays(t, -2) },

      { id: 'don1', role: 'donor', name: 'Arun Kumar', email: 'donor@lifeline.com', password: 'donor123', phone: '9876543210', city: 'Chennai', bloodGroup: 'O+', age: 24, weight: 68, gender: 'Male', status: 'active', createdAt: addDays(t, -80) },
      { id: 'don2', role: 'donor', name: 'Priya Ramesh', email: 'priya@lifeline.com', password: 'donor123', phone: '9876500011', city: 'Chennai', bloodGroup: 'A+', age: 29, weight: 56, gender: 'Female', status: 'active', createdAt: addDays(t, -70) },
      { id: 'don3', role: 'donor', name: 'Mohamed Irfan', email: 'irfan@lifeline.com', password: 'donor123', phone: '9876500022', city: 'Salem', bloodGroup: 'B+', age: 33, weight: 74, gender: 'Male', status: 'active', createdAt: addDays(t, -60) },
      { id: 'don4', role: 'donor', name: 'Divya S', email: 'divya@lifeline.com', password: 'donor123', phone: '9876500033', city: 'Coimbatore', bloodGroup: 'O-', age: 22, weight: 52, gender: 'Female', status: 'active', createdAt: addDays(t, -50) },
      { id: 'don5', role: 'donor', name: 'Karthik Raja', email: 'karthik@lifeline.com', password: 'donor123', phone: '9876500044', city: 'Salem', bloodGroup: 'AB+', age: 41, weight: 81, gender: 'Male', status: 'active', createdAt: addDays(t, -40) },
      { id: 'don6', role: 'donor', name: 'Lakshmi N', email: 'lakshmi@lifeline.com', password: 'donor123', phone: '9876500055', city: 'Chennai', bloodGroup: 'A-', age: 36, weight: 60, gender: 'Female', status: 'blocked', createdAt: addDays(t, -30) },
    ];
    const donations = [
      { id: 'd1', donorId: 'don1', venueId: 'org1', date: addDays(t, -150), time: '10:00', status: 'Completed', notes: '', createdAt: addDays(t, -155) },
      { id: 'd2', donorId: 'don2', venueId: 'org1', date: addDays(t, 3), time: '11:30', status: 'Booked', notes: '', createdAt: addDays(t, -1) },
      { id: 'd3', donorId: 'don3', venueId: 'org2', date: addDays(t, -20), time: '09:00', status: 'Completed', notes: '', createdAt: addDays(t, -25) },
      { id: 'd4', donorId: 'don4', venueId: 'org2', date: addDays(t, 5), time: '15:00', status: 'Booked', notes: 'First time donor', createdAt: addDays(t, -1) },
      { id: 'd5', donorId: 'don5', venueId: 'org1', date: addDays(t, -8), time: '12:00', status: 'Cancelled', notes: '', createdAt: addDays(t, -12) },
    ];
    const requests = [
      { id: 'r1', orgId: 'org1', bloodGroup: 'O+', units: 3, urgency: 'Critical', patient: 'Accident case, ICU', neededBy: addDays(t, 1), status: 'Open', responders: [], createdAt: t },
      { id: 'r2', orgId: 'org2', bloodGroup: 'B+', units: 2, urgency: 'Urgent', patient: 'Surgery – Ward 4', neededBy: addDays(t, 3), status: 'Open', responders: ['don3'], createdAt: addDays(t, -1) },
      { id: 'r3', orgId: 'org1', bloodGroup: 'AB+', units: 1, urgency: 'Normal', patient: 'Planned operation', neededBy: addDays(t, 7), status: 'Open', responders: [], createdAt: addDays(t, -2) },
      { id: 'r4', orgId: 'org2', bloodGroup: 'A+', units: 2, urgency: 'Normal', patient: 'Thalassemia patient', neededBy: addDays(t, -3), status: 'Fulfilled', responders: ['don2'], createdAt: addDays(t, -9) },
    ];
    return { users, donations, requests };
  }

  /* ---------- reading and saving ---------- */
  function load() {
    const saved = localStorage.getItem(DATA_KEY);
    if (saved) return JSON.parse(saved);
    const fresh = sampleData();
    save(fresh);
    return fresh;
  }
  function save(data) { localStorage.setItem(DATA_KEY, JSON.stringify(data)); }

  function sessionUser(data) {
    const id = localStorage.getItem(SESSION_KEY);
    return id ? data.users.find((u) => u.id === id) || null : null;
  }
  function mustBe(role) {
    const data = load();
    const me = sessionUser(data);
    if (!me) fail('Please log in first.');
    if (role && me.role !== role) fail('You do not have permission to do that.');
    return { data, me };
  }

  // Add the donor / venue / organization names onto records, for showing in tables
  function withNames(data, list) {
    const byId = Object.fromEntries(data.users.map((u) => [u.id, u]));
    return list.map((r) => ({
      ...r,
      donorName: r.donorId ? byId[r.donorId]?.name : undefined,
      donorGroup: r.donorId ? byId[r.donorId]?.bloodGroup : undefined,
      donorPhone: r.donorId ? byId[r.donorId]?.phone : undefined,
      venueName: r.venueId ? byId[r.venueId]?.name : undefined,
      venueCity: r.venueId ? byId[r.venueId]?.city : undefined,
      orgName: r.orgId ? byId[r.orgId]?.name : undefined,
      orgCity: r.orgId ? byId[r.orgId]?.city : undefined,
      orgPhone: r.orgId ? byId[r.orgId]?.phone : undefined,
    }));
  }
  const newestFirst = (a, b) => (b.createdAt || '').localeCompare(a.createdAt || '');

  /* ============================================================
     ACCOUNTS (later: api/auth.php)
     ============================================================ */
  async function login(email, password, role) {
    const data = load();
    const user = data.users.find((u) => u.email.toLowerCase() === String(email).trim().toLowerCase());
    if (!user || user.password !== password) fail('Wrong email or password.');
    if (user.role !== role) fail(`This account is not a${role === 'admin' ? 'n admin' : role === 'org' ? 'n organization' : ' donor'} account. Pick the right tab above.`);
    if (user.status === 'pending') fail('Your organization is waiting for admin approval. Please try again later.');
    if (user.status === 'rejected') fail('Your organization registration was not approved. Please contact the admin.');
    if (user.status === 'blocked') fail('This account has been blocked. Please contact the admin.');
    if (user.status !== 'active') fail('This account cannot log in right now.');
    localStorage.setItem(SESSION_KEY, user.id);
    return safeUser(user);
  }

  async function logout() { localStorage.removeItem(SESSION_KEY); }

  async function me() { return safeUser(sessionUser(load())); }

  async function register(form) {
    const data = load();
    if (data.users.some((u) => u.email.toLowerCase() === form.email.toLowerCase())) fail('An account with this email already exists.');
    if (!['donor', 'org'].includes(form.role)) fail('Please choose Donor or Organization.');
    const user = {
      ...form,
      id: newId(),
      email: form.email.toLowerCase(),
      status: form.role === 'org' ? 'pending' : 'active', // organizations wait for the admin
      createdAt: today(),
    };
    data.users.push(user);
    save(data);
    if (user.role === 'donor') localStorage.setItem(SESSION_KEY, user.id); // donors are logged in straight away
    return safeUser(user);
  }

  async function updateProfile(changes) {
    const { data, me } = mustBe();
    ['id', 'role', 'status', 'email', 'password', 'createdAt'].forEach((k) => delete changes[k]);
    Object.assign(me, changes);
    save(data);
    return safeUser(me);
  }

  async function changePassword(oldPassword, newPassword) {
    const { data, me } = mustBe();
    if (me.password !== oldPassword) fail('Your current password is not correct.');
    me.password = newPassword;
    save(data);
  }

  /* ============================================================
     PUBLIC (home page)
     ============================================================ */
  async function venues() {
    return load().users.filter((u) => u.role === 'org' && u.status === 'active').map((u) => ({ id: u.id, name: u.name, city: u.city, address: u.address }));
  }

  async function publicStats() {
    const data = load();
    return {
      donors: data.users.filter((u) => u.role === 'donor' && u.status === 'active').length,
      organizations: data.users.filter((u) => u.role === 'org' && u.status === 'active').length,
      donations: data.donations.filter((d) => d.status === 'Completed').length,
      openRequests: data.requests.filter((r) => r.status === 'Open').length,
    };
  }

  async function latestRequests(limit = 4) {
    const data = load();
    return withNames(data, data.requests.filter((r) => r.status === 'Open').sort(newestFirst)).slice(0, limit);
  }

  /* ============================================================
     DONOR (later: api/donations.php)
     ============================================================ */
  async function myDonations() {
    const { data, me } = mustBe('donor');
    return withNames(data, data.donations.filter((d) => d.donorId === me.id).sort((a, b) => b.date.localeCompare(a.date)));
  }

  // When the donor is allowed to donate next (null = any time)
  async function nextEligibleDate() {
    const { data, me } = mustBe('donor');
    const done = data.donations.filter((d) => d.donorId === me.id && d.status === 'Completed').map((d) => d.date).sort();
    if (!done.length) return null;
    const next = addDays(done[done.length - 1], GAP_DAYS);
    return next > today() ? next : null;
  }

  async function bookDonation({ venueId, date, time, notes }) {
    const { data, me } = mustBe('donor');
    if (!data.users.some((u) => u.id === venueId && u.role === 'org' && u.status === 'active')) fail('Please choose a donation centre from the list.');
    if (!date || date < today()) fail('Please choose today or a future date.');
    if (!time || time < '08:00' || time > '18:00') fail('Donation time must be between 08:00 and 18:00.');
    if (data.donations.some((d) => d.donorId === me.id && d.status === 'Booked')) fail('You already have a booked donation. Cancel it first to book a new one.');
    const last = data.donations.filter((d) => d.donorId === me.id && d.status === 'Completed').map((d) => d.date).sort().pop();
    if (last && daysBetween(last, date) < GAP_DAYS) fail(`You must wait ${GAP_DAYS} days after your last donation (${last}). Choose a date on or after ${addDays(last, GAP_DAYS)}.`);
    const donation = { id: newId(), donorId: me.id, venueId, date, time, notes: notes || '', status: 'Booked', createdAt: today() };
    data.donations.push(donation);
    save(data);
    return donation;
  }

  async function cancelDonation(id) {
    const { data, me } = mustBe('donor');
    const d = data.donations.find((x) => x.id === id && x.donorId === me.id);
    if (!d) fail('Booking not found.');
    if (d.status !== 'Booked') fail('Only booked donations can be cancelled.');
    d.status = 'Cancelled';
    save(data);
  }

  // Open requests this donor's blood can help
  async function requestsForMe() {
    const { data, me } = mustBe('donor');
    const helps = CAN_GIVE[me.bloodGroup] || [];
    return withNames(data, data.requests.filter((r) => r.status === 'Open' && helps.includes(r.bloodGroup)).sort(newestFirst))
      .map((r) => ({ ...r, iResponded: r.responders.includes(me.id) }));
  }

  async function respondToRequest(id) {
    const { data, me } = mustBe('donor');
    const r = data.requests.find((x) => x.id === id);
    if (!r || r.status !== 'Open') fail('This request is no longer open.');
    if (!r.responders.includes(me.id)) r.responders.push(me.id);
    save(data);
  }

  /* ============================================================
     ORGANIZATION (later: api/requests.php)
     ============================================================ */
  async function myRequests() {
    const { data, me } = mustBe('org');
    const byId = Object.fromEntries(data.users.map((u) => [u.id, u]));
    return data.requests.filter((r) => r.orgId === me.id).sort(newestFirst).map((r) => ({
      ...r,
      responderList: r.responders.map((id) => byId[id]).filter(Boolean).map(safeUser),
    }));
  }

  async function createRequest({ bloodGroup, units, urgency, patient, neededBy }) {
    const { data, me } = mustBe('org');
    if (!BLOOD_GROUPS.includes(bloodGroup)) fail('Please choose a blood group.');
    units = Number(units);
    if (!(units >= 1 && units <= 20)) fail('Units must be between 1 and 20.');
    if (!neededBy || neededBy < today()) fail('"Needed by" must be today or later.');
    const r = { id: newId(), orgId: me.id, bloodGroup, units, urgency, patient: patient || '', neededBy, status: 'Open', responders: [], createdAt: today() };
    data.requests.push(r);
    save(data);
    return r;
  }

  async function setRequestStatus(id, status) {
    const { data, me } = mustBe();
    const r = data.requests.find((x) => x.id === id);
    if (!r) fail('Request not found.');
    if (me.role !== 'admin' && r.orgId !== me.id) fail('You can only change your own requests.');
    r.status = status;
    save(data);
  }

  // Bookings made at this organization's centre
  async function appointmentsAtMyCentre() {
    const { data, me } = mustBe('org');
    return withNames(data, data.donations.filter((d) => d.venueId === me.id).sort((a, b) => b.date.localeCompare(a.date)));
  }

  async function setDonationStatus(id, status) {
    const { data, me } = mustBe();
    const d = data.donations.find((x) => x.id === id);
    if (!d) fail('Donation not found.');
    if (me.role !== 'admin' && d.venueId !== me.id) fail('You can only update bookings at your own centre.');
    d.status = status;
    save(data);
  }

  async function findDonors({ bloodGroup, city }) {
    const data = load();
    mustBe('org');
    // Show donors whose blood can be given to the patient's group
    const okGroups = bloodGroup ? CAN_RECEIVE[bloodGroup] : BLOOD_GROUPS;
    return data.users
      .filter((u) => u.role === 'donor' && u.status === 'active' && okGroups.includes(u.bloodGroup))
      .filter((u) => !city || u.city.toLowerCase().includes(city.trim().toLowerCase()))
      .map(safeUser);
  }

  /* ============================================================
     ADMIN (later: api/admin.php)
     ============================================================ */
  async function adminOverview() {
    const { data } = mustBe('admin');
    const donors = data.users.filter((u) => u.role === 'donor');
    const byGroup = Object.fromEntries(BLOOD_GROUPS.map((g) => [g, donors.filter((d) => d.bloodGroup === g).length]));
    return {
      donors: donors.length,
      organizations: data.users.filter((u) => u.role === 'org' && u.status === 'active').length,
      pendingOrgs: data.users.filter((u) => u.role === 'org' && u.status === 'pending').length,
      donations: data.donations.length,
      completed: data.donations.filter((d) => d.status === 'Completed').length,
      openRequests: data.requests.filter((r) => r.status === 'Open').length,
      byGroup,
    };
  }

  async function allUsers() {
    const { data } = mustBe('admin');
    return data.users.filter((u) => u.role !== 'admin').sort(newestFirst).map(safeUser);
  }

  async function setUserStatus(id, status) {
    const { data } = mustBe('admin');
    const u = data.users.find((x) => x.id === id && x.role !== 'admin');
    if (!u) fail('User not found.');
    u.status = status;
    save(data);
  }

  async function deleteUser(id) {
    const { data } = mustBe('admin');
    data.users = data.users.filter((u) => u.id !== id || u.role === 'admin');
    data.donations = data.donations.filter((d) => d.donorId !== id && d.venueId !== id);
    data.requests = data.requests.filter((r) => r.orgId !== id);
    data.requests.forEach((r) => { r.responders = r.responders.filter((x) => x !== id); });
    save(data);
  }

  async function allDonations() {
    const { data } = mustBe('admin');
    return withNames(data, [...data.donations].sort((a, b) => b.date.localeCompare(a.date)));
  }

  async function allRequests() {
    const { data } = mustBe('admin');
    return withNames(data, [...data.requests].sort(newestFirst));
  }

  // Put the sample data back (useful before a demo)
  async function resetDemo() {
    save(sampleData());
    localStorage.removeItem(SESSION_KEY);
  }

  return {
    BLOOD_GROUPS, CAN_GIVE, CAN_RECEIVE, GAP_DAYS, today, addDays,
    login, logout, me, register, updateProfile, changePassword,
    venues, publicStats, latestRequests,
    myDonations, nextEligibleDate, bookDonation, cancelDonation, requestsForMe, respondToRequest,
    myRequests, createRequest, setRequestStatus, appointmentsAtMyCentre, setDonationStatus, findDonors,
    adminOverview, allUsers, setUserStatus, deleteUser, allDonations, allRequests, resetDemo,
  };
})();
