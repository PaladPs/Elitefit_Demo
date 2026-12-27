# ELITEFIT Digital Membership & Form System

Bilingual (Thai + English) front-desk web application for managing ELITEFIT memberships, amendments, and personal training agreements with local SQLite storage and printable A4 PDF forms.

## Quick Start

```powershell
# Start the built app (serves both API and UI at http://localhost:3000)
npm start
```

For development with hot reload:
```powershell
npm run dev
```

## Features
- **Membership Application (ใบสมัครสมาชิก)**: Auto-generates Member ID (`01-XXXXXX`) & Contract No., supports **Gym Only / Gym Unlimited / Corporate** (3, 6, 12 months) and **Gym Pass** (5 or 10 visits), VAT 7% calculation, PAR-Q health screening, and touch/pen digital signatures.
- **Membership Amendment (แบบฟอร์มแก้ไข/ต่ออายุ/พักสมาชิก)**: Searches existing members, supports **Recommit (ต่ออายุ)**, **Freeze (พักสมาชิก + auto-extend expiry)**, **Upgrade**, **Change Plan**, and **Payment Detail Update** (PCI-safe: stores only last 4 digits).
- **Personal Training Agreement (สัญญาครูฝึกส่วนตัว)**: New Member (`Health Check`, `PT Start Up`), `Value Package`, `Freedom Package`, and custom hours/sessions with automatic expiration date calculation and the 6 official T&Cs.
- **Members Directory**: Search members, check in Gym Pass visits (`+/-`), track PT sessions (`+/-`), and reprint any form to PDF.
- **Database**: Stored locally in `data/elitefit.db` (SQLite via Node.js built-in `node:sqlite`).
