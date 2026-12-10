# Blood Donor and Emergency Blood Availability Portal

A centralized, zero-setup web platform connecting **Blood Donors**, **Patients**, and **Hospitals** during medical emergencies, built for **SCR Project – Team 14** at **Malnad College of Engineering, Hassan**.

## Project Attribution

- **Course / Project:** SCR Project – Team 14
- **Institution:** Malnad College of Engineering *(An Autonomous Institution Under VTU, Belgaum)*
- **Team Members:**
  - Harsha MR (`4MC25CS103`)
  - J S Chinmaya Ojaswi (`4MC25CS116`)
  - K S Skandan (`4MC25CS126`)
  - J S Nidhish (`4MC25CS117`)
  - Kishor E (`4MC25CS138`)
- **Faculty Guide:** **Shruthi K R**, Assistant Professor, CSE Department, Malnad College of Engineering, Hassan

## Core Features

1. **Live Donor, Patient & Hospital Registration (`#register`):**
   - Tabbed registration flow for Donors, Patients/Families, and Hospitals/Blood Banks.
   - Donors can toggle their real-time availability (`Available` / `Unavailable`).
   - All registered entries persist locally in browser `localStorage` (starts empty on fresh load, with a **Clear Data** option to reset during live demos).

2. **Live Blood Availability Search & Compatibility Filtering (`#find-blood`):**
   - Queries only real, user-registered donors and hospital blood banks.
   - Filter by **Blood Group**, **Location / Area**, and **Availability**.
   - Includes a **Smart Compatibility Toggle** (`Show all compatible donor blood types`) implementing ABO/Rh red-blood-cell compatibility matching.

3. **Emergency Blood Request & Coordination Hub (`#requests`):**
   - Submit urgent blood requirements with patient details, blood group, units needed, hospital/location, urgency (`Critical`, `High`, `Standard`), and contact phone.
   - Automatically scans registered available donors for compatible matches and displays them inline under the request.
   - Supports live coordination step progression (`Pending` → `Notified` → `Accepted` → `Fulfilled`) with individual or bulk **Send Alert**, **Accept**, and **Mark Fulfilled** actions.

4. **Hospital Blood Stock Management (`#hospital`):**
   - Clean blood-group unit inventory table (`A+` through `AB-`) with direct `+` and `-` stock controls that dynamically update portal-wide availability.

## Tech Stack

- **Frontend:** Modular HTML5, CSS3, and Vanilla JavaScript (zero build dependencies)
- **Persistence:** Browser `localStorage` (`bloodcare_hassan_live_v1`)

## How to Run Locally

Because the scripts use standard ordered `<script defer>` tags with no bundler required, you can run the project in either of two ways:

1. **Direct File Preview:** Open `index.html` directly in any modern browser.
2. **Local HTTP Server (recommended):**
   ```bash
   # Using Python
   python -m http.server 4173

   # Or using Node.js
   npx serve -p 4173
   ```
   Then open `http://localhost:4173` in your browser.

## Medical Disclaimer

Donor matching is an aid to coordination; medical eligibility and final blood compatibility must be confirmed by qualified healthcare professionals.
