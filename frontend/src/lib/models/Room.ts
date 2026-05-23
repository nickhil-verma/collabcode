import mongoose, { Schema, model, models } from "mongoose";

const RoomSchema = new Schema({
  roomId: {
    type: String,
    required: true,
    unique: true,
    trim: true,
  },
  name: {
    type: String,
    required: true,
    trim: true,
  },
  language: {
    type: String,
    required: true,
    trim: true,
  },
  code: {
    type: String,
    default: "",
  },
  creatorEmail: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
  },
  testCases: {
    type: [
      {
        id: { type: String, required: true },
        input: { type: String, default: "" },
        expectedOutput: { type: String, default: "" },
      }
    ],
    default: [],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

export const Room = models.Room || model("Room", RoomSchema);
export default Room;
