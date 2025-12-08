import Farmer from "../models/farmer.model.js";
import { cloudinary } from "../config/cloudinary.js"; // Required for rollback
import { CustomResponse } from "../utils/response.js";
import Joi from "joi";

// 1. Strict Validation Schema
const farmerRegisterSchema = Joi.object({
  farmName: Joi.string().required().min(3).messages({
    "string.min": "Farm name must be at least 3 characters",
  }),
  address: Joi.string().required(),
  // Ensure coordinates are numbers
  lat: Joi.number()
    .required()
    .messages({ "any.required": "Latitude is required" }),
  lng: Joi.number()
    .required()
    .messages({ "any.required": "Longitude is required" }),
});

export const registerFarmer = async (req, res) => {
  const response = new CustomResponse(res);

  try {
    // A. Validate Inputs
    const { error } = farmerRegisterSchema.validate(req.body);
    if (error) {
      throw { status: 400, message: error.details[0].message };
    }

    // B. Check for Existing Profile (One User = One Farm)
    const existing = await Farmer.findOne({ userId: req.user.id });
    if (existing) {
      throw { status: 400, message: "You already have a farmer profile." };
    }

    const { farmName, address, lat, lng } = req.body;

    // C. Handle Images (Multer has already uploaded them)
    // We check req.files to see if any documents were uploaded
    let verificationDocs = [];
    if (req.files && req.files.length > 0) {
      verificationDocs = req.files.map((file) => file.path || file.secure_url);
    }

    // D. Create the Farmer Profile
    const newFarmer = await Farmer.create({
      userId: req.user.id,
      farmName,
      address,
      // Create GeoJSON Point [Longitude, Latitude]
      location: {
        type: "Point",
        coordinates: [Number(lng), Number(lat)],
      },
      verification_docs: verificationDocs,
      status: "pending", // Default to pending until admin approves
    });

    return response.success(
      201,
      "Registration submitted successfully.",
      newFarmer,
    );
  } catch (error) {
    console.error("Farmer Register Error:", error);

    // If validation failed or DB crashed, delete the images Multer just uploaded.
    if (req.files && req.files.length > 0) {
      const deletePromises = req.files.map((file) =>
        // 'filename' holds the Cloudinary Public ID in multer-storage-cloudinary
        cloudinary.uploader.destroy(file.filename),
      );
      await Promise.all(deletePromises);
    }

    const statusCode = error.status || 500;
    const message = error.message || "Registration failed";

    return response.error(
      statusCode,
      message,
      statusCode === 500 ? { error: error.message } : null,
    );
  }
};
