# 💍 Kairali Match Makers

Welcome to **Kairali Match Makers**, a fully responsive MERN stack-based matchmaking platform. Users can create biodatas, search for potential matches, become premium members, and submit success stories. Admins manage users, premium approvals, and contact requests through a dedicated dashboard.

---

## 🌐 Live Website

➡️ [https://kairalimatchmakers.netlify.app](https://kairalimatchmakers.netlify.app)

---

## 🚀 Key Features

- 📱 **Fully Responsive**: Optimized for mobile, tablet, and desktop, including dashboards
- 🔐 **Authentication**: Firebase email or mobile number with password, and Google sign-in
- 🧾 **Dynamic Biodata System**: Users can create, edit, view biodatas with auto-generated IDs
- ⭐ **Premium Membership**: Users can upgrade to premium and see contact info after admin approval
- 💌 **Contact Requests**: Members request contact info, and an admin approves it. Online payment is not active
- 📋 **Filter & Sort Biodatas**: By age, type, division; ascending/descending age sorting
- 📦 **TanStack React Query**: Used for all GET data fetching (optimized, cached)
- 🛡 **JWT Authentication**: Ensures protected routes remain accessible after page reload
- 💌 **Success Story Submission**: Users can submit stories after marriage
- 📊 **Admin Dashboard with Charts**: Track biodatas, gender, premium count, revenue
- 💬 **Toast & SweetAlert2**: For all notifications (login, CRUD, payments, etc.)
- 🔎 **Pagination**: Implemented on biodatas page for performance
- 🧠 **Role-Based Dashboard**: Separate views for normal users and admins
- 🔐 **Private Routes**: Protected biodata details, dashboards, checkout, etc.
- ☁️ **Environment Variables**: Firebase and MongoDB keys hidden securely

---

## 🛠 Tech Stack

### 🧩 Frontend
- React 19 + Vite
- Tailwind CSS (no DaisyUI)
- Flowbite, Headless UI
- Firebase Auth
- React Hook Form
- React Router DOM 7
- Stripe JS & React Stripe
- Axios
- React Query (TanStack)
- Framer Motion
- SweetAlert2 + Toastify
- AOS (Scroll animations)
- Recharts, LightGallery, Swiper

### 🧩 Backend
- Node.js + Express.js
- MongoDB + Mongoose
- JWT Authentication
- Stripe Payment API
- CORS, Dotenv
- REST API


## 📦 Used Packages

### Core Libraries

- `react` & `react-dom`: UI building blocks
- `react-router`: Client-side routing
- `axios`: API calls
- `firebase`: Auth & data storage
- `@tanstack/react-query`: Data fetching & caching
- `dayjs`: Date/time formatting

### UI & Styling

- `tailwindcss`: Utility-first CSS framework
- `flowbite`: Prebuilt Tailwind components
- `@headlessui/react`: UI primitives
- `aos`: Scroll animations
- `framer-motion`: Animation framework
- `sweetalert2`: Modal alerts

### Forms & Inputs

- `react-hook-form`: Forms and validation
- `react-toastify`: Toast notifications
- `react-countup`: Number animations
- `react-intersection-observer`: Lazy load & animation triggers

### Image/Carousel

- `swiper`: Advanced sliders
- `react-slick` & `slick-carousel`: Additional carousel
- `lightgallery`, `lg-zoom`, `lg-thumbnail`: Image zoom/viewer support

### Payment

- `@stripe/stripe-js` & `@stripe/react-stripe-js`: Stripe integration

---

## ⚙️ Dev Tools & Config

- `vite`: Lightning-fast dev server
- `eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`: Code linting
- `postcss`, `autoprefixer`: CSS tooling
- `@vitejs/plugin-react`: React plugin for Vite
- `@tailwindcss/vite`: Tailwind + Vite integration

---

## 📂 Project Setup

```bash
# Clone the repo
git clone https://github.com/your-username/kairali-match-makers.git

# Navigate into the project
cd kairali-match-makers

# Install dependencies
npm install

# Start development server
npm run dev
```

The dev server forwards `/api` to the backend on `http://localhost:3000`.

## 🔑 Environment Variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `VITE_API_KEY`, `VITE_AUTH_DOMAIN`, `VITE_PROJECT_ID`, `VITE_STORAGE_BUCKET`, `VITE_MESSAGING_SENDER_ID`, `VITE_APP_ID` | yes | Firebase web app settings |
| `VITE_API_URL` | no | API address, if it is not served from `/api` on the same site |

Everything starting with `VITE_` is visible in the browser. Never put a secret in one. The photo upload key belongs in the backend (`IMGBB_API_KEY`); delete any `VITE_IMGBB_API_KEY` that is still set.

## 📱 Mobile Number Login

Registration asks for a mobile number along with the email (one account per number). Members can then log in with either their email or their mobile number, plus their password. Members registered earlier, or through Google, add their number from **My Profile**. No SMS is sent; the number is not verified. Logging in with a number needs `FIREBASE_API_KEY` on the backend (see `backend/README.md`).

## ✏️ Before Going Live

- `src/data/siteConfig.js`: add the WhatsApp number and social media links. Empty ones stay hidden.
- `src/data/testimonials.js`: confirm each testimonial is real, or delete it. Photos are shown only with `imageVerified: true`; until then visitors see initials.
- `src/Pages/Legal/legalContent.js`: fill in the `[[highlighted]]` passages and have the text reviewed. Set `LEGAL_REVIEWED` to `true` only after that.

## 📍 Location Data

`src/data/locations` is generated from the `country-state-city` package, so that only the cities of the selected country are downloaded. After updating that package, keep the version equal to the backend's and run `npm run build:locations`.

## ✅ Checks

```bash
npm run lint
npm test
npm run build
```
