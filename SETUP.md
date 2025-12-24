# Privy Zero-Value Transaction Demo

This demo shows how to use Privy's authorization signature utility methods to sign and send a zero-value Solana transaction.

## Architecture

The implementation follows the signing flow from Privy's documentation:

1. **Frontend** (`app/page.tsx`):
   - Creates a zero-value Solana transaction
   - Constructs a signature payload with version, URL, method, headers, and body
   - Signs the payload using `generateAuthorizationSignature` from the `useAuthorizationSignature` hook
   - Sends the signed payload to the backend API route

2. **Backend API Route** (`app/api/send-transaction/route.ts`):
   - Receives the signature payload and authorization signature
   - Proxies the request to Privy's API
   - Includes the signature in the `privy-authorization-signature` header
   - Returns the response to the frontend

## Setup

### 1. Environment Variables

Create a `.env.local` file in the root directory:

```bash
NEXT_PUBLIC_PRIVY_APP_ID=cmji7dc4s01zel60cpgjtzp4o
PRIVY_APP_SECRET=your-privy-app-secret-here
```

**Important:** Replace `your-privy-app-secret-here` with your actual Privy app secret from the Privy dashboard.

### 2. Install Dependencies

Dependencies should already be installed, but if needed:

```bash
pnpm install
```

### 3. Configure Authorization Keys

Make sure you have authorization keys configured in your Privy dashboard:
1. Go to your Privy dashboard
2. Navigate to Settings → Authorization Keys
3. Create or verify you have an authorization key configured

## Running the Demo

1. Start the development server:

```bash
pnpm dev
```

2. Open http://localhost:3000 in your browser

3. Click "Login" to authenticate with Privy

4. After login, you'll see:
   - Your user information
   - Your connected wallets (including the Solana wallet)
   - A "Send Transaction" button

5. Click "Send Transaction" to:
   - Create a zero-value Solana transaction (transfer 0 lamports to self)
   - Sign the request using the utility method
   - Send it to the Privy API
   - Display the transaction result

## How It Works

### 1. Transaction Creation

The app creates a simple Solana transaction that transfers 0 lamports from the wallet to itself:

```typescript
const transaction = new Transaction({
  feePayer: new PublicKey(walletId),
  recentBlockhash: blockhash,
}).add(
  SystemProgram.transfer({
    fromPubkey: new PublicKey(walletId),
    toPubkey: new PublicKey(walletId),
    lamports: 0,
  })
);
```

### 2. Signature Payload Construction

The payload includes all required fields:

```typescript
const signaturePayload = {
  version: 1,
  url: `https://api.privy.io/v1/wallets/${walletId}/rpc`,
  method: "POST",
  headers: {
    "privy-app-id": "cmji7dc4s01zel60cpgjtzp4o",
  },
  body: {
    method: "signAndSendTransaction",
    caip2: "solana:EtWTRABZaYq6iMfeYKouRu166VU2xqa1",
    params: {
      transaction: serializedTransaction,
      encoding: "base64",
    },
  },
};
```

### 3. Request Signing

The utility method signs the payload:

```typescript
const authorizationSignature = await generateAuthorizationSignature(
  signaturePayload
);
```

### 4. Backend Proxy

The backend receives the signature and forwards it to Privy's API:

```typescript
const response = await fetch(
  `https://api.privy.io/v1/wallets/${walletId}/rpc`,
  {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${btoa(`${appId}:${appSecret}`)}`,
      'privy-app-id': appId,
      'privy-authorization-signature': authorizationSignature,
    },
    body: JSON.stringify(signaturePayload.body),
  }
);
```

## Key Features

- ✅ Uses Privy's `useAuthorizationSignature` hook for client-side signing
- ✅ Properly constructs the signature payload with all required fields
- ✅ Demonstrates the complete flow from frontend to Privy API
- ✅ Handles both Solana and Ethereum wallets
- ✅ Displays transaction results and errors

## Testing

The transaction is sent to Solana Devnet (`solana:EtWTRABZaYq6iMfeYKouRu166VU2xqa1`), so you can verify transactions on:

https://explorer.solana.com/?cluster=devnet

## Troubleshooting

### "No Solana wallet found"

Make sure Solana wallet creation is enabled in `app/providers.tsx`:

```typescript
embeddedWallets: {
  solana: {
    createOnLogin: "users-without-wallets",
  },
}
```

### "Authorization signature verification failed"

- Verify your authorization keys are configured in the Privy dashboard
- Ensure the user is authenticated before attempting to sign
- Check that the signature payload matches the actual request being sent

### TypeScript Errors

Run `pnpm install` to ensure all dependencies are properly installed, including `@solana/web3.js`.

## Additional Resources

- [Privy Documentation - Signing with Utility Functions](https://docs.privy.io/controls/authorization-keys/using-owners/sign/signing-with-utility-functions)
- [Privy Documentation - signAndSendTransaction](https://docs.privy.io/reference/wallets/solana/rpc/sign-and-send-transaction)
- [Solana Web3.js Documentation](https://solana-labs.github.io/solana-web3.js/)

