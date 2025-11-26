// USER SIGNUP (with optional avatar upload + JWT + Mongoose session)
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import User from "../models/user.model.js";
import bcrypt from "bcrypt";
import { JWT_SECRET, JWT_EXPIRES_IN } from "../config/env.js";
import cloudinary from "../config/cloudinary.js";
import { CustomResponse } from "../utils/response.js";
import Buyer from "../models/buyer.model.js";
import Farmer from "../models/farmer.model.js";




export const signup = async (req, res) => {

  const session = await mongoose.startSession();
  session.startTransaction();

const response = new CustomResponse(res);
  try {
    const { fName, lName, middlename, email, phone, nin, password, role } = req.body;

    // Validate role
    if (!["farmer", "buyer", "logistics"].includes(role)) {
      await session.abortTransaction();
      session.endSession();
      // return res.status(400).json({ message: "Invalid role" });
      return response.error(400,"Invalid role",null)
    }

    // Check if email exists
    const existingUser = await User.findOne({ email }).session(session);
    if (existingUser) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ message: "User already exists" });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Avatar upload (optional)
    let avatar = null;
    if (req.file) {
      const upload = await cloudinary.uploader.upload(req.file.path, {
        folder: `agrilink/${role}s`,
      });
      avatar = { url: upload.secure_url, public_id: upload.public_id };
    }

    // Create user inside transaction
    let newUserArr = await User.create(
      [
        {
          fName,
          lName,
          middlename,
          email,
          phone,
          nin,
          password: hashedPassword,
          role,
          avatar,
        },
      ],
      { session }
    );

    const newUser = newUserArr[0];

// Create role-specific profile
if (role === "buyer") {
  await Buyer.create([{ userId: new mongoose.Types.ObjectId(newUser._id) }], { session });
}

if (role === "farmer") {
  await Farmer.create([{ userId: new mongoose.Types.ObjectId(newUser._id) }], { session });
}

if (role === "logistics") {
  await Logistics.create([{ userId: new mongoose.Types.ObjectId(newUser._id) }], { session });
}

await session.commitTransaction();
session.endSession();



    


    // Generate JWT
    const token = jwt.sign({ id: newUser.id, role: newUser.role }, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN,
    });

    return res.status(201).json({
      message: "Signup successful",
      user: {
        id: newUser._id,
        firstname: newUser.firstname,
        lastname: newUser.lastname,
        middlename: newUser.middlename,
        email: newUser.email,
        phonenumber: newUser.phonenumber,
        nin: newUser.nin,
        role: newUser.role,
        avatar: newUser.avatar?.url || null,
      },
      token,
    });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();

    return res.status(500).json({
      message: "Something went wrong",
      error: error.message,
    });
  }
};


//signin logic

export const signin = async (req, res) => {
  const response = new CustomResponse(res); // initialize response

  try {
    const { email, password } = req.body;

    // Validate input
    if (!email || !password) {
      return response.error(400, "Email and password are required", null);
    }

    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      return response.error(400, "Invalid email or password", null);
    }

    // Compare password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return response.error(400, "Invalid email or password", null);
    }

    // Generate token
    const token = jwt.sign(
      { id: user._id, role: user.role },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    // Send success response
    return response.success(200, "Signin successful", {
      id: user._id,
      role: user.role,
      token,
    });

  } catch (error) {
    return response.error(500, "Something went wrong", error.message);
  }
};
