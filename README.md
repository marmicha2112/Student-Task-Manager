```markdown
# Student Task Manager

A full-stack web application designed to help students register, log in, and organize their personal academic and daily tasks. Each student has a private dashboard where they can manage their own to-do list securely.

---

## 1. Planned Features

> **Project Status:** In Development — All features listed below are currently **planned** and not yet completed.

- **User Authentication:** Secure account registration, login, and logout.
- **Protected Dashboard:** Restricts dashboard access to authenticated users only.
- **Task Management (CRUD):** Add, view, edit, and delete personal tasks.
- **Task Status Tracking:** Mark tasks as `pending` or `completed`.
- **Search & Filter:** Quickly find tasks by keyword or filter by completion status.
- **Dashboard Task Summary:** Overview displaying total, pending, and completed task counts.

---

## 2. Technology Stack

- **Frontend:** HTML, CSS, Vanilla JavaScript
- **Backend:** Node.js, Express.js
- **Database:** SQLite (using `better-sqlite3`)
- **Authentication & Security:** `bcryptjs` (password hashing), `express-session` (session management)
- **Configuration & Middleware:** `dotenv` (environment variables), `cors` (Cross-Origin Resource Sharing)
- **Development Tools:** Antigravity, Git, GitHub, VS Code Live Server

---

## 3. Project Structure

All frontend files live directly inside the `public/` folder, while backend and configuration files sit in the project root.

```text
student-task-manager/
├── public/
│   ├── index.html          # Login and registration page
│   ├── dashboard.html      # Protected task management dashboard
│   ├── style.css           # Application styling
│   ├── auth.js             # Frontend authentication logic
│   └── dashboard.js        # Frontend task CRUD, search, filter, and summary logic
├── db.js                   # SQLite database connection and table setup
├── server.js               # Express server, middleware, and API routes
├── .env                    # Local environment variables (ignored by Git)
├── .env.example            # Template for environment variables
├── .gitignore              # Files and folders excluded from version control
├── README.md               # Project documentation
├── package.json            # Project metadata and dependencies
└── package-lock.json       # Locked dependency versions

```

---

## 4. Database Design

The application uses a relational **SQLite** database with two tables: `Users` and `Tasks`.

### `Users` Table

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| `id` | INTEGER | Primary Key, Auto-increment | Unique identifier for each student |
| `name` | TEXT | Not Null | Student's full name |
| `email` | TEXT | Unique, Not Null | Student's login email |
| `password_hash` | TEXT | Not Null | Hashed password (via `bcryptjs`) |

### `Tasks` Table

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| `id` | INTEGER | Primary Key, Auto-increment | Unique identifier for each task |
| `user_id` | INTEGER | Foreign Key (`Users.id`), Not Null | Links the task to its owner |
| `title` | TEXT | Not Null | Short title of the task |
| `description` | TEXT | Optional | Additional details about the task |
| `status` | TEXT | Default `'pending'` | Task state (`pending` or `completed`) |
| `created_at` | DATETIME | Default Current Timestamp | Date and time the task was created |

### Relationship & Data Isolation

* **One-to-Many Relationship:** One user can have many tasks (`Users.id` → `Tasks.user_id`).
* **Task Ownership:** Every task query filters by the `user_id` stored in the active server session (`req.session.userId`). Students can only view, edit, or delete their own tasks.

---

## 5. Application Workflow

1. **Registration:** A new student submits their name, email, and password on `index.html`. The backend hashes the password and saves the user to the `Users` table.
2. **Login:** The student logs in with their email and password. The server verifies the credentials and creates an authenticated session.
3. **Session Check & Redirect:** On loading `dashboard.html`, `dashboard.js` calls `GET /api/me`. If no active session exists, the user is redirected back to `index.html`.
4. **Task Management:** Logged-in students view their task summary, create new tasks, search/filter existing tasks, update details or status, and delete tasks.
5. **Logout:** Clicking logout calls `POST /api/logout`, destroying the server session and redirecting the user to `index.html`.

---

## 6. API Endpoints

### Authentication Routes

| Method | Endpoint | Purpose | Auth Required |
| --- | --- | --- | --- |
| `POST` | `/api/register` | Create a new student account | No |
| `POST` | `/api/login` | Authenticate user and start a session | No |
| `POST` | `/api/logout` | Destroy the current session and log out | Yes |
| `GET` | `/api/me` | Return currently logged-in user details | Yes |

### Task Routes

| Method | Endpoint | Purpose | Auth Required |
| --- | --- | --- | --- |
| `GET` | `/api/tasks` | Retrieve all tasks belonging to the logged-in user | Yes |
| `POST` | `/api/tasks` | Create a new task linked to the logged-in user | Yes |
| `PUT` | `/api/tasks/:id` | Update a task's title, description, or status | Yes |
| `DELETE` | `/api/tasks/:id` | Delete a specific task owned by the user | Yes |

---

## 7. Environment Variables

Create a `.env` file in the root directory (based on `.env.example`) with the following variables:

```env
PORT=3000
SESSION_SECRET=your_random_secret_key_here

```

* `PORT`: The port number where the Express backend server runs (defaults to `3000`).
* `SESSION_SECRET`: A strong, random string used to sign and encrypt session cookies.

---

## 8. Setup & Running the Application

### Installation

1. Clone the repository and navigate into the project folder:
```bash
git clone <your-repository-url>
cd student-task-manager

```


2. Initialize Node.js and install required dependencies:
```bash
npm init -y
npm install express cors better-sqlite3 bcryptjs express-session dotenv

```


3. Create your `.env` file from `.env.example` and set `PORT` and `SESSION_SECRET`.

### Running the Backend

Start the Node.js/Express server from the root directory:

```bash
node server.js

```

The API will run at `http://localhost:3000`.

### Running the Frontend & CORS Configuration

* Open `public/index.html` using **VS Code Live Server** (or a similar local static server).
* **Important CORS Note:** Live Server assigns a local port (for example, `5500` or `5501`) that can vary from computer to computer. Do **not** assume a single universal frontend port. Check the exact URL shown in your browser when Live Server opens, and configure that exact origin (with `credentials: true`) in your `cors` settings inside `server.js`.

---

## 9. Basic Git & GitHub Workflow

1. **Check status:** `git status`
2. **Create a feature branch:** `git checkout -b feature/task-crud`
3. **Stage changes:** `git add .`
4. **Commit changes:** `git commit -m "Add task creation endpoint"`
5. **Push to GitHub:** `git push origin feature/task-crud`
6. **Merge:** Open a Pull Request on GitHub and merge into `main` after testing.

*(Ensure `.env`, `node_modules/`, and any `.sqlite`/`.db` files are listed in `.gitignore` before committing.)*

---

## 10. Development Phases & Testing Checklist

### Phase 1: Project Setup & Database

* [ ] Initialize project and install dependencies
* [ ] Configure `.env`, `.env.example`, and `.gitignore`
* [ ] Create `db.js` and verify `Users` and `Tasks` tables are created

### Phase 2: Authentication

* [ ] Implement `/api/register`, `/api/login`, `/api/logout`, and `/api/me`
* [ ] Build `index.html` and `auth.js` for registration and login forms
* [ ] Verify unauthorized users cannot access `dashboard.html`

### Phase 3: Task Management & Dashboard

* [ ] Implement protected `/api/tasks` CRUD endpoints
* [ ] Build `dashboard.html`, `style.css`, and `dashboard.js`
* [ ] Verify users can add, edit, delete, and toggle task status

### Phase 4: Search, Filter & Summary

* [ ] Add live keyword search and status filters (`all`, `pending`, `completed`)
* [ ] Display dynamic task summary counters on the dashboard
* [ ] Test multi-user isolation (ensure User A cannot see or modify User B's tasks)

---

## 11. Security Considerations

* **Password Hashing:** Plain-text passwords are never stored; `bcryptjs` hashes all passwords before database insertion.
* **Session-Based Ownership:** Task queries always validate ownership using `req.session.userId` rather than trusting user IDs sent from the client.
* **Parameterized SQL Queries:** Use prepared statements in `better-sqlite3` to prevent SQL injection attacks.
* **CORS & Cookies:** Restrict CORS to the exact Live Server origin and enable `credentials: true` so session cookies are transmitted securely.
* **Secret Management:** Keep `.env` out of Git version control so `SESSION_SECRET` remains private.

```

```