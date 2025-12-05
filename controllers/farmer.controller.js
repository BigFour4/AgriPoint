import Farmer from "../models/farmer.model.js";
import { cloudinary } from "../config/cloudinary.js";

// POST /farmers — register farmer business
export const registerFarmer = async (req, res) => {
  try {
    const { farmname, address } = req.body;

    // Optional: check if user already has a farmer profile
    const existing = await Farmer.findOne({ user_id: req.user.id });
    if (existing)
      return res.status(400).json({
        message: "Farmer profile already exists",
      });

    let verification_docs = [];
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        const uploaded = await cloudinary.uploader.upload(file.path, {
          folder: "agrilink/farmers",
        });
        verification_docs.push(uploaded.secure_url);
      }
    }

    const farmer = await Farmer.create({
      user_id: req.user.id,
      farmname,
      address,
      verification_docs,
    });

    res.status(201).json({
      message: "Farmer registration submitted for verification",
      farmer,
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Something went wrong", error: error.message });
  }
};
