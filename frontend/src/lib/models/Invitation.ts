import mongoose, { Schema, model, models } from "mongoose";

const InvitationSchema = new Schema({
  roomId: {
    type: String,
    required: true,
    trim: true,
  },
  roomName: {
    type: String,
    required: true,
    trim: true,
  },
  invitedEmail: {
    type: String,
    required: [true, "Invited Email is required"],
    lowercase: true,
    trim: true,
  },
  invitedBy: {
    type: String,
    required: true,
    lowercase: true,
  },
  code: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    enum: ["pending", "accepted"],
    default: "pending",
  },
  createdAt: {
    type: Date,
    default: Date.now,
    expires: 604800, // Automatic document expiration after 7 days (TTL index)
  },
});

// Guard model re-compilations inside dynamic Next.js hot-reloaded routes
export const Invitation = models.Invitation || model("Invitation", InvitationSchema);
export default Invitation;
