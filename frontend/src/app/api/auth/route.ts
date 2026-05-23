import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import User from "@/lib/models/User";
import bcrypt from "bcryptjs";

export async function POST(request: Request) {
  try {
    // 1. Establish MongoDB connection cache
    await dbConnect();

    const body = await request.json();
    const { email, password, username, action } = body;

    if (action === "signup") {
      if (!email || !password || !username) {
        return NextResponse.json(
          { message: "All fields (username, email, password) are required." },
          { status: 400 }
        );
      }

      // Check if user already exists
      const existingUser = await User.findOne({ email: email.toLowerCase() });
      if (existingUser) {
        return NextResponse.json(
          { message: "A developer profile already exists with this email address." },
          { status: 400 }
        );
      }

      // Cryptographically hash the secure password string
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      // Generate avatar initials fallback
      const initials = username
        .trim()
        .split(/\s+/)
        .map((n: string) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase() || "DV";

      // Register the developer record in MongoDB
      const newUser = await User.create({
        username: username.trim(),
        email: email.toLowerCase().trim(),
        password: hashedPassword,
        initials,
      });

      return NextResponse.json({
        success: true,
        message: "Developer account registered successfully! Entering workspace...",
        user: {
          username: newUser.username,
          email: newUser.email,
          initials: newUser.initials,
          token: `jwt-db-token-${newUser._id}-${Math.random().toString(36).substring(2)}`,
        },
      });
    }

    if (action === "login") {
      if (!email || !password) {
        return NextResponse.json(
          { message: "Email and password are required." },
          { status: 400 }
        );
      }

      // Query database user record
      const dbUser = await User.findOne({ email: email.toLowerCase().trim() });
      if (!dbUser) {
        return NextResponse.json(
          { message: "No developer profile registered with this email." },
          { status: 400 }
        );
      }

      // Verify secure password hashes
      const isMatch = await bcrypt.compare(password, dbUser.password);
      if (!isMatch) {
        return NextResponse.json(
          { message: "Incorrect password credentials. Please try again." },
          { status: 400 }
        );
      }

      return NextResponse.json({
        success: true,
        message: `Welcome back, ${dbUser.username}! Entering workspace...`,
        user: {
          username: dbUser.username,
          email: dbUser.email,
          initials: dbUser.initials,
          token: `jwt-db-token-${dbUser._id}-${Math.random().toString(36).substring(2)}`,
        },
      });
    }

    return NextResponse.json({ message: "Invalid controller action." }, { status: 400 });
  } catch (error: any) {
    console.error("❌ Authentication Route Error:", error);
    return NextResponse.json(
      { message: "Server encountered a database connection failure." },
      { status: 500 }
    );
  }
}
