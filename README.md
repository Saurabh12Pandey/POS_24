# AECBYTE POSH - Point of Sale & Hospitality Management System

## Overview

AECBYTE POSH is a comprehensive, offline-first POS system built with Electron, React, and SQLite. The system uses a **local SQLite database** for all data persistence, with optional backend services for payments and emails.

## 🌟 Key Features

### 💾 **100% Local Database (SQLite)**
- **Fully offline capable** - Works without internet
- **Data stored locally** - Documents/AECBYTE_POSH/[RestaurantName]/
- **Fast and reliable** - No cloud dependency for POS operations
- **Automatic database creation** - Set up on restaurant name entry

### 🎨 **Modern Swiggy-Inspired UI**
- Beautiful orange color scheme (#f8571d)
- Professional interface
- Responsive design
- Back navigation on all pages

### 🔐 **Secure Local Authentication**
- SHA-256 password hashing
- Session management (7-day expiry)
- Role-based access control
- Admin and Counter user roles

### 👥 **Dual Login System**
- **Login as Admin**: Full system access
- **Login as Counter**: Billing operations only
- Role validation and security
- Easy role switching

### 💳 **Optional Payment Gateway** (Razorpay)
- PhonePe, Google Pay, Paytm (UPI)
- Credit/Debit cards, Net banking
- Falls back to simulation if not configured
- Internet required only for payments

### 📧 **Optional Email System** (Resend)
- Automated license key delivery
- Professional HTML templates
- Falls back to local alert if not configured
- Internet required only for emails

### 📊 **Plan-Based Features**
- **Basic**: Product management, billing, reports
- **Standard**: + Analytics, inventory tracking
- **Premium**: + Advanced analytics, forecasting

---

## 🚀 Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Run in development mode
npm run electron:dev

# 3. Complete onboarding
#    Enter restaurant name → Database created automatically
#    Select plan → Enter email → Get license key
#    Activate license → System ready!

# 4. Login
#    Select "Login as Admin" or "Login as Counter"
#    Enter credentials → Access dashboard
```

---

## Installation

### Prerequisites
- Node.js 18+ ([Download](https://nodejs.org/))
- npm (comes with Node.js)

### Install
```bash
npm install
```

### Environment Variables (Optional)
Only needed for payment gateway and email features:

```env
# .env file
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key
```

**Note:** App works without these - payments/emails fall back to simulation mode.

---

## Running the App

### Development Mode (Hot Reload)
```bash
npm run electron:dev
```

### Production Mode
```bash
npm run build
npm run electron
```

### Build Installers
```bash
npm run electron:build:win   # Windows installer
npm run electron:build:mac   # macOS installer
npm run electron:build:linux # Linux AppImage
```

---

## First-Time Setup

### 1. Onboarding Flow

1. **Splash Screen** → Click "Continue"

2. **Restaurant Name**
   - Enter your restaurant/shop name
   - Database automatically created
   - Location: `Documents/AECBYTE_POSH/[YourName]/pos_database.db`

3. **Select Plan**
   - Basic (₹7,000)
   - Standard (₹12,000)
   - Premium (₹18,000)

4. **Payment & License**
   - Enter email address
   - Click "Simulate Payment"
   - License key generated
   - Email sent (if backend configured) or shown in alert

5. **Activate License**
   - Paste license key
   - Database initialized with tables
   - Configuration saved

### 2. Admin Registration (Automatic)

During onboarding, the admin account is created automatically:

1. **Step 3**: Enter your details
   - Full Name
   - Phone Number
   - Email Address

2. **Step 4**: Create admin credentials
   - License Key (auto-displayed)
   - Choose User ID (e.g., ADMIN001)
   - Create Password (minimum 6 characters)

3. Click **"Complete Registration"**
   - Admin account created automatically
   - Profile saved with your information
   - Ready to login!

**Or use the database directly:**

You can also create users by directly inserting into SQLite:

```sql
INSERT INTO users (
  id, email, password_hash, role, full_name,
  user_id_display, is_first_login
) VALUES (
  'user-' || strftime('%s','now'),
  'admin@example.com',
  -- SHA-256 hash of 'password123'
  '8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918',
  'admin',
  'Admin User',
  'ADMIN001',
  0
);
```

### 3. Login System

**Role Selection Screen:**
- **Login as Admin** (orange button)
- **Login as Counter** (gray button)
- Back button to switch roles

**Login Types:**
- **Regular Login**: For existing users
- **First Time**: For initial admin setup (requires license key)

---

## Using the Application

### Admin Dashboard

**Navigation:**
- Dashboard (overview stats)
- Products (manage catalog)
- Users (create counter users)
- Analytics (Standard/Premium)
- Settings (shop config)
- Back buttons on all pages
- Logout button

**Admin Features:**
1. **Product Management**
   - Add/edit/delete products
   - Set prices, GST, stock levels
   - Categories and SKUs

2. **User Management**
   - Create counter users
   - Set passwords and permissions
   - View login history
   - **License Validation**: One license = One admin + Multiple counter users

3. **Profile**
   - View your profile with photo/initials
   - Display: Name, Email, Phone, License Key
   - Restaurant information
   - Plan details

4. **Analytics** (Standard/Premium)
   - Sales reports
   - Revenue tracking
   - Top products
   - Low stock alerts

5. **Settings**
   - Shop information
   - License details
   - Plan features

### Counter Dashboard

**Counter Features:**
- Browse products
- Add to cart
- Adjust quantities
- Process payments (Cash/Card/UPI)
- Print receipts
- Logout

**Counter Restrictions:**
- Cannot access admin features
- Cannot create users
- Cannot modify settings
- Billing operations only

---

## Database

### Location
```
Windows: C:\Users\[User]\Documents\AECBYTE_POSH\[Restaurant]\pos_database.db
macOS:   ~/Documents/AECBYTE_POSH\[Restaurant]/pos_database.db
Linux:   ~/Documents/AECBYTE_POSH/[Restaurant]/pos_database.db
```

### Tables
- `shop_config` - Shop configuration and license
- `users` - Admin and counter users (with password hashes)
- `products` - Product catalog (name, price, SKU, stock)
- `transactions` - Sales transactions (bills, payments)
- `transaction_items` - Individual line items
- `inventory_log` - Stock movement history

### Automatic Features
- Created on restaurant name entry
- Indexes for performance
- Foreign key constraints
- Timestamps and validation

---

## Backend Configuration (Optional)

The app works **100% offline** without backend services.

Backend services only needed for:
- Real payment processing (Razorpay)
- Automated email delivery (Resend)

### Payment Gateway (Razorpay)

1. Sign up: https://dashboard.razorpay.com/signup
2. Get API keys (Test or Live mode)
3. Add to Supabase Edge Functions secrets:
   ```
   RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxx
   RAZORPAY_KEY_SECRET=your_secret_key
   ```

**Without configuration:** Falls back to simulation mode

### Email Service (Resend)

1. Sign up: https://resend.com/signup
2. Get API key
3. Add to Supabase Edge Functions secrets:
   ```
   RESEND_API_KEY=re_xxxxxxxxxxxx
   ```

**Without configuration:** License key shown in alert

See `BACKEND_CONFIGURATION.md` for detailed setup.

---

## Local vs Backend Mode

### Local-Only Mode (No Backend Needed)
✅ All POS operations
✅ Product management
✅ User management
✅ Bill generation
✅ Inventory tracking
✅ Reports and analytics
⚠️ License key in alert (save manually)
⚠️ Payment simulated

### With Backend Services
✅ Everything in Local-Only
✅ Real payment processing
✅ Automated emails
✅ Professional workflow

---

## Troubleshooting

### Database Issues

**Problem:** Database not created
**Solution:** Check Documents folder permissions

**Problem:** "Database not initialized"
**Solution:** Complete onboarding, activate license

### Login Issues

**Problem:** "This user is not an admin"
**Solution:** Go back, select "Login as Counter"

**Problem:** "User ID not found"
**Solution:** Admin must create user first, or use "First Time" login

**Problem:** Invalid password
**Solution:** Verify password, check for typos

### Backend Issues

**Problem:** Payment fails
**Solution:** Falls back to simulation (works normally)

**Problem:** Email not received
**Solution:** License key shown in alert (save it)

---

## Development

### Project Structure
```
project/
├── electron/           # Main process
│   ├── main.js        # App entry
│   ├── database.js    # SQLite operations
│   └── preload.js     # IPC bridge
├── src/
│   ├── components/    # React components
│   ├── contexts/      # Auth context
│   ├── lib/           # LocalDB API
│   └── main.tsx       # React entry
├── supabase/
│   └── functions/     # Edge functions (optional)
└── dist/              # Production build
```

### Tech Stack
- **Frontend:** React, TypeScript, Tailwind CSS (Swiggy theme)
- **Desktop:** Electron
- **Database:** SQLite (better-sqlite3)
- **Backend (Optional):** Supabase Edge Functions
- **Build:** Vite

---

## System Requirements

### Minimum
- OS: Windows 7+, macOS 10.11+, Ubuntu 12.04+
- RAM: 2 GB
- Storage: 500 MB

### Recommended
- OS: Windows 10+, macOS 11+, Ubuntu 20.04+
- RAM: 4 GB
- Storage: 1 GB
- SSD for better performance

---

## Documentation

- `README.md` - This file
- `SETUP_GUIDE.md` - User guide
- `BACKEND_CONFIGURATION.md` - Payment & email setup
- `QUICK_BACKEND_SETUP.md` - Quick reference

---

## Support

**Email:** support@aecbyte.com

**Common Issues:** See Troubleshooting section

---

## License

© 2024 AECBYTE. All rights reserved.

---

**Version:** 2.0.0
**Mode:** Offline-First with Optional Backend
**Database:** SQLite (Local)
**Built with:** ❤️ for Restaurant & Retail Management
