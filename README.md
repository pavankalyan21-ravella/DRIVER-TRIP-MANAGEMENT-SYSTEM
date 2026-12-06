# 🚚 Driver Trip Assignment System

A responsive web application that lets transport teams create trips, assign eligible drivers and vehicles, prevent double booking, and track trips from creation to completion, with role-based dashboards and reports.

![Status](https://img.shields.io/badge/status-active-brightgreen)
![React](https://img.shields.io/badge/React-TypeScript-61DAFB)
![Tailwind](https://img.shields.io/badge/Tailwind-CSS-38BDF8)
![License](https://img.shields.io/badge/license-MIT-blue)

---

## 📑 Table of Contents

1. [Overview](#-overview)
2. [Key Features](#-key-features)
3. [User Roles](#-user-roles)
4. [Tech Stack](#-tech-stack)
5. [Project Structure](#-project-structure)
6. [Prerequisites](#-prerequisites)
7. [Installation and Running Locally](#-installation-and-running-locally)
8. [Demo Login Credentials](#-demo-login-credentials)
9. [Business Rules](#-business-rules)
10. [Data Models](#-data-models)
11. [Usage Guide](#-usage-guide)
12. [Testing](#-testing)
13. [Deployment](#-deployment)
14. [Roadmap](#-roadmap)
15. [Contributing](#-contributing)
16. [License](#-license)

---

## 📖 Overview

Manual trip allocation through phone calls, messaging apps and spreadsheets leads to double-booked drivers, mismatched vehicles, missed trips and poor record keeping.

The **Driver Trip Assignment System** replaces this with a single digital workflow:

````
Dispatcher creates trip → System lists eligible drivers & vehicles → Dispatcher assigns
→ Driver accepts/rejects → Trip is executed and status updated → Reports generated
````

The project follows the classic software engineering process model: **Communication → Planning → Modeling → Construction → Testing → Deployment**.

---

## ✨ Key Features

- **Role-based access** for Admin, Dispatcher, Fleet Manager and Driver
- **Trip management**: create, edit, cancel and reassign trips
- **Smart eligibility filtering**: only available, licensed, conflict-free drivers are offered
- **Double-booking prevention** through time-overlap validation for drivers and vehicles
- **Driver portal**: accept/reject trips, update status, view history, set availability
- **Live notifications** (bell icon with badge) for assignments and responses
- **Timeline / calendar view** of trips per driver per day
- **Reports and analytics**: driver utilization, vehicle utilization, trips by status, delayed and cancelled trips
- **CSV export** of reports
- **Searchable, filterable tables** with colour-coded status badges
- **Responsive UI** for desktop, tablet and mobile
- **Seeded demo data** with a one-click reset (Admin)

---

## 👥 User Roles

| Role | Responsibilities |
| --- | --- |
| **Admin** | Manage drivers, vehicles, users and locations; reset demo data |
| **Dispatcher** | Create trips, check availability, assign / reassign drivers, cancel trips, view reports |
| **Fleet Manager** | Monitor utilization, delays and performance reports |
| **Driver** | View assigned trips, accept/reject, update trip status, view history, set availability |

---

## 🛠 Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React, TypeScript |
| Styling | Tailwind CSS |
| Charts | Recharts |
| Storage | Browser `localStorage` (seeded demo data) |
| Build Tool | Vite |
| Version Control | Git / GitHub |

> **Note:** This version runs entirely in the browser and needs no backend. For production use, the storage layer can be replaced with a REST API (Django/Flask) and a database (MySQL/PostgreSQL) or Firebase. See the [Roadmap](#-roadmap).

---

## 📁 Project Structure

The exact layout may vary slightly depending on how the project was generated.

````
driver-trip-assignment-system/
├── public/                  # Static assets
├── src/
│   ├── components/          # Reusable UI components (tables, badges, modals, charts)
│   ├── pages/               # Role-based pages (dashboards, trips, drivers, reports)
│   ├── services/            # Data layer, localStorage helpers, business logic
│   ├── types/               # TypeScript interfaces (User, Driver, Vehicle, Trip, Assignment)
│   ├── data/                # Seed / demo data
│   ├── App.tsx              # Routing and layout
│   └── main.tsx             # Application entry point
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
````

---

## ✅ Prerequisites

Make sure the following are installed:

| Tool | Version | Check with |
| --- | --- | --- |
| [Node.js](https://nodejs.org/) | 18 or higher (LTS recommended) | `node -v` |
| npm | 9 or higher (comes with Node.js) | `npm -v` |
| [Git](https://git-scm.com/) | Any recent version | `git --version` |

---

## 🚀 Installation and Running Locally

### Step 1: Clone the repository

````bash
git clone https://github.com/<your-username>/<your-repo-name>.git
cd <your-repo-name>
````

### Step 2: Install dependencies

````bash
npm install
````

### Step 3: Configure environment variables (only if required)

If the project includes a `.env.example` file, copy it and fill in the values:

````bash
# macOS / Linux
cp .env.example .env.local

# Windows (Command Prompt)
copy .env.example .env.local
````

If the app was built in Google AI Studio with Gemini features, add your API key:

````
GEMINI_API_KEY=your_api_key_here
````

> Never commit `.env.local` or API keys to GitHub. Make sure `.env*` files are listed in `.gitignore`.

### Step 4: Start the development server

````bash
npm run dev
````

Open the URL shown in the terminal, usually **http://localhost:3000** (or **http://localhost:5173** for a default Vite setup).

### Step 5: Build for production (optional)

````bash
npm run build      # creates an optimized build in /dist
npm run preview    # serves the production build locally
````

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the development server with hot reload |
| `npm run build` | Creates a production build |
| `npm run preview` | Previews the production build locally |

### Troubleshooting

| Problem | Solution |
| --- | --- |
| `npm: command not found` | Install Node.js from nodejs.org and restart the terminal |
| Port already in use | Stop the other process, or run `npm run dev -- --port 4000` |
| Blank page or stale data | Clear site data / `localStorage` in browser dev tools, or use **Reset demo data** as Admin |
| Dependency errors | Delete `node_modules` and `package-lock.json`, then run `npm install` again |

---

## 🔐 Demo Login Credentials

The app is seeded with one demo account per role. Credentials are also displayed on the login screen.

| Role | Username | Password |
| --- | --- | --- |
| Admin | `admin` | `admin123` |
| Dispatcher | `dispatcher` | `dispatch123` |
| Fleet Manager | `manager` | `manager123` |
| Driver | `driver1` | `driver123` |

> ⚠️ These are demo credentials for local testing only. Never use default credentials in a real deployment.

---

## 📏 Business Rules

**Driver eligibility.** A driver is offered for a trip only when all of the following are true:

1. Driver status is **Available** for the trip date and time.
2. The driver has **no other trip overlapping** the requested time window.
3. The driver's **licence is valid** (not expired) and suits the vehicle type.
4. The selected **vehicle is Active** and free for the same window.

Conflicting assignments are blocked with a clear error message.

**Trip status flow**

````
Created → Assigned → Accepted → Started → Completed
````

- If a driver **rejects**, the trip returns to **Created** for reassignment.
- A trip can be **Cancelled** at any stage before it starts.

**Driver utilization**

````
Completion Rate (%) = (Trips Completed / Trips Assigned) × 100
````

---

## 🗄 Data Models

| Entity | Key Fields |
| --- | --- |
| **User** | id, username, password, role |
| **Driver** | id, name, phone, licenseNo, licenseExpiry, licenseType, status |
| **Vehicle** | id, regNo, type, capacity, status |
| **Trip** | id, pickup, drop, date, startTime, endTime, vehicleType, passengers, status |
| **Assignment** | id, tripId, driverId, vehicleId, assignedAt, response |

---

## 📘 Usage Guide

### Dispatcher
1. Log in and open the **Dashboard** to see today's trips, unassigned trips and available drivers.
2. Click **Create Trip** and enter pickup, drop, date, time, vehicle type and passengers.
3. Open the trip and click **Assign Driver**. Only eligible drivers and free vehicles are listed.
4. Confirm the assignment. The driver receives a notification.
5. If the driver rejects, the trip returns to *Created*; assign another driver.

### Driver
1. Log in and view **My Trips**.
2. **Accept** or **Reject** a new assignment.
3. Update the status to **Started** and then **Completed** as the trip progresses.
4. Use the availability toggle to mark yourself **Available** or **On Leave**.

### Fleet Manager
1. Open **Reports** and choose a date range.
2. Review driver utilization, vehicle utilization, trips by status, and delayed or cancelled trips.
3. Export data using **Export CSV**.

### Admin
1. Add, edit or deactivate drivers, vehicles, users and locations.
2. Use **Reset demo data** to restore the original sample data.

---

## 🧪 Testing

Manual test cases used for acceptance testing:

| ID | Test Case | Expected Result |
| --- | --- | --- |
| TC01 | Enter valid username/password | Login successful |
| TC02 | Enter invalid password | Error message |
| TC03 | Add driver | Driver added |
| TC04 | Create trip request | Trip created with status *Created* |
| TC05 | View available drivers | Only eligible drivers displayed |
| TC06 | Assign driver to trip | Assignment saved, driver notified |
| TC07 | Assign driver already booked in the same slot | Conflict error shown |
| TC08 | Driver rejects trip | Trip returns for reassignment |
| TC09 | Driver updates trip status | Status updated correctly |
| TC10 | Generate trip report | Report displayed |
| TC11 | Unauthorized user opens a restricted page | Access denied |

---

## ☁️ Deployment

The production build (`npm run build`) outputs static files to `dist/`, which can be hosted on any static host.

**Vercel / Netlify**
1. Push the repository to GitHub.
2. Import the repository in Vercel or Netlify.
3. Build command: `npm run build`; output directory: `dist`.
4. Add any required environment variables in the dashboard and deploy.

**GitHub Pages**
1. Set the correct `base` in `vite.config.ts` (for example `base: '/<your-repo-name>/'`).
2. Build and publish the `dist` folder to the `gh-pages` branch (for example with the `gh-pages` package).

**Production checklist**
- Replace `localStorage` with a real backend and database
- Hash passwords and use secure authentication (JWT or sessions)
- Enable HTTPS and role-based access control on the server
- Schedule regular database backups
- Remove demo credentials and demo reset functionality

---

## 🗺 Roadmap

- [ ] Backend API (Django / Flask) with MySQL or PostgreSQL
- [ ] Secure authentication with hashed passwords
- [ ] Live GPS tracking
- [ ] Automatic route optimization
- [ ] SMS / email / push notifications
- [ ] Billing and online payments
- [ ] Automated unit and end-to-end tests

---

## 🤝 Contributing

Contributions are welcome.

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m "Add your feature"`
4. Push the branch: `git push origin feature/your-feature`
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License. Add a `LICENSE` file to the repository root.

---

## 👤 Author

**Your Name**
GitHub: [@your-username](https://github.com/your-username)
Email: your.email@example.com
````
````

Copy everything inside the block into a file named `README.md`. Before uploading, replace `<your-username>`, `<your-repo-name>`, your name and your email, and update the demo credentials to match your app.
