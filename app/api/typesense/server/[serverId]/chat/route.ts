import { ChatRequest } from "@/lib/chat_request";
import typesense from "@/typesense/instance";
import { NextRequest, NextResponse } from "next/server";

/** Passes a chat question to Typesense, streaming the answer if asked to. */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ serverId: string }> },
) {
  const { serverId } = await params;
  try {
    // Throws or returns null unless the server belongs to the signed in user.
    const client = await typesense.getInstance(serverId);
    if (!client) {
      return NextResponse.json(
        { message: "Server not found" },
        { status: 404 },
      );
    }
    const chatRequest: ChatRequest = await request.json();
    const response = await client.chat(chatRequest, request.signal);
    return new Response(response.body, {
      status: response.status,
      headers: {
        "Content-Type":
          response.headers.get("Content-Type") ?? "application/json",
        "Cache-Control": "no-store, no-transform",
        // Keeps nginx from holding back a streamed answer.
        "X-Accel-Buffering": "no",
      },
    });
  } catch (error) {
    if (request.signal.aborted) return new Response(null, { status: 499 });
    const isUnauthorized =
      error instanceof Error && error.message === "UNAUTHORIZED";
    return NextResponse.json(
      {
        message: isUnauthorized
          ? "Unauthorized"
          : "Couldn't reach the Typesense server",
      },
      { status: isUnauthorized ? 401 : 502 },
    );
  }
}
