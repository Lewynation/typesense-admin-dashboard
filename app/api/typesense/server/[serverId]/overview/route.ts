import typesense from "@/typesense/instance";
import { NextRequest, NextResponse } from "next/server";

/** Polled by the overview page. */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ serverId: string }> },
) {
  const { serverId } = await params;
  try {
    // Throws or returns null unless the server belongs to the signed in user.
    const client = await typesense.getInstance(serverId);
    if (!client) {
      return NextResponse.json({ error: "Server not found" }, { status: 404 });
    }
    return NextResponse.json(await client.getOverview(), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    const isUnauthorized =
      error instanceof Error && error.message === "UNAUTHORIZED";
    return NextResponse.json(
      { error: isUnauthorized ? "Unauthorized" : "Failed to read the server" },
      { status: isUnauthorized ? 401 : 500 },
    );
  }
}
