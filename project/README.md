# TradeX - Crypto Trading Platform

A demo cryptocurrency trading platform built with React, TypeScript, Firebase Authentication, and Firestore.

## Features

- User authentication (signup, login, logout) with Firebase Auth
- Persistent sessions across page refreshes
- Demo trading with $10,000 starting balance
- Buy and sell cryptocurrencies
- Track portfolio and trade history
- Responsive design with dark theme

## Tech Stack

- **Frontend**: React 18 + TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **Backend**: Firebase (Auth + Firestore)

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

1. Clone or download this project
2. Install dependencies:
   ```bash
   npm install
   ```

3. Update Firebase config in `src/lib/firebase.ts` with your own Firebase project credentials if needed.

4. Start the development server:
   ```bash
   npm run dev
   ```

5. Build for production:
   ```bash
   npm run build
   ```

## Deploying to Vercel

### Option 1: Deploy via Vercel CLI

1. Install Vercel CLI:
   ```bash
   npm i -g vercel
   ```

2. Deploy:
   ```bash
   vercel
   ```

### Option 2: Deploy via GitHub

1. Push this repository to GitHub
2. Go to [vercel.com](https://vercel.com)
3. Import your GitHub repository
4. Vercel will auto-detect the Vite framework and deploy

### Option 3: Deploy via Drag & Drop

1. Run `npm run build` to create the `dist` folder
2. Go to [vercel.com](https://vercel.com)
3. Drag and drop the `dist` folder to deploy

## Firebase Setup

The Firebase config is already set up. If you want to use your own Firebase project:

1. Create a new Firebase project at [firebase.google.com](https://firebase.google.com)
2. Enable Authentication > Email/Password
3. Create a Firestore database
4. Update the config in `src/lib/firebase.ts`

### Firestore Security Rules

For testing, use these rules (allows all authenticated users):
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

For production, use stricter rules that check user ownership.

## Available Cryptocurrencies

- Bitcoin (BTC)
- Ethereum (ETH)
- Solana (SOL)
- Ripple (XRP)
- Cardano (ADA)
- Polkadot (DOT)
- Chainlink (LINK)
- Avalanche (AVAX)

## License

MIT
