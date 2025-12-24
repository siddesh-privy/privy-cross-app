import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { walletId, signaturePayload, authorizationSignature } = body;

    if (!walletId || !signaturePayload || !authorizationSignature) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // App credentials - in production, these should be environment variables
    const appId = process.env.PRIVY_APP_ID || "cmji7dc4s01zel60cpgjtzp4o";
    const appSecret = process.env.PRIVY_APP_SECRET;

    if (!appSecret) {
      return NextResponse.json(
        { error: "PRIVY_APP_SECRET not configured" },
        { status: 500 }
      );
    }

    // Step 4: Send the request to the Privy API with the signature
    console.log("Sending request to Privy API:", signaturePayload.url);
    console.log(
      "Request body:",
      JSON.stringify(signaturePayload.body, null, 2)
    );

    const response = await fetch(signaturePayload.url, {
      method: signaturePayload.method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${Buffer.from(`${appId}:${appSecret}`).toString(
          "base64"
        )}`,
        "privy-app-id": appId,
        "privy-authorization-signature": authorizationSignature,
      },
      body: JSON.stringify(signaturePayload.body),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("Privy API error response:", {
        status: response.status,
        data,
      });
      return NextResponse.json(
        {
          error: data.error || data.message || "Failed to send transaction",
          code: data.code,
          details: data,
        },
        { status: response.status }
      );
    }

    console.log("Transaction successful:", data);
    return NextResponse.json(data);
  } catch (error) {
    console.error("Server error:", error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Internal server error",
      },
      { status: 500 }
    );
  }
}
