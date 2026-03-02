import { NextRequest, NextResponse } from "next/server";

interface PixelEventPayload {
  event_name: string;
  visitor_id: string;
  session_id: string;
  timestamp?: string;
  page_url?: string;
  referrer?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  utm_term?: string;
  properties?: Record<string, unknown>;
  revenue?: number;
  currency?: string;
  order_id?: string;
  user_agent?: string;
}

export async function POST(request: NextRequest) {
  try {
    const apiKey = request.headers.get("x-api-key");

    if (!apiKey) {
      return NextResponse.json(
        { error: "Missing API key" },
        { status: 401 }
      );
    }

    // Validate API key and resolve tenant
    let tenantId: string;
    try {
      const { validateTenantApiKey } = await import("@attribridge/db");
      const tenant = await validateTenantApiKey(apiKey);
      if (!tenant) {
        return NextResponse.json(
          { error: "Invalid API key" },
          { status: 403 }
        );
      }
      tenantId = tenant.id;
    } catch (error) {
      console.error("API key validation error:", error);
      return NextResponse.json(
        { error: "Authentication failed" },
        { status: 500 }
      );
    }

    const payload: PixelEventPayload = await request.json();

    // Basic validation
    if (!payload.event_name || !payload.visitor_id || !payload.session_id) {
      return NextResponse.json(
        { error: "Missing required fields: event_name, visitor_id, session_id" },
        { status: 400 }
      );
    }

    // Enrich event with server-side data
    const enrichedEvent = {
      ...payload,
      tenant_id: tenantId,
      timestamp: payload.timestamp ?? new Date().toISOString(),
      server_timestamp: new Date().toISOString(),
      ip_address: request.headers.get("x-forwarded-for") ?? request.headers.get("x-real-ip"),
      user_agent: payload.user_agent ?? request.headers.get("user-agent"),
    };

    // Push to Redis buffer for batch processing
    try {
      const { pushToEventBuffer } = await import("@attribridge/db");
      await pushToEventBuffer(enrichedEvent);
    } catch (error) {
      console.error("Failed to buffer pixel event:", error);
      // Still return 204 to avoid blocking the client pixel
      // Events can be recovered from request logs
    }

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("Pixel webhook error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// Handle CORS preflight for cross-origin pixel requests
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, x-api-key",
      "Access-Control-Max-Age": "86400",
    },
  });
}
