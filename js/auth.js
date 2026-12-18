/* auth.js – login page and sign-up page */

document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(location.search);
  const ROLE_NAMES = { donor: 'Donor', org: 'Organization', admin: 'Admin' };

  // The role picker buttons work the same on both pages
  function setupRolePicker(onPick) {
    const picker = document.getElementById('rolePicker');
    const pick = (role) => {
      picker.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.role === role));
      onPick(role);
    };
    picker.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) pick(b.dataset.role); });
    const first = picker.querySelector(`[data-role="${params.get('role')}"]`) ? params.get('role') : 'donor';
    pick(first);
    return pick;
  }

  function showMessage(box, text, type) {
    box.className = `alert alert-${type}`;
    box.textContent = text;
  }

  /* ============================================================
     LOGIN PAGE
     ============================================================ */
  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    const message = document.getElementById('loginMessage');
    const button = document.getElementById('loginBtn');
    let role = 'donor';

    const pick = setupRolePicker((r) => {
      role = r;
      button.textContent = `Log in as ${ROLE_NAMES[r]}`;
      document.getElementById('signupHint').classList.toggle('hidden', r === 'admin');
    });

    if (params.get('loggedout')) showMessage(message, 'You have been logged out. See you soon!', 'success');
    if (params.get('registered') === 'org') showMessage(message, 'Thank you! Your organization was registered. You can log in after the admin approves it.', 'info');

    // Already logged in? Offer to go straight to the dashboard.
    DB.me().then((user) => {
      if (user && !params.get('loggedout')) {
        message.className = 'alert alert-info';
        message.innerHTML = `You are already logged in as <strong>${App.esc(user.name)}</strong>. <a class="link" href="${App.HOME_OF[user.role]}">Go to dashboard</a>`;
      }
    });

    // Demo account buttons fill the form
    document.querySelectorAll('[data-demo]').forEach((b) => b.addEventListener('click', () => {
      pick(b.dataset.demo);
      loginForm.email.value = b.dataset.email;
      loginForm.password.value = b.dataset.pass;
    }));

    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const values = Validate.form(loginForm, {
        email: [Validate.required, Validate.email],
        password: [Validate.required],
      });
      if (!values) return;
      button.disabled = true;
      try {
        const user = await DB.login(values.email, values.password, role);
        location.href = App.HOME_OF[user.role];
      } catch (err) {
        showMessage(message, err.message, 'error');
        button.disabled = false;
      }
    });
  }

  /* ============================================================
     SIGN-UP PAGE
     ============================================================ */
  const registerForm = document.getElementById('registerForm');
  if (registerForm) {
    const message = document.getElementById('registerMessage');
    const button = document.getElementById('registerBtn');
    let role = 'donor';

    registerForm.bloodGroup.innerHTML = '<option value="">Choose…</option>' + DB.BLOOD_GROUPS.map((g) => `<option>${g}</option>`).join('');

    setupRolePicker((r) => {
      role = r;
      registerForm.querySelectorAll('[data-for]').forEach((box) => box.classList.toggle('hidden', box.dataset.for !== r));
      button.textContent = r === 'org' ? 'Register organization' : 'Create donor account';
      message.textContent = '';
      message.className = 'alert';
      if (r === 'org') showMessage(message, 'Organization accounts are checked by the admin before you can log in.', 'info');
    });

    const common = {
      phone: [Validate.required, Validate.phone],
      city: [Validate.required],
      email: [Validate.required, Validate.email],
      password: [Validate.required, Validate.password],
      confirm: [Validate.required, Validate.sameAs('password')],
      agree: [Validate.ticked],
    };
    const donorRules = {
      name: [Validate.required, Validate.name],
      bloodGroup: [Validate.required],
      gender: [Validate.required],
      age: [Validate.required, Validate.age],
      weight: [Validate.required, Validate.weight],
      ...common,
    };
    const orgRules = {
      orgName: [Validate.required, Validate.orgName],
      orgType: [Validate.required],
      license: [Validate.required],
      address: [Validate.required],
      ...common,
    };

    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const v = Validate.form(registerForm, role === 'org' ? orgRules : donorRules);
      if (!v) return;

      const account = role === 'org'
        ? { role, name: v.orgName, orgType: v.orgType, license: v.license, address: v.address, phone: v.phone, city: v.city, email: v.email, password: v.password }
        : { role, name: v.name, bloodGroup: v.bloodGroup, gender: v.gender, age: Number(v.age), weight: Number(v.weight), phone: v.phone, city: v.city, email: v.email, password: v.password };

      button.disabled = true;
      try {
        await DB.register(account);
        location.href = role === 'org' ? 'login.html?role=org&registered=org' : 'donor.html?welcome=1';
      } catch (err) {
        showMessage(message, err.message, 'error');
        message.scrollIntoView({ behavior: 'smooth', block: 'center' });
        button.disabled = false;
      }
    });
  }
});
