"use client";

import { PrivyProvider } from "@privy-io/react-auth";

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <PrivyProvider
      appId="cmji7dc4s01zel60cpgjtzp4o"
      config={{
        // Create embedded wallets for users who don't have a wallet
        embeddedWallets: {
          ethereum: {
            createOnLogin: "users-without-wallets",
          },
        },
        loginMethodsAndOrder: {
          primary: ["privy:cm04asygd041fmry9zmcyn5o5"],
        },
      }}
    >
      {children}
    </PrivyProvider>
  );
}
