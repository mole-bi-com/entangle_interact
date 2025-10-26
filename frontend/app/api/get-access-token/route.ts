import { NextResponse } from 'next/server';

export async function POST() {
  try {
    const HEYGEN_API_KEY = process.env.HEYGEN_API_KEY;
    
    if (!HEYGEN_API_KEY) {
      return NextResponse.json(
        { error: "API key is missing from environment variables" },
        { status: 500 }
      );
    }
    
    const baseApiUrl = process.env.NEXT_PUBLIC_BASE_API_URL || 'https://api.heygen.com';
    const url = `${baseApiUrl}/v1/streaming.create_token`;
    

    const res = await fetch(url, {
      method: "POST",
      headers: {
        "x-api-key": HEYGEN_API_KEY,
        "Content-Type": "application/json",
      },
    });

    if (!res.ok) {
      const errorText = await res.text();
      return NextResponse.json(
        { error: `HeyGen API error: ${res.status} ${res.statusText}` },
        { status: res.status }
      );
    }

    const data = await res.json();
    
    if (!data?.data?.token) {
      return NextResponse.json(
        { error: "Invalid response from HeyGen API" },
        { status: 500 }
      );
    }

    return new Response(data.data.token, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain',
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to retrieve access token" },
      { status: 500 }
    );
  }
}
