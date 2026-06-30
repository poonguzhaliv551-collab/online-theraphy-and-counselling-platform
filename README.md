# SereneMind: Online Therapy & Counseling Platform

SereneMind is an enterprise-grade full-stack MERN (MongoDB, Express, React, Node) application that securely connects clients with licensed therapists for virtual consultation, private clinical chat messaging, assessments tracking, and appointment schedulers.

---

## Technical Stack Overview

### Backend (Node.js + Express + Socket.io)
- **Framework**: Express.js
- **Database Persistence**: MongoDB Atlas / Local via Mongoose ODM
- **Live Channels**: Socket.io (coordinates chat messaging, typing status, and WebRTC signaling offers/answers)
- **Real-time Video/Audio**: Peer-to-Peer WebRTC connections with custom signal exchanges
- **Security & Session**: JWT session tokens with password encryption via `bcryptjs`

### Frontend (React.js + Tailwind CSS)
- **Scaffolder**: Vite
- **Styling**: Tailwind CSS
- **Global State Management**: Redux Toolkit
- **Client Routing**: React Router DOM (v6)
- **API Client**: Axios (configured with authorization request interceptors)
- **Iconographies**: Lucide React

---

## Directory Structure

```
therapy-platform/
├── backend/
│   ├── config/          # Database linkage pooling
│   ├── models/          # Mongoose Schemas (User, Therapist, Appointment, Message, Assessment, Resource)
│   ├── controllers/     # Business logic controllers (Auth, Appointments, Chats, Admin panels)
│   ├── routes/          # Express API route mapping
│   ├── middleware/      # Auth validations, Roles checkers, Global error catchers
│   ├── sockets/         # Socket.io messaging and WebRTC handshake signaler
│   └── server.js        # Entry point server configuration
│
├── frontend/
│   ├── src/
│   │   ├── components/  # Shared layouts (Navbar, Sidebar, Protected routes)
│   │   ├── pages/       # Dashboard pages (Client, Therapist, Admin workspaces, Auth screens)
│   │   ├── redux/       # Global state slices (Auth, Chats, Appointments)
│   │   ├── services/    # Axios HTTP service, Socket.io clients
│   │   ├── hooks/       # Custom React hook utilities
│   │   ├── App.jsx      # Navigation routing coordinate
│   │   └── main.jsx     # Root rendering wrap
```

---

## Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v16.0.0 or higher recommended)
- [MongoDB](https://www.mongodb.com/) (Ensure MongoDB is running locally, e.g., `mongodb://localhost:27017/`, or supply a remote cluster URI)

---

### Step 1: Start the Backend Server

1. Navigate to the `backend/` directory:
   ```bash
   cd backend
   ```
2. Verify dependencies are installed:
   ```bash
   npm install
   ```
3. Configure environment settings in `.env` (a pre-configured one exists, but you can update parameters):
   ```
   PORT=5000
   MONGO_URI=mongodb://localhost:27017/therapy-platform
   JWT_SECRET=supersecretkeyfortestingonlinecounseling
   ```
4. Launch the server in development mode:
   ```bash
   npm run start
   ```
   *The console should show:*
   `MongoDB Connected: localhost` (or warning fallback description)
   `Server running on port 5000`

---

### Step 2: Start the Frontend Application

1. Open a new terminal and navigate to the `frontend/` directory:
   ```bash
   cd frontend
   ```
2. Verify dependencies are installed:
   ```bash
   npm install
   ```
3. Start the Vite React development server:
   ```bash
   npm run dev
   ```
4. Access the web interface in your browser:
   `http://localhost:5173/`

---

## Testing & Verification Guidelines

To verify the platform's multi-role features, follow this test script:

### 1. Verification of the Registration & OTP Flow
- Click **Register** on the login screen.
- Fill out the form details and select **Seek Therapy (Client)**.
- Submit the registration. You will be redirected to the **OTP Verification** page.
- **IMPORTANT**: Since email services are mocked for local ease of testing, **the 6-digit OTP code is logged directly to the backend terminal server console log**.
- Copy the code, paste it into the field, and submit. You will be successfully authenticated and redirected to the **Client Dashboard**.

### 2. Verification of the Therapist Profile Setup
- Register a second account, this time choosing **Provide Therapy (Therapist)**.
- Input the OTP from the backend logs to verify.
- You will be redirected to the **Therapist Dashboard**. A banner will show: `Account Pending Verification` because new therapists must be audited by an administrator.
- Click **Profile Editor** in the sidebar. Fill out your clinical Biography, Hourly Fee, and Experience years.
- Select checkboxes in the **Availability Scheduler** grid (e.g. Wednesday 10:00, 11:00) to open slots. Save changes.

### 3. Verification of Admin Audits & User Blocks
- Open the backend database (or mock toggle) and register an administrator account or promote an email.
- Alternatively, you can use the pre-configured database admin login.
- In the admin panel, navigate to **Verify Therapists**. Click **Approve License** on the therapist you registered.
- Under **User Management**, you can audit registered users, suspended accounts, or toggle access permissions.

### 4. Verification of Booking & Virtual Calls
- Log back into your **Client** account.
- Click **Find Therapist**. The approved therapist will now appear in search listings.
- Click **Book Consultation**, select the open date/time slot, and confirm.
- Navigate to **My Bookings**. Both Client and Therapist will see the upcoming appointment card with a **Join Telehealth Room** link.
- Clicking this redirects to the live **WebRTC Video consultation page** featuring mirrored camera feeds, countdown clocks, and screen share toggles.
