/* ============================================================
   validation.js – checks form fields before they are saved.

   How to use:
     const values = Validate.form(formElement, {
       name:  [Validate.required, Validate.name],
       email: [Validate.required, Validate.email],
     });
     if (!values) return;   // errors are already shown under the fields

   Each field shows its error in:
     <small class="field-error" data-error-for="name"></small>
   (The PHP backend will check the same rules again on the server.)
   ============================================================ */

const Validate = (() => {
  // Each rule gets (value, allValues) and returns an error message, or '' if it is fine
  const required = (v) => (String(v ?? '').trim() === '' ? 'This field is required.' : '');
  const name = (v) => (/^[A-Za-z][A-Za-z .'-]{2,59}$/.test(v.trim()) ? '' : 'Use 3–60 letters (spaces and dots are fine).');
  const orgName = (v) => (v.trim().length >= 3 && v.trim().length <= 80 ? '' : 'Use 3–80 characters.');
  const email = (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Enter a valid email address.');
  const phone = (v) => (/^[6-9]\d{9}$/.test(v.trim()) ? '' : 'Enter a 10-digit mobile number starting with 6–9.');
  const age = (v) => (Number(v) >= 18 && Number(v) <= 65 ? '' : 'Donors must be 18 to 65 years old.');
  const weight = (v) => (Number(v) >= 45 && Number(v) <= 250 ? '' : 'Weight must be at least 45 kg.');
  const password = (v) => (v.length >= 6 ? '' : 'Password must be at least 6 characters.');
  const sameAs = (field) => (v, all) => (v === all[field] ? '' : 'Passwords do not match.');
  const units = (v) => (Number(v) >= 1 && Number(v) <= 20 ? '' : 'Choose between 1 and 20 units.');
  const notPast = (v) => (v >= DB.today() ? '' : 'Choose today or a future date.');
  const workingHours = (v) => (v >= '08:00' && v <= '18:00' ? '' : 'Choose a time between 08:00 and 18:00.');
  const ticked = (v) => (v ? '' : 'Please tick this box to continue.');

  // Read every field of a form into a plain object
  function values(form) {
    const out = {};
    [...form.elements].forEach((el) => {
      if (!el.name) return;
      if (el.type === 'checkbox') out[el.name] = el.checked;
      else if (el.type === 'radio') { if (el.checked) out[el.name] = el.value; }
      else out[el.name] = el.value.trim();
    });
    return out;
  }

  function showError(form, field, message) {
    const input = form.elements[field];
    const box = form.querySelector(`[data-error-for="${field}"]`);
    if (input && input.classList) input.classList.toggle('invalid', !!message);
    if (box) box.textContent = message;
  }

  // Check a whole form. Returns the values when everything is fine, otherwise null.
  function form(formEl, rules) {
    const all = values(formEl);
    let firstBad = null;
    Object.entries(rules).forEach(([field, checks]) => {
      let message = '';
      for (const check of checks) {
        message = check(all[field] ?? '', all);
        if (message) break;
      }
      showError(formEl, field, message);
      if (message && !firstBad) firstBad = field;
    });
    if (firstBad) {
      const el = formEl.elements[firstBad];
      if (el && el.focus) el.focus();
      return null;
    }
    return all;
  }

  // Clear the red error once the user starts fixing a field
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (!el.form || !el.name) return;
    el.classList.remove('invalid');
    const box = el.form.querySelector(`[data-error-for="${el.name}"]`);
    if (box) box.textContent = '';
  });

  return { required, name, orgName, email, phone, age, weight, password, sameAs, units, notPast, workingHours, ticked, values, form, showError };
})();
