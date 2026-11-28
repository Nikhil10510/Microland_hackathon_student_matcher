# SquadUp — Student Team Matcher

A React + TypeScript + Capacitor 8 mobile & web app backed by a Node.js / Express + Prisma API.

```
├── src/        React 19 + TypeScript mobile-first UI (Explore, Team Finder, QR Join, Profile)
├── android/    Capacitor 8 native Android project (biometric lock, QR scanner, push guard)
└── backend/    Express + Prisma ORM API (SQLite locally, Groq tool-calling agent, 508-user seed)
```

## Run locally

**1. Backend**
```bash
cd backend
npm install
cp .env.example .env        # optional: add GROQ_API_KEY
npx prisma generate
npx prisma db push
node prisma/seed.js         # seeds 508 builders + 10 projects (demo@squadup.dev / demo1234)
npm start                   # http://localhost:5000
```

**2. Web**
```bash
npm install
cp .env.example .env        # set VITE_API_URL (http://localhost:5000 for web, LAN IP for phone)
npm run dev                 # http://localhost:5173
```

**3. Android**
```bash
npm run build
npx cap sync android
npx cap open android
```
Or run `./gradlew assembleDebug` inside `android/`.



SquadUp/
├── README.md                    How to set up, run, and navigate the project
├── .gitignore
├── .github/
│   └── workflows/               Build and test automation
│
├── web/                         Shared UI for desktop browsers and Android
│   ├── package.json
│   ├── package-lock.json
│   ├── index.html
│   ├── vite.config.ts
│   ├── public/                  Static files such as the favicon
│   └── src/
│       ├── main.tsx             Starts React
│       ├── App.tsx              Routes, navigation, and session gate
│       ├── pages/
│       │   ├── AuthPage.tsx
│       │   ├── ProfilePage.tsx
│       │   ├── ProjectsPage.tsx
│       │   ├── ProjectDetailsPage.tsx
│       │   ├── JoinTeamPage.tsx
│       │   └── TeamFinderPage.tsx
│       ├── components/          UI reused across screens
│       ├── api/                 HTTP client and calls to the backend
│       ├── session/             Frontend sign-in state and token storage
│       ├── offline/             Cached reads and cache cleanup
│       ├── native/              React code that calls phone capabilities
│       │   └── biometric/       App lock and unlock screen
│       ├── theme/               Theme preference, hook, and toggle
│       ├── styles.css
│       └── types.ts             Shared frontend data types
│
├── backend/                     Express API and database access
│   ├── package.json
│   ├── package-lock.json
│   ├── .env.example             Database, JWT, and optional AI settings
│   ├── prisma/
│   │   ├── schema.prisma        Database tables and relationships
│   │   └── seed.js              Demo students and projects
│   └── src/
│       ├── server.js            Starts Express and registers routes
│       ├── db.js                Shared Prisma database client
│       ├── middleware/
│       │   └── requireAuth.js   Verifies the session for protected routes
│       ├── routes/
│       │   ├── auth.js          Signup and login
│       │   ├── profiles.js      Read and edit student profiles
│       │   ├── projects.js      Browse, create, view, and join projects
│       │   ├── teamFinder.js    Request a team plan and approve drafts
│       │   └── inbox.js         Read received invitations
│       └── services/
│           ├── matching.js      Rank students against required skills
│           └── teamPlanner.js   Build a plan using AI or the fallback
│
├── android/                     Capacitor Android Studio project
├── capacitor.config.ts          Connects the web build to the Android shell
└── docs/
    └── architecture.md          App flow and database diagram