import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Room from "@/lib/models/Room";
import Invitation from "@/lib/models/Invitation";
import User from "@/lib/models/User";


// GET: Fetch all recent rooms created by or invited to the user, or a single room by roomId
export async function GET(request: Request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const roomId = searchParams.get("roomId");

    if (roomId) {
      const room = await Room.findOne({ roomId });
      if (!room) {
        return NextResponse.json(
          { success: false, message: "Room not found." },
          { status: 404 }
        );
      }
      return NextResponse.json({
        success: true,
        room,
      });
    }

    const email = searchParams.get("email")?.toLowerCase().trim();

    if (!email) {
      return NextResponse.json(
        { message: "Missing email parameter." },
        { status: 400 }
      );
    }

    // 1. Find rooms created by the user
    const createdRooms = await Room.find({ creatorEmail: email }).sort({ createdAt: -1 });

    // 2. Find rooms where the user was invited (accepted or pending)
    const invitations = await Invitation.find({ invitedEmail: email });
    const invitedRoomIds = invitations.map((invite) => invite.roomId);

    // 3. Query details of those invited rooms
    const invitedRooms = await Room.find({ roomId: { $in: invitedRoomIds } }).sort({ createdAt: -1 });

    // Gather unique roomIds
    const roomIds = Array.from(
      new Set([...createdRooms.map((r) => r.roomId), ...invitedRooms.map((r) => r.roomId)])
    );

    // Fetch all invitations related to these rooms to identify all people in them
    const allInvitations = await Invitation.find({ roomId: { $in: roomIds } });

    // Gather unique user emails across creators and invitees
    const allEmails = Array.from(
      new Set([
        ...createdRooms.map((r) => r.creatorEmail),
        ...invitedRooms.map((r) => r.creatorEmail),
        ...allInvitations.map((i) => i.invitedEmail),
      ])
    );

    // Fetch user profiles for initials/username mapping
    const allUsers = await User.find({ email: { $in: allEmails } });
    const userMap = new Map();
    allUsers.forEach((u) => {
      userMap.set(u.email.toLowerCase().trim(), {
        username: u.username,
        initials: u.initials,
        email: u.email,
      });
    });

    const buildParticipants = (r: any) => {
      const participants: any[] = [];
      const creatorEmailLower = r.creatorEmail.toLowerCase().trim();
      const creatorUser = userMap.get(creatorEmailLower);

      participants.push({
        email: r.creatorEmail,
        username: creatorUser ? creatorUser.username : r.creatorEmail.split("@")[0],
        initials: creatorUser ? creatorUser.initials : r.creatorEmail.substring(0, 2).toUpperCase(),
        role: "creator",
      });

      const roomInvites = allInvitations.filter((i) => i.roomId === r.roomId);
      roomInvites.forEach((invite) => {
        const inviteEmailLower = invite.invitedEmail.toLowerCase().trim();
        const inviteUser = userMap.get(inviteEmailLower);

        if (!participants.some((p) => p.email.toLowerCase().trim() === inviteEmailLower)) {
          participants.push({
            email: invite.invitedEmail,
            username: inviteUser ? inviteUser.username : invite.invitedEmail.split("@")[0],
            initials: inviteUser ? inviteUser.initials : invite.invitedEmail.substring(0, 2).toUpperCase(),
            role: "invited",
          });
        }
      });

      return participants;
    };

    // 4. Merge rooms to avoid duplicates
    const allRoomsMap = new Map();
    
    // Add invited rooms first
    invitedRooms.forEach((r) => {
      allRoomsMap.set(r.roomId, {
        id: r.roomId,
        name: r.name,
        language: r.language,
        code: r.code || "",
        creator: r.creatorEmail,
        createdAt: r.createdAt,
        type: "invited",
        participants: buildParticipants(r),
      });
    });

    // Add created rooms (which overwrites if there is a conflict, marking as owned)
    createdRooms.forEach((r) => {
      allRoomsMap.set(r.roomId, {
        id: r.roomId,
        name: r.name,
        language: r.language,
        code: r.code || "",
        creator: r.creatorEmail,
        createdAt: r.createdAt,
        type: "created",
        participants: buildParticipants(r),
      });
    });

    const mergedRooms = Array.from(allRoomsMap.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    return NextResponse.json({
      success: true,
      rooms: mergedRooms,
    });
  } catch (error: any) {
    console.error("❌ GET Rooms API Error:", error);
    return NextResponse.json(
      { message: "Database query failed during room list retrieval." },
      { status: 500 }
    );
  }
}

const defaultCodeByLanguage: Record<string, string> = {
  javascript: `// Simplified JS Real-Time Workspace\nfunction calculateFactorial(num) {\n  if (num <= 1) return 1;\n  return num * calculateFactorial(num - 1);\n}\n\nconst val = 5;\nconsole.log(\`[Runtime] Factorial of \${val} is: \${calculateFactorial(val)}\`);\n`,
  typescript: `// Simplified TS Real-Time Workspace\ninterface Developer {\n  name: string;\n  isCollaborating: boolean;\n}\n\nconst activeDev: Developer = {\n  name: "Active Collaborator",\n  isCollaborating: true\n};\n\nconsole.log(\`[TS] Active Dev: \${activeDev.name} is writing code.\`);\n`,
  python: `# Simplified Python Real-Time Workspace\ndef fibonacci(n):\n    if n <= 1:\n        return n\n    return fibonacci(n - 1) + fibonacci(n - 2)\n\nterms = 6\nprint(f"[Python] Fibonacci terms: {[fibonacci(i) for i in range(terms)]}")\n`,
  cpp: `#include<bits/stdc++.h>\nusing namespace std;\nint main(){\n  cout<<"hello";\n  return 0;\n}\n`,
  java: `// Simplified Java Real-Time Workspace\npublic class Main {\n    public static void main(String[] args) {\n        System.out.println("[Java] Hello from sandboxed room!");\n    }\n}\n`,
};

// POST: Create a new room record in MongoDB
export async function POST(request: Request) {
  try {
    await dbConnect();
    const body = await request.json();
    const { roomId, name, language, creatorEmail, code } = body;

    if (!roomId || !name || !language || !creatorEmail) {
      return NextResponse.json(
        { message: "Missing required fields (roomId, name, language, creatorEmail)." },
        { status: 400 }
      );
    }

    const initialCode = code !== undefined ? code : (defaultCodeByLanguage[language] || "");

    const room = await Room.create({
      roomId,
      name,
      language,
      code: initialCode,
      creatorEmail: creatorEmail.toLowerCase().trim(),
    });

    return NextResponse.json({
      success: true,
      room,
    });
  } catch (error: any) {
    console.error("❌ POST Room API Error:", error);
    return NextResponse.json(
      { message: "Database connection failed during room creation." },
      { status: 500 }
    );
  }
}

// PUT: Update room settings (language or code)
export async function PUT(request: Request) {
  try {
    await dbConnect();
    const body = await request.json();
    const { roomId, language, code, testCases } = body;

    if (!roomId) {
      return NextResponse.json(
        { message: "Missing required field (roomId)." },
        { status: 400 }
      );
    }

    const updateData: any = {};
    if (language !== undefined) updateData.language = language;
    if (code !== undefined) updateData.code = code;
    if (testCases !== undefined) updateData.testCases = testCases;

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { message: "Nothing to update. Provide language, code, or testCases." },
        { status: 400 }
      );
    }

    const room = await Room.findOneAndUpdate(
      { roomId },
      updateData,
      { new: true }
    );

    if (!room) {
      return NextResponse.json(
        { message: "Room not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      room,
    });
  } catch (error: any) {
    console.error("❌ PUT Room API Error:", error);
    return NextResponse.json(
      { message: "Database update failed." },
      { status: 500 }
    );
  }
}
