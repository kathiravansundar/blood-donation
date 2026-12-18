# LifeLine – Blood Donation Portal

A college project website (black "molten" design with a glowing 3D helix and 3D buttons) that connects **blood donors**, **hospitals / organizations** and an **admin**.
Built with plain **HTML, CSS and JavaScript**. A **PHP + SQLite** backend comes next.

---

## Run it on localhost

Open a terminal in this folder:

```powershell
cd "C:\Users\joyth\Desktop\blood_donation - Copy\blood-donation-site"
```

Then use **one** of these:

| Option | Command | Open |
|---|---|---|
| Python (installed now) | `python -m http.server 8000` | <http://localhost:8000> |
| PHP (after installing it) | `php -S localhost:8000` | <http://localhost:8000> |
| VS Code | Install the **Live Server** extension → right-click `index.html` → *Open with Live Server* | opens by itself |

Press `Ctrl + C` in the terminal to stop the server.

### Demo accounts

| Role | Email | Password |
|---|---|---|
| Donor | donor@lifeline.com | donor123 |
| Organization | hospital@lifeline.com | org123 |
| Admin | admin@lifeline.com | admin123 |

The sample data lives in your browser. **Admin → Reset demo data** puts it back the way it started.

---

## Folder structure

```text
blood-donation-site/
├── index.html          Home: hero, blood-group checker, eligibility check, live requests
├── login.html          One login page with 3 tabs: Donor / Organization / Admin
├── register.html       Sign up as a Donor or an Organization
├── donor.html          Donor dashboard
├── organization.html   Hospital / blood bank dashboard
├── admin.html          Admin panel
├── css/
│   └── style.css       The whole design (colours are at the top)
├── js/
│   ├── store.js        ALL data reading and saving (the only file PHP will change)
│   ├── app.js          Shared: icons, theme, header, toasts, login guard, tabs
│   ├── validation.js   Form checks
│   ├── home.js         Home page
│   ├── helix.js        The glowing 3D helix on the home page (canvas animation)
│   ├── auth.js         Login + sign up
│   ├── donor.js        Donor dashboard
│   ├── organization.js Organization dashboard
│   └── admin.js        Admin panel
└── images/logo.svg
```

## What each role can do

| Donor | Organization (hospital, blood bank, clinic, NGO) | Admin |
|---|---|---|
| Sign up and log in straight away | Sign up, then wait for admin approval | Approve or reject organizations |
| Book a donation (centre, date, 08:00–18:00) | Post blood requests (group, units, urgency, date) | Block, activate or delete any account |
| 90-day gap between donations is enforced | See which donors offered to help, with phone numbers | See and update every donation |
| Cancel a booking | Mark appointments at their centre as donated / no-show | See and close every request |
| See requests their blood group can help, and offer to donate | Search donors by the patient's blood group and city | Chart of donors by blood group |
| Edit profile, change password | Edit profile, change password | Reset demo data |

Logout is in the header of every dashboard. Dashboards send you to the login page if you are not logged in with the right role.

## Changing the colours

Open `css/style.css`. The first block has all colours:

```css
--primary: #ff3b2f;   /* blood red */
--ember:   #ff8a1f;   /* glowing ember orange */
```

Change these and the whole site follows. The light theme has its own block just below.

---

## Installing PHP on Windows (needed for the backend)

**Option A: plain PHP (small, uses `php -S`)**

1. Go to <https://windows.php.net/download/> and download the latest **VS17 x64 Thread Safe** zip.
2. Extract it to `C:\php`.
3. In `C:\php`, copy `php.ini-development` and rename the copy to `php.ini`.
4. Open `php.ini`, find these lines and remove the `;` at the start:
   ```ini
   extension_dir = "ext"
   extension=pdo_sqlite
   extension=sqlite3
   ```
5. Add `C:\php` to PATH: Start → search *Environment Variables* → *Path* → *Edit* → *New* → `C:\php` → OK.
6. Open a **new** terminal and check:
   ```powershell
   php -v
   php -m | findstr sqlite
   ```
   You should see `pdo_sqlite` and `sqlite3`.

**Option B: XAMPP (installer, includes Apache)**

1. Download XAMPP from <https://www.apachefriends.org> and install it.
2. Copy the `blood-donation-site` folder into `C:\xampp\htdocs\`.
3. Open the XAMPP Control Panel and click **Start** next to Apache.
4. Open <http://localhost/blood-donation-site/>.

## Example: what the PHP backend will look like

`api/db.php` opens the SQLite file and creates a table the first time:

```php
<?php
$pdo = new PDO('sqlite:' . __DIR__ . '/../database/blood.sqlite');
$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
$pdo->exec("CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  role TEXT NOT NULL,              -- donor | org | admin
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,     -- made with password_hash(), never plain text
  status TEXT NOT NULL DEFAULT 'active'
)");
```

`api/auth.php?action=login` checks the password and starts a session:

```php
<?php
session_start();
require 'db.php';
$in = json_decode(file_get_contents('php://input'), true);
$stmt = $pdo->prepare('SELECT * FROM users WHERE email = ? AND role = ?');
$stmt->execute([$in['email'], $in['role']]);
$user = $stmt->fetch(PDO::FETCH_ASSOC);
if (!$user || !password_verify($in['password'], $user['password_hash'])) {
  http_response_code(401);
  exit(json_encode(['error' => 'Wrong email or password.']));
}
$_SESSION['user_id'] = $user['id'];
unset($user['password_hash']);
echo json_encode($user);
```

`js/store.js` then calls it:

```js
async function login(email, password, role) {
  const res = await fetch('api/auth.php?action=login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, role }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}
```
