# Nexo CRM — Kooblr

> **Dedicated Footwear Care, Cobbler, Sneaker Laundry & Leather Restoration Business Platform**  
> Custom-built for **Kooblr** operations, service tracking, billing in INR (₹), and customer management.

[![Repository](https://img.shields.io/badge/GitHub-Himanshu6611%2Fnexo--crm-blue?logo=github)](https://github.com/Himanshu6611/nexo-crm)
[![License](https://img.shields.io/badge/License-Proprietary%20%2F%20Kooblr-green)]()
[![Currency](https://img.shields.io/badge/Default%20Currency-INR%20(%E2%82%B9)-orange)]()
[![Status](https://img.shields.io/badge/Status-Active%20Production-success)]()

---

## 👞 About Kooblr Platform

**Nexo CRM** is the central operating platform tailored exclusively for **Kooblr**. It streamlines every step of the footwear and leather care lifecycle — from customer walk-in, shoe inspection, repair job ticketing, to sneaker laundry, leather restoration, and instant GST/non-GST billing in Indian Rupees (**INR ₹**).

### ✨ Built Specifically for:
1. **Cobbler & Footwear Repair Services**:
   - Vibram resoling, Goodyear welt re-crafting, heel tips, sole protection, stitch repair & patch work.
2. **Sneaker Laundry & Premium Shoe Spa**:
   - Deep cleaning, suede & nubuck revival, midsole oxidation un-yellowing, crease removal, deodorant treatment.
3. **Leather Care & Luxury Bag Restoration**:
   - Handbag, boot, and leather jacket color restoration, stain removal, hardware polishing, leather conditioning.
4. **B2B Footwear Repair Contracts**:
   - Bulk repair contracts for retail footwear stores (e.g., Bata, Metro Brands, Woodland) and sneaker communities.

---

## 🚀 Key Modules & Capabilities

| Module | What It Does for Kooblr |
| :--- | :--- |
| **CRM & Job Cards** | Track customers, customer shoe history, job card statuses (*Received, In-Progress, Ready, Delivered*). |
| **Invoicing & Payments (INR ₹)** | Generate professional bills in Indian Rupees with UPI, Net Banking, and Cash support. Instant PDF sharing. |
| **Deals & Quotations** | Manage bulk sneaker laundry packages, annual retail service contracts, and custom luxury restoration estimates. |
| **HR & Technician Management** | Manage master cobblers, sneaker laundry specialists, store managers, attendance, and technician payroll. |
| **Projects & Workshop Tasks** | Kanban boards for workshop jobs, priority tracking for VIP emergency sole repairs. |
| **Drive & Customer File Storage** | Store Before/After repair photos, customer item condition sheets, and inspection logs. |
| **Docs & Knowledge Base** | Service pricing cards, leather chemical recipes, cobbler SOPs, warranty guidelines. |
| **Sign & Estimates** | Digital consent signatures for high-value vintage sneaker and designer leather restoration. |

---

## 🛠️ Quick Start

### 1. Clone the Repository
```bash
git clone https://github.com/Himanshu6611/nexo-crm.git
cd nexo-crm
```

### 2. Run with Docker (Recommended)

**Windows (PowerShell):**
```powershell
powershell -ExecutionPolicy Bypass -File setup.ps1
```

**macOS / Linux:**
```bash
chmod +x setup.sh
./setup.sh
```

Or run Docker Compose directly:
```bash
docker compose up -d
```

Open **http://localhost:3001** in your browser. The initial setup wizard will open with **Kooblr** and **INR (₹)** pre-selected!

---

## 💻 Local Development Setup

### Prerequisites
- **Node.js**: v20 or v22+
- **PostgreSQL**: 15+ (running locally or via Docker)
- **Redis**: 7+ (running locally or via Docker)

### Installation Steps

1. **Start database and cache:**
   ```bash
   docker compose up -d postgres redis
   ```

2. **Install monorepo dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment:**
   ```bash
   cp .env.example .env
   ```
   *Verify your `.env` contains `DATABASE_URL=postgresql://postgres:postgres@localhost:5432/nexo` and default currency settings.*

4. **Run development mode:**
   ```bash
   npm run dev
   ```

5. **Access the application:**
   - **Client**: [http://localhost:5180](http://localhost:5180)
   - **Server / API**: [http://localhost:3001](http://localhost:3001)
   - **API Docs**: [http://localhost:3001/api/v1/docs](http://localhost:3001/api/v1/docs)

---

## 🧪 Testing & Verification

The codebase includes an automated test suite across the client and server:

```bash
# Typecheck all packages
npm run typecheck

# Run all unit and integration tests
npm run test

# Build production bundles
npm run build
```

---

## 📁 Repository Structure

```text
nexo-crm/
├── packages/
│   ├── client/          # React 18 + Vite frontend tailored for Kooblr
│   │   ├── src/apps/    # CRM, Invoices, HR, Work, Docs, Drive, Sign, Draw
│   │   └── src/pages/   # Login, Setup, Onboarding (Kooblr branded)
│   ├── server/          # Express.js REST API + Drizzle ORM
│   │   ├── src/apps/    # Business logic & services (INR billing, CRM pipelines)
│   │   └── src/db/      # PostgreSQL migrations & schemas
│   └── shared/          # Shared TypeScript models, currency & constants
├── docker-compose.yml   # Multi-container orchestration
├── setup.ps1            # Windows one-click deployment script
├── setup.sh             # Linux/macOS deployment script
└── turbo.json           # Turborepo task pipeline configuration
```

---

## 📞 Support & Ownership

- **Platform**: Nexo CRM
- **Business**: Kooblr (Footwear Care & Leather Restoration)
- **Repository**: [https://github.com/Himanshu6611/nexo-crm](https://github.com/Himanshu6611/nexo-crm)
- **Maintainer**: Himanshu ([@Himanshu6611](https://github.com/Himanshu6611))
