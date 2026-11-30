# Village Health & Vaccination Tracker (VHT)

A comprehensive, role-based rural healthcare management platform designed to streamline immunization drives, bridge the gap between rural communities and clinical facilities, coordinate outreach medical camps, and monitor hospital capacities in real time.

---

## 📌 Project Overview: What It Does

Village Health & Vaccination Tracker provides an integrated digital health ecosystem connecting citizens, medical professionals, hospital administrations, and village leadership:

### 1. 👨‍👩‍👧 Citizen & Family Portal (`user`)
- **Digital Health Card:** Maintains verified digital vaccination records for all family members.
- **Member Records & Filter Engine:** Instant resident search with custom sorting and filtering by age bracket and blood group.
- **Camp Discovery & Enrollment:** Citizens can discover upcoming outreach immunization camps in their village and register with one click.
- **Appointment Tracking:** Real-time visibility into scheduled doctor visits and clinic appointments.

### 2. 🏥 Hospital Authority Portal (`hospital`)
- **Live Bed Capacity Tracking:** Real-time monitoring and updating of Total Beds, Available Beds, ICU Beds, and emergency ambulance helplines.
- **Campaign Launcher:** Plan and schedule targeted health campaigns (e.g., Pulse Polio, Maternal & Child Health TT, Routine Immunization).
- **Resource & Doctor Assignment:** Designate attending medical officers, specify cold-chain vaccine requirements, and allocate field staff (ANMs, ASHA workers).
- **Affiliated Doctor Network:** Manage doctors practicing under the hospital's verified license.

### 3. 🩺 Doctor Portal (`doctor`)
- **"You are Going!" Schedule Sync:** Automatically highlights camps where duty has been assigned by the affiliated hospital.
- **Interactive Daily Calendar:** Day-by-day calendar showing scheduled vaccination drives, patient appointments, and duty alerts.
- **Clinical Overview:** Track upcoming outreach dates and attending responsibilities with instant filters.

### 4. 🏛️ Block Manager / Village Head Portal (`manager`)
- **Outreach Monitoring:** Dedicated view tracking scheduled camps across villages and blocks without cluttering patient-level records.
- **Three-Pillar Camp Overview:**
  - **Schedule & Location:** Camp date, timing, target village, and specific venue (e.g., Gram Panchayat Hall).
  - **Organizing Hospital:** Hospital name, accreditation license, address, and emergency helplines.
  - **Doctors & Supplies:** Attending medical officers, required equipment (cold-chain vaccine boxes, syringes), and field volunteers.
- **One-Click Export:** Export complete jurisdiction camp schedules directly to CSV.

### 5. 📅 Universal Interactive Camps Calendar
- Month-by-month and day-by-day interactive calendar.
- Color-coded indicators:
  - 🟢 Village Outreach Camps
  - 🔵 Clinic Appointments & Doctor Visits
  - 🟣 Registered Family Members
  - ⭐ Doctor Duty Assignments ("You are Going")

---

## 🛠️ Technology Stack

### Frontend
- **Library:** [React 19](https://react.dev/)
- **Build Tool:** [Vite](https://vitejs.dev/) (Fast Hot Module Replacement & optimized builds)
- **Styling:** [Tailwind CSS](https://tailwindcss.com/) (Responsive, modern utility-first UI)
- **Icons:** [Lucide React](https://lucide.dev/)
- **Data Visualization:** [Recharts](https://recharts.org/) (Interactive analytics & coverage charts)
- **Routing:** [React Router v7](https://reactrouter.com/) (Client-side role-based protected routes)
- **HTTP Client:** [Axios](https://axios-http.com/) (With automatic JWT bearer interceptors)

### Backend
- **Runtime:** [Node.js](https://nodejs.org/) (ES Modules)
- **Framework:** [Express.js](https://expressjs.com/) (RESTful API architecture)
- **Authentication:** JSON Web Tokens (`jsonwebtoken`) & `bcryptjs` password hashing
- **Security & Middleware:** `helmet` (HTTP headers security), `cors` (Cross-Origin Resource Sharing), `express-validator` (Request sanitation)

### Database & Data Layer
- **Database Engine:** [MySQL 8.x](https://www.mysql.com/)
- **Driver:** `mysql2/promise` (Optimized asynchronous connection pool with SSL support)
- **Schema Design:** Fully normalized relational schema with foreign key constraints, indexes, and role-based subtype tables (`citizens`, `doctors`, `hospitals`, `managers`).
- **Cloud-Ready:** Compatible with local MySQL, TiDB Cloud, Aiven, and Railway MySQL.

---

## 🔐 Demo User Credentials

| Role | Portal | Email | Password |
| :--- | :--- | :--- | :--- |
| **Citizen / Family** | Family Health Portal | `family01@villagehealth.in` | `Health@2026` |
| **Doctor** | Doctor Duty Portal | `doctor1@villagehealth.in` | `Health@2026` |
| **Hospital Authority** | Hospital Administration Portal | `hospital@villagehealth.in` | `Health@2026` |
| **Village Head** | Block Manager / Village Head Portal | `manager1@villagehealth.in` | `Health@2026` |

---

## 🚀 Quick Start (Local Development)

```bash
# 1. Clone repository
git clone https://github.com/<your-username>/village-health-tracker.git
cd village-health-tracker

# 2. Install dependencies
npm install
npm --prefix frontend install
npm --prefix backend install

# 3. Configure environment
cp .env.example .env
# Set your MySQL credentials in .env

# 4. Initialize Database
npm run db:migrate
npm run seed

# 5. Start Application
npm run dev
```

- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:4000`
