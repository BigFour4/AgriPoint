import mongoose from "mongoose";

const adminSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    // For cloudinary stored files (e.g. profile photo or verification docs)
    profileImage: {
      url: { type: String },
      public_id: { type: String },
    },

    permissions: {
      type: [String], // e.g. ['verify_farmers', 'manage_transactions', 'view_reports']
      default: [],
    },

    isSuperAdmin: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

const Admin = mongoose.model("Admin", adminSchema);

export default Admin;
