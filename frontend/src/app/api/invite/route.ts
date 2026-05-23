import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Invitation from "@/lib/models/Invitation";
import Room from "@/lib/models/Room";

// GET: Resolve a 6-character unique invitation code or fetch activity logs for an email
export async function GET(request: Request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const code = searchParams.get("code");
    const email = searchParams.get("email");

    if (email) {
      const emailLower = email.toLowerCase().trim();
      // Fetch latest 10 joining/invitation activities involving this user
      const activities = await Invitation.find({
        $or: [{ invitedEmail: emailLower }, { invitedBy: emailLower }]
      })
        .sort({ createdAt: -1 })
        .limit(10);

      return NextResponse.json({
        success: true,
        activities,
      });
    }

    if (!code) {
      return NextResponse.json(
        { message: "Missing invitation code or email parameter." },
        { status: 400 }
      );
    }

    // Find invitation record matching the code
    const invitation = await Invitation.findOne({ code: code.toUpperCase().trim() });

    if (!invitation) {
      return NextResponse.json(
        { message: "Invalid or expired invitation code." },
        { status: 404 }
      );
    }

    // Mark status as accepted
    invitation.status = "accepted";
    await invitation.save();

    // Fetch room language settings persistently
    const room = await Room.findOne({ roomId: invitation.roomId });
    const roomLanguage = room ? room.language : "javascript";

    return NextResponse.json({
      success: true,
      roomId: invitation.roomId,
      roomName: invitation.roomName,
      roomLanguage,
    });
  } catch (error: any) {
    console.error("❌ GET Invitation API Error:", error);
    return NextResponse.json(
      { message: "Database query failed during invitation validation." },
      { status: 500 }
    );
  }
}

// POST: Queue/Log email invitation and generate unique 6-character code
export async function POST(request: Request) {
  try {
    await dbConnect();

    const body = await request.json();
    const { roomId, roomName, invitedEmail, invitedBy, status } = body;

    if (!roomId || !roomName || !invitedEmail || !invitedBy) {
      return NextResponse.json(
        { message: "Missing required invitation fields (roomId, roomName, invitedEmail, invitedBy)." },
        { status: 400 }
      );
    }

    const emailLower = invitedEmail.toLowerCase().trim();

    // Check if invitation already exists for this room and email to prevent duplicates
    let invitation = await Invitation.findOne({ roomId, invitedEmail: emailLower });

    if (invitation) {
      // If it exists, ensure status is synced (e.g. upgraded to accepted)
      if (status && invitation.status !== status) {
        invitation.status = status;
        await invitation.save();
      }
      return NextResponse.json({
        success: true,
        message: "User room association already exists.",
        invitation,
      });
    }

    // Generate a unique 6-character invitation joining code
    const code = Math.random().toString(36).substring(2, 8).toUpperCase();

    // Create invitation record in MongoDB
    invitation = await Invitation.create({
      roomId,
      roomName,
      invitedEmail: emailLower,
      invitedBy: invitedBy.toLowerCase().trim(),
      code,
      status: status || "pending",
    });

    console.log(`✉️ User Room Joining Logged: User ${invitedEmail} linked to Room ${roomName} (${roomId}) with status ${status || "pending"}.`);

    return NextResponse.json({
      success: true,
      message: `Invitation successfully queued and logged in database! Joining Code: ${code}`,
      invitation: {
        id: invitation._id,
        roomId: invitation.roomId,
        roomName: invitation.roomName,
        invitedEmail: invitation.invitedEmail,
        invitedBy: invitation.invitedBy,
        code: invitation.code,
        status: invitation.status,
      },
    });
  } catch (error: any) {
    console.error("❌ Invitation API Route Error:", error);
    return NextResponse.json(
      { message: "Database connection failed during invitation logging." },
      { status: 500 }
    );
  }
}
