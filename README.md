# Car Rental Platform & Admin Panel

A full-stack, enterprise-grade peer-to-peer car rental platform comprising a React + Vite administrative dashboard and a Node.js + Express backend service with Supabase database integration.

---

## 📁 Repository Structure

```text
car_rental_admin_panel/
├── admin-panel/          # React + Vite frontend admin dashboard (Deploy to Vercel)
│   ├── public/           # Static assets, redirects & favicon
│   ├── src/
│   │   ├── components/   # Modular UI components (charts, drawers, modals, tables, common)
│   │   ├── hooks/        # Custom React hooks (e.g., useDebounce)
│   │   ├── layouts/      # Dashboard layout wrapper (AdminLayout)
│   │   ├── pages/        # Dynamic admin pages (auth, dashboard, users, hosts, cars, documents, bookings, payments, reports, settings)
│   │   ├── routes/       # Protected application routing (AppRoutes)
│   │   ├── services/     # API integration & in-memory caching layer
│   │   ├── utils/        # Formatting & WhatsApp deep-link utilities
│   │   ├── App.jsx       # Root React component
│   │   ├── index.css     # Design system & Tailwind tokens
│   │   └── main.jsx      # Vite React entry point
│   ├── .env.example      # Example frontend environment variables
│   ├── .gitignore        # Frontend gitignore rules
│   ├── package.json      # Frontend dependencies & scripts
│   ├── vercel.json       # Vercel SPA rewrite configuration
│   └── vite.config.js    # Vite builder configuration & code-splitting
│
├── server/               # Node.js + Express REST API (Deploy to Render)
│   ├── src/
│   │   ├── config/       # Environment & Supabase client configuration
│   │   ├── database/     # SQL database schema migrations
│   │   ├── modules/      # Feature modules (auth, bookings, dashboard, documents, locations, users, vehicles)
│   │   ├── services/     # AI analysis (Gemini), OCR, Cloudinary, Storage, WhatsApp services
│   │   ├── shared/       # Auth, error, and upload middlewares
│   │   ├── utils/        # Logger utility
│   │   ├── app.js        # Express application & route definitions
│   │   └── server.js     # HTTP listener & background cron jobs
│   ├── tests/            # Jest test suites
│   ├── .env.example      # Example backend environment variables
│   ├── .gitignore        # Backend gitignore rules
│   └── package.json      # Backend dependencies & scripts
│
├── .gitignore            # Root repository gitignore rules
└── README.md             # Project documentation
```

---

## 🚀 Quick Start (Local Development)

### 1. Backend Server Setup

```bash
cd server
npm install
cp .env.example .env     # Configure your SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, etc.
npm start                # Or 'npm run dev' for nodemon auto-reloading
```

### 2. Frontend Admin Panel Setup

```bash
cd admin-panel
npm install
cp .env.example .env     # Ensure VITE_API_BASE_URL points to your backend (e.g. http://localhost:3000/api)
npm run dev              # Starts local Vite development server
```

---

## 🚢 Production Deployment

### Frontend → Vercel
1. Set **Root Directory** in Vercel to `admin-panel`.
2. Build Command: `npm run build`
3. Output Directory: `dist`
4. Environment Variables:
   - `VITE_API_BASE_URL`: URL of the deployed Render backend (e.g. `https://your-app.onrender.com/api`)

### Backend → Render
1. Create a **Web Service** on Render pointing to repository root with **Root Directory** set to `server`.
2. Environment: `Node`
3. Build Command: `npm install`
4. Start Command: `npm start`
5. Environment Variables:
   - `NODE_ENV`: `production`
   - `PORT`: `10000` (or Render default)
   - `SUPABASE_URL`: Your Supabase Project URL
   - `SUPABASE_SERVICE_ROLE_KEY`: Supabase Service Role Key
   - `JWT_SECRET`: JWT Secret Key
   - `GOOGLE_MAPS_API_KEY`: Google Maps API Key
   - `CLOUDINARY_CLOUD_NAME`: Cloudinary Cloud Name
   - `CLOUDINARY_API_KEY`: Cloudinary API Key
   - `CLOUDINARY_API_SECRET`: Cloudinary API Secret
   - `WHATSAPP_ACCESS_TOKEN`: Meta WhatsApp Cloud API Token
   - `WHATSAPP_PHONE_NUMBER_ID`: Meta Phone Number ID
   - `WHATSAPP_BUSINESS_ACCOUNT_ID`: WhatsApp Business Account ID
