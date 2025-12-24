"use client";
import { usePrivy, useAuthorizationSignature } from "@privy-io/react-auth";
import { useState } from "react";
import {
  Connection,
  PublicKey,
  SystemProgram,
  Transaction,
} from "@solana/web3.js";

interface TransactionResult {
  method: string;
  data: {
    hash: string;
    caip2: string;
    transaction_id?: string;
  };
}

export default function Home() {
  const { ready, authenticated, user, login, logout } = usePrivy();
  const { generateAuthorizationSignature } = useAuthorizationSignature();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TransactionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!ready) {
    return <div className="p-8">Loading...</div>;
  }

  const sendZeroValueTransaction = async () => {
    try {
      setLoading(true);
      setError(null);
      setResult(null);

      // Find the Solana wallet
      const solanaWallet = user?.linkedAccounts?.find(
        (account) =>
          account.type === "wallet" &&
          account.walletClientType === "privy" &&
          account.chainType === "solana"
      );

      if (!solanaWallet || solanaWallet.type !== "wallet") {
        throw new Error("No Solana wallet found. Please create one first.");
      }

      const walletId = solanaWallet.id;
      console.log("Using Solana wallet:", walletId);

      // Create a 0.00001 SOL transaction
      const connection = new Connection(
        "https://api.devnet.solana.com",
        "finalized" // Use finalized for more reliable blockhash
      );

      // Get the most recent blockhash with finalized commitment
      const { blockhash, lastValidBlockHeight } =
        await connection.getLatestBlockhash("finalized");
      console.log(
        "Using blockhash:",
        blockhash,
        "valid until block:",
        lastValidBlockHeight
      );

      // Create a 0.00001 SOL transfer to self
      const lamportsToSend = 10000; // 0.00001 SOL = 10,000 lamports
      console.log(
        `Creating transaction to send ${lamportsToSend} lamports (0.00001 SOL)`
      );

      const transaction = new Transaction({
        feePayer: new PublicKey(solanaWallet.address),
        recentBlockhash: blockhash,
      }).add(
        SystemProgram.transfer({
          fromPubkey: new PublicKey(solanaWallet.address),
          toPubkey: new PublicKey(solanaWallet.address),
          lamports: lamportsToSend, // 0.00001 SOL
        })
      );

      // Serialize the transaction to base64
      const serializedTransaction = transaction
        .serialize({ requireAllSignatures: false })
        .toString("base64");

      console.log("Serialized transaction:", serializedTransaction);

      // Step 1: Construct the signature payload
      const signaturePayload = {
        version: 1 as const,
        url: `https://api.privy.io/v1/wallets/${walletId}/rpc`,
        method: "POST" as const,
        headers: {
          "privy-app-id": "cmji7dc4s01zel60cpgjtzp4o",
        },
        body: {
          method: "signAndSendTransaction",
          caip2: "solana:EtWTRABZaYq6iMfeYKouRu166VU2xqa1", // Solana Devnet
          params: {
            transaction: serializedTransaction,
            encoding: "base64",
          },
        },
      };

      console.log("Signature payload:", signaturePayload);

      // Step 2: Sign the request using the utility method
      const authorizationSignature = await generateAuthorizationSignature(
        signaturePayload
      );

      console.log("Authorization signature generated", authorizationSignature);

      // Step 3: Send to backend API route
      const response = await fetch("/api/send-transaction", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          walletId,
          signaturePayload,
          authorizationSignature: authorizationSignature.signature,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to send transaction");
      }

      console.log("Transaction result:", data);
      setResult(data);
    } catch (err: unknown) {
      console.error("Error:", err);
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen p-8 bg-gray-50">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">
          Privy Transaction Demo (0.00001 SOL)
        </h1>

        {authenticated ? (
          <div className="space-y-4">
            <div className="bg-white p-6 rounded-lg shadow">
              <h2 className="text-xl font-semibold mb-4">User Info</h2>
              <p className="text-sm text-gray-600">User ID: {user?.id}</p>
              <div className="mt-4">
                <h3 className="font-medium mb-2">Wallets:</h3>
                {user?.linkedAccounts
                  ?.filter((account) => account.type === "wallet")
                  .map((wallet, i) => {
                    if (wallet.type !== "wallet") return null;
                    return (
                      <div key={i} className="text-sm text-gray-600 mb-1">
                        {wallet.chainType}: {wallet.address}
                      </div>
                    );
                  })}
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow">
              <h2 className="text-xl font-semibold mb-4">
                Send 0.00001 SOL Transaction
              </h2>
              <p className="text-sm text-gray-600 mb-4">
                This will create a Solana transaction sending 0.00001 SOL to
                yourself, sign it using the Privy utility method, and send it to
                the Privy API.
              </p>
              <button
                onClick={sendZeroValueTransaction}
                disabled={loading}
                className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                {loading ? "Sending..." : "Send Transaction"}
              </button>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 p-4 rounded-lg">
                <h3 className="font-semibold text-red-800 mb-2">Error:</h3>
                <p className="text-sm text-red-600">{error}</p>
              </div>
            )}

            {result && (
              <div className="bg-green-50 border border-green-200 p-4 rounded-lg">
                <h3 className="font-semibold text-green-800 mb-2">Success!</h3>
                <pre className="text-xs text-green-600 overflow-auto">
                  {JSON.stringify(result, null, 2)}
                </pre>
              </div>
            )}

            <button
              onClick={logout}
              className="bg-gray-600 text-white px-6 py-2 rounded-lg hover:bg-gray-700"
            >
              Logout
            </button>
          </div>
        ) : (
          <button
            onClick={login}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
          >
            Login
          </button>
        )}
      </div>
    </div>
  );
}
