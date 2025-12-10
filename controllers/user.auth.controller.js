// USER SIGNUP (with optional avatar upload + JWT + Mongoose session)
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import User from "../models/user.model.js";
import bcrypt from "bcryptjs";
import Joi from "joi";
import { JWT_SECRET, JWT_EXPIRES_IN, NODE_ENV } from "../config/env.js";
import { cloudinary } from "../config/cloudinary.js";
import { CustomResponse } from "../utils/response.js";
import Buyer from "../models/buyer.model.js";
import Farmer from "../models/farmer.model.js";
import Logistics from "../models/logistics.model.js";

const signupSchema = Joi.object({
  fName: Joi.string().required().min(3),
  lName: Joi.string().required().min(3),
  middlename: Joi.string().min(3).optional(),
  email: Joi.string().email().required(),
  phone: Joi.string().required().min(11),
  nin: Joi.string().required().min(11),
  password: Joi.string().required().min(8),
  role: Joi.string().valid("farmer", "buyer", "logistics").required(),
});

const signinSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required().min(8),
});

export const signup = async (req, res) => {
  const response = new CustomResponse(res);
  const session = await mongoose.startSession();

  try {
    const { error, value } = signupSchema.validate(req.body);
    if (error) return response.error(400, error.details[0].message);

    const { fName, lName, middlename, email, phone, nin, password, role } =
      value;

    const [existingEmail, existingNin, existingPhone] = await Promise.all([
      User.findOne({ email }),
      User.findOne({ nin }),
      User.findOne({ phone }),
    ]);

    if (existingEmail)
      return response.error(400, "User with this email already exists");
    if (existingNin)
      return response.error(400, "User with this NIN already exists");
    if (existingPhone)
      return response.error(400, "User with this Phone Number already exists");

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    session.startTransaction();

    // Create Base User
    const [newUser] = await User.create(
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
        },
      ],
      { session },
    );

    const roleModels = {
      buyer: Buyer,
      farmer: Farmer,
      logistics: Logistics,
    };

    const ModelToCreate = roleModels[role];
    if (ModelToCreate) {
      await ModelToCreate.create([{ userId: newUser._id }], { session });
    }

    // Commit Transaction
    await session.commitTransaction();

    return response.success(201, "Signup successful", {
      user: {
        id: newUser._id,
        fName: newUser.fName,
        lName: newUser.lName,
        email: newUser.email,
        role: newUser.role,
      },
    });
  } catch (error) {
    // Rollback if anything fails
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    console.error("Signup Error:", error.message);
    return response.error(500, "Something went wrong", error.message);
  } finally {
    session.endSession();
  }
};

//signin logic

export const signin = async (req, res) => {
  const response = new CustomResponse(res); // initialize response

  try {
    const { error } = signinSchema.validate(req.body);
    if (error) {
      return response.error(400, error.details[0].message, null);
    }

    const { email, password } = req.body;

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
    const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN,
    });

    // set cookie
    res.cookie("token", token, {
      maxAge: 60 * 60 * 1000, // 1 hour (in ms)
      httpOnly: true,
      secure: true,
      sameSite: "none",
      path: "/",
      domain: process.env.COOKIE_DOMAIN || undefined,
    });

    // Send success response
    return response.success(200, "Signin successful");
  } catch (error) {
    return response.error(500, "Something went wrong", error.message);
  }
};

export const authDetails = async (req, res) => {
  const response = new CustomResponse(res);
  try {
    const user = await User.findById(req.user.id);

    if (!user) return response.error(404, "User not found");

    let status = null;

    // using switch statement
    switch (user.role) {
      case "farmer": {
        const farmer = await Farmer.findOne({ userId: user._id });
        if (!farmer) {
          throw new Error("Farmer profile not found");
        }
        status = farmer.status;
        break;
      }
      case "buyer": {
        status = "verified";
        break;
      }
      case "logistics": {
        const logistics = await Logistics.findOne({ userId: user._id });
        if (!logistics) {
          throw new Error("Logistic Profile not found");
        }
        status = logistics.verificationStatus;
        break;
      }
      default:
        status = null;
    }

    const userProfile = {
      id: user._id,
      email: user.email,
      role: user.role,
      firstName: user.fName,
      lastName: user.lName,
      ...(status !== null && { status: status }),
    };

    return response.success(200, "Success", { user: userProfile });
  } catch (err) {
    console.log(err);
    return response.error(500, "Something went wrong", { err });
  }
};
