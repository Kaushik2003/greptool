# Stellar dApp - Next.js Documentation

> A modern, AI-powered Web3 application template for building and deploying smart contracts on the Stellar blockchain network.

---

## 📋 Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Features](#features)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Components Documentation](#components-documentation)
- [Hooks](#hooks)
- [API Routes](#api-routes)
- [Styling & Theming](#styling--theming)
- [Wallet Integration](#wallet-integration)
- [Development Workflow](#development-workflow)
- [Deployment](#deployment)
- [Environment Variables](#environment-variables)

---

## 🎯 Overview

This Next.js application is a production-ready template for building decentralized applications (dApps) on the Stellar blockchain. It features a modern Web3 UI with glassmorphic design, seamless wallet integration, and a robust architecture for smart contract interaction.

**Key Highlights:**
- Built with Next.js 14 App Router
- shadcn/ui component library for premium UI/UX
- Freighter wallet integration for Stellar
- TypeScript for type safety
- Tailwind CSS for styling
- Responsive and mobile-friendly design

---

## 🛠️ Tech Stack

### Core Framework
- **Next.js 14.2.21** - React framework with App Router
- **React 18.3.1** - UI library
- **TypeScript 5** - Type-safe JavaScript

### Blockchain Integration
- **@stellar/stellar-sdk 13.1.0** - Stellar blockchain SDK
- **@stellar/freighter-api 6.0.1** - Freighter wallet API

### UI Components & Styling
- **shadcn/ui** - Headless UI components
- **Tailwind CSS 3.4.1** - Utility-first CSS framework
- **lucide-react 0.563.0** - Icon library
- **class-variance-authority** - Component variant management
- **clsx & tailwind-merge** - Conditional class utilities

### Radix UI Primitives
- **@radix-ui/react-slot** - Slot primitive for flexible composition

---

## ✨ Features

### 🎨 **Modern Web3 UI**
- Glassmorphic cards with backdrop blur effects
- Animated gradient backgrounds and text
- Smooth transitions and hover effects
- Responsive design for all screen sizes
- Dark theme optimized for Web3 aesthetics

### 🔐 **Wallet Integration**
- **Freighter Wallet** support
- Auto-detect existing wallet connections
- Connection state management
- Transaction signing capabilities
- Multi-network support (Testnet, Mainnet, Futurenet)
- Inline wallet status in navbar

### 🚀 **Smart Contract Interaction**
- Template-driven contract calls
- API route architecture for backend operations
- Real-time feedback on transactions
- Error handling and validation
- Support for contract binding generation

### 🧩 **Component Architecture**
- Reusable shadcn/ui components
- Type-safe component props
- Composable design patterns
- Client-side and server-side rendering

### 📱 **User Experience**
- Loading states and spinners
- Success/error notifications
- Keyboard shortcuts (Enter to submit)
- Network status indicator
- Responsive mobile navigation

---

## 📁 Project Structure

```
nextjs-template/
├── app/                          # Next.js App Router
│   ├── api/                      # API Routes
│   │   └── contract/
│   │       └── hello/
│   │           └── route.ts      # Example contract interaction endpoint
│   ├── layout.tsx                # Root layout with Navbar
│   ├── page.tsx                  # Home page
│   └── globals.css               # Global styles and CSS variables
│
├── components/                   # React Components
│   ├── ui/                       # shadcn/ui components
│   │   ├── button.tsx           # Button component with variants
│   │   ├── card.tsx             # Card component suite
│   │   └── input.tsx            # Input component
│   ├── ConnectWallet.tsx        # Wallet connection component (deprecated)
│   ├── ContractDemo.tsx         # Smart contract interaction demo
│   └── Navbar.tsx               # Main navigation with wallet button
│
├── hooks/                        # Custom React Hooks
│   └── useWallet.ts             # Wallet connection hook
│
├── lib/                          # Utilities
│   └── utils.ts                 # Helper functions (cn utility)
│
├── public/                       # Static assets
│
├── next.config.mjs              # Next.js configuration
├── tailwind.config.ts           # Tailwind CSS configuration
├── tsconfig.json                # TypeScript configuration
├── postcss.config.mjs           # PostCSS configuration
└── package.json                 # Dependencies and scripts
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ or Bun runtime
- npm, yarn, or bun package manager
- Freighter wallet browser extension (for wallet features)

### Installation

1. **Clone the repository** (or use this template)
```bash
git clone <repository-url>
cd nextjs-template
```

2. **Install dependencies**
```bash
npm install
# or
bun install
```

3. **Run development server**
```bash
npm run dev
# or
bun dev
```

4. **Open in browser**
Navigate to [http://localhost:3000](http://localhost:3000)

### Available Scripts

```json
{
  "dev": "next dev",           // Start development server
  "build": "next build",       // Build for production
  "start": "next start",       // Start production server
  "lint": "next lint"          // Run ESLint
}
```

---

## 🧩 Components Documentation

### **Navbar** (`components/Navbar.tsx`)

The main navigation component with integrated wallet connection.

**Features:**
- Sticky positioning with backdrop blur
- Animated logo with gradient glow
- Navigation links (Contracts, Docs, Explorer)
- Network indicator (Testnet/Mainnet)
- Inline wallet connect button with status
- GitHub link
- Fully responsive

**States:**
- Loading: Shows spinner while checking wallet
- Connected: Displays truncated wallet address
- Disconnected: Shows "Connect" button

**Props:** None (uses `useWallet` hook internally)

---

### **ContractDemo** (`components/ContractDemo.tsx`)

Interactive component for testing smart contract methods.

**Features:**
- Input field for contract parameters
- Real-time contract execution
- Loading states during async calls
- Success/error result display
- Keyboard support (Enter to submit)
- Helpful hints for new users

**State Management:**
```typescript
const [input, setInput] = useState('')        // User input
const [result, setResult] = useState(null)    // Contract result
const [loading, setLoading] = useState(false) // Loading state
const [error, setError] = useState(null)      // Error messages
```

**API Integration:**
Calls `/api/contract/hello?name={input}` endpoint

---

### **ConnectWallet** (`components/ConnectWallet.tsx`)

*Note: This component is currently not used in the UI. Wallet connection is handled in the Navbar.*

Standalone wallet connection card component with:
- Connection status indicator
- Address display
- Connect/disconnect buttons
- Error handling

---

### **shadcn/ui Components**

#### **Button** (`components/ui/button.tsx`)
Versatile button component with multiple variants:

**Variants:**
- `default` - Primary button
- `destructive` - Danger/delete actions
- `outline` - Outlined button
- `secondary` - Secondary actions
- `ghost` - Minimal button
- `link` - Link-styled button
- `web3` - Special gradient button for Web3 actions ✨

**Sizes:** `default`, `sm`, `lg`, `icon`

**Usage:**
```tsx
<Button variant="web3" size="sm">
  Connect Wallet
</Button>
```

#### **Card** (`components/ui/card.tsx`)
Card component suite for content containers:

**Components:**
- `Card` - Main container
- `CardHeader` - Header section
- `CardTitle` - Title text
- `CardDescription` - Subtitle/description
- `CardContent` - Main content area
- `CardFooter` - Footer section

**Usage:**
```tsx
<Card>
  <CardHeader>
    <CardTitle>Title</CardTitle>
    <CardDescription>Description</CardDescription>
  </CardHeader>
  <CardContent>Content here</CardContent>
</Card>
```

#### **Input** (`components/ui/input.tsx`)
Styled input component with focus states and dark theme support.

---

## 🪝 Hooks

### **useWallet** (`hooks/useWallet.ts`)

Custom React hook for managing Freighter wallet connection.

**Returns:**
```typescript
{
  isConnected: boolean          // Connection status
  address: string | null        // Wallet address
  isLoading: boolean           // Loading state
  error: string | null         // Error message
  connect: () => Promise<string>           // Connect function
  disconnect: () => void                   // Disconnect function
  signTransaction: (txXDR, network) => Promise<string>  // Sign tx
}
```

**Supported Networks:**
- `TESTNET` - Test SDF Network
- `PUBLIC` - Public Global Stellar Network (Mainnet)
- `FUTURENET` - Test SDF Future Network

**Usage:**
```tsx
const { isConnected, address, connect, disconnect } = useWallet();

const handleConnect = async () => {
  try {
    await connect();
    console.log('Connected!');
  } catch (err) {
    console.error('Failed:', err);
  }
};
```

**Features:**
- Auto-check connection on mount
- Persistent state management
- Error handling
- Transaction signing capabilities

---

## 🔌 API Routes

### **GET /api/contract/hello**

Example API route for read-only contract interactions.

**Query Parameters:**
- `name` (string) - Parameter to pass to contract

**Response:**
```typescript
{
  result: string | array | object,
  success: boolean,
  note?: string  // Helper message
}
```

**Error Response:**
```typescript
{
  error: string,
  success: false,
  hint?: string  // Troubleshooting hint
}
```

**Current Implementation:**
Returns placeholder data until contract bindings are generated.

---

### **POST /api/contract/hello**

Example API route for state-modifying contract methods.

**Request Body:**
```json
{
  "params": {
    // Contract parameters
  }
}
```

**Response:**
```typescript
{
  result: any,
  success: boolean
}
```

**Notes:**
- Use POST for methods that modify blockchain state
- Requires transaction signing
- Currently returns placeholder response

---

## 🎨 Styling & Theming

### **Design System**

The application uses a custom dark theme optimized for Web3:

**Color Palette:**
- **Primary:** Purple gradient (`#9333ea` → `#ec4899`)
- **Background:** Deep gray (`#030712`)
- **Cards:** Semi-transparent dark gray with backdrop blur
- **Accents:** Purple, pink, blue, green (for status indicators)
- **Text:** White with gray variations for hierarchy

### **CSS Variables**

Defined in `app/globals.css`:

```css
:root {
  --background: #030712;
  --foreground: #f9fafb;
  
  --card: 17 24 39;
  --primary: 147 51 234;
  --secondary: 31 41 55;
  --destructive: 239 68 68;
  
  --border: 31 41 55;
  --input: 55 65 81;
  --ring: 147 51 234;
  --radius: 0.5rem;
}
```

### **Custom Utilities**

**Animated Gradient:**
```css
.animate-gradient {
  background-size: 200% 200%;
  animation: gradient 8s ease infinite;
}
```

**Glassmorphism:**
- `backdrop-blur-sm/xl` - Blur effects
- `bg-opacity` variations - Transparency
- Border gradients for glow effects

### **Tailwind Configuration**

Extended colors, radii, and utilities in `tailwind.config.ts` for shadcn/ui compatibility.

---

## 🔐 Wallet Integration

### **Freighter Wallet**

The application uses Freighter as the primary wallet provider.

**Installation:**
- Chrome: [Freighter Extension](https://www.freighter.app/)
- Firefox: Available on Firefox Add-ons

**Connection Flow:**

1. User clicks "Connect" button in navbar
2. `useWallet` hook calls `setAllowed()` from Freighter API
3. Freighter prompts user for permission
4. On approval, `getAddress()` retrieves wallet address
5. Component updates with connected state

**Disconnection:**
- Client-side state reset
- Freighter connection persists (browser extension level)

**Transaction Signing:**
```typescript
const signedTx = await signTransaction(
  transactionXDR,
  'TESTNET'  // or 'PUBLIC', 'FUTURENET'
);
```

---

## 🛠️ Development Workflow

### **Adding a New Component**

1. Create component in `components/` directory
2. Use TypeScript for type safety
3. Import and use shadcn/ui components
4. Follow existing patterns for consistency

Example:
```tsx
'use client';

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function MyComponent() {
  return (
    <Card>
      <Button variant="web3">Action</Button>
    </Card>
  );
}
```

### **Adding a New API Route**

1. Create file in `app/api/` directory
2. Export GET, POST, or other HTTP methods
3. Use `NextResponse` for responses

Example:
```typescript
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const param = searchParams.get('param');
    
    // Process request
    const result = await processData(param);
    
    return NextResponse.json({ result, success: true });
  } catch (error) {
    return NextResponse.json(
      { error: error.message, success: false },
      { status: 500 }
    );
  }
}
```

### **Integrating Contract Bindings**

After deploying a smart contract and generating bindings:

1. Bindings will be available at `@/bindings/src`
2. Update API routes to import the Client
3. Configure with network settings
4. Call contract methods through the Client

Example (after bindings generation):
```typescript
import { Client, networks } from '@/bindings/src';

const contract = new Client({
  ...networks.testnet,
  rpcUrl: 'https://soroban-testnet.stellar.org:443',
});

const result = await contract.myMethod({ param: value });
```

---

## 🚢 Deployment

### **Vercel (Recommended)**

1. Push code to GitHub
2. Import project in Vercel dashboard
3. Configure environment variables (if any)
4. Deploy

**Or use Vercel CLI:**
```bash
npm i -g vercel
vercel
```

### **Docker**

The app is configured for containerized deployment:

```bash
npm run build
npm run start
```

The `output: 'standalone'` in `next.config.mjs` enables Docker-friendly builds.

### **Static Export**

For static hosting:

1. Modify `next.config.mjs`:
```js
const nextConfig = {
  output: 'export',
  // ... other config
};
```

2. Build:
```bash
npm run build
```

Static files will be in `out/` directory.

---

## 🔑 Environment Variables

Currently, no environment variables are required for basic functionality.

**For production deployments, consider adding:**

```env
# Network Configuration
NEXT_PUBLIC_STELLAR_NETWORK=TESTNET
NEXT_PUBLIC_RPC_URL=https://soroban-testnet.stellar.org:443

# Contract Addresses (after deployment)
NEXT_PUBLIC_CONTRACT_ID=your_contract_id_here

# Optional: Analytics
NEXT_PUBLIC_GA_ID=your_google_analytics_id
```

Create `.env.local` file in root directory (not committed to git).

---

## 📝 Notes for AI Code Generation

This template is designed to serve as a pattern for AI-assisted development:

### **Contract Method Generation**

When generating code for specific contract methods:

1. Use `ContractDemo.tsx` as the pattern
2. Create similar components for each contract method
3. Name components descriptively (e.g., `TransferTokens.tsx`)
4. Follow the same state management pattern
5. Update API routes to match contract bindings

### **API Route Patterns**

The example routes in `app/api/contract/hello/route.ts` contain:
- Detailed comments explaining purpose
- Error handling patterns
- Response format templates
- Placeholder logic that shows intended structure

Use these as templates when generating binding-specific routes.

### **Type Safety**

- All components use TypeScript
- Props interfaces should be explicitly defined
- Use type inference where possible
- Avoid `any` type

---

## 🤝 Contributing Guidelines

When modifying this template:

1. **Maintain consistency** with existing patterns
2. **Update documentation** when adding features
3. **Test wallet integration** on Testnet first
4. **Follow shadcn/ui patterns** for new components
5. **Use TypeScript strictly** - no implicit any
6. **Keep mobile responsive** - test on small screens
7. **Optimize performance** - lazy load where appropriate

---

## 📚 Resources

### **Stellar Documentation**
- [Stellar Docs](https://developers.stellar.org/)
- [Soroban (Smart Contracts)](https://soroban.stellar.org/)
- [Freighter Wallet](https://www.freighter.app/)

### **Framework Documentation**
- [Next.js 14](https://nextjs.org/docs)
- [React 18](https://react.dev/)
- [Tailwind CSS](https://tailwindcss.com/)
- [shadcn/ui](https://ui.shadcn.com/)

### **Component Libraries**
- [Radix UI](https://www.radix-ui.com/)
- [Lucide Icons](https://lucide.dev/)

---

## 📄 License

This template is provided as-is for use in Stellar blockchain development projects.

---

## 🙋 Support

For issues or questions:
1. Check the documentation above
2. Review existing components for patterns
3. Consult Stellar/Soroban documentation
4. Check Next.js documentation for framework-specific issues

---

**Built with ❤️ for the Stellar ecosystem**

*Last Updated: February 7, 2026*
