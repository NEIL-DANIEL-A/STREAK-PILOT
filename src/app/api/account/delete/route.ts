import { NextResponse } from "next/server";
import { createAuthAdminClient, getAuthenticatedServerContext } from "@/lib/amplify/server";

export async function DELETE() {
  const { user, error: authError } = await getAuthenticatedServerContext();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: authError || "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const admin = createAuthAdminClient();
    const { error } = await admin.deleteUser({ userId: user.id });

    if (error) {
      return NextResponse.json(
        { ok: false, error: error.message || "Failed to delete account" },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Account deletion error:", err);
    return NextResponse.json(
      { ok: false, error: "Unexpected error deleting account" },
      { status: 500 }
    );
  }
}
