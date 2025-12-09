import Farmer from "../models/farmer.model.js";
import { cloudinary } from "../config/cloudinary.js"; // Required for rollback
import { CustomResponse } from "../utils/response.js";
import Joi from "joi";

// 1. Strict Validation Schema
const farmerOnboardSchema = Joi.object({
  farmName: Joi.string().required().min(3).messages({
    "string.min": "Farm name must be at least 3 characters",
  }),
  farmAddress: Joi.string().required(),
  // Ensure coordinates are numbers
  lat: Joi.number()
    .required()
    .messages({ "any.required": "Latitude is required" }),
  lng: Joi.number()
    .required()
    .messages({ "any.required": "Longitude is required" }),
}).options({ stripUnknown: true });

export const onboardFarmer = async (req, res) => {
  const response = new CustomResponse(res);

  try {
    const { error } = farmerOnboardSchema.validate(req.body);
    if (error) {
      throw { status: 400, message: error.details[0].message };
    }

    if (!req.files || !req.files["idCard"] || !req.files["farmProof"]) {
      throw {
        status: 400,
        message: "Both Government ID and Proof of Farm Ownership are required.",
      };
    }

    // Extract data
    const { farmName, farmAddress, lng, lat } = req.body;

    // Get secure URLs from Cloudinary
    const idCardUrl =
      req.files["idCard"][0].path || req.files["idCard"][0].secure_url;
    const farmProofUrl =
      req.files["farmProof"][0].path || req.files["farmProof"][0].secure_url;

    const updatedFarmer = await Farmer.findOneAndUpdate(
      { userId: req.user.id },
      {
        $set: {
          farmName,
          address: farmAddress,
          location: {
            type: "Point",
            coordinates: [Number(lng), Number(lat)], // GeoJSON [Lng, Lat]
          },
          verification_docs: [
            { type: "id_card", url: idCardUrl },
            { type: "farm_proof", url: farmProofUrl },
          ],
          status: "pending", // Move status to pending verification
        },
      },
      { new: true, upsert: true }, // Return the updated doc, create if missing
    );

    return response.success(
      200,
      "Onboarding documents submitted successfully.",
      updatedFarmer,
    );
  } catch (error) {
    console.error("Farmer Onboard Error:", error.message);

    // === ROLLBACK ===
    if (req.files) {
      const uploadedFiles = Object.values(req.files).flat();
      const deletePromises = uploadedFiles.map((file) =>
        cloudinary.uploader.destroy(file.filename),
      );
      await Promise.all(deletePromises);
    }

    const statusCode = error.status || 500;
    const message = error.message || "Onboarding failed";

    return response.error(
      statusCode,
      message,
      statusCode === 500 ? { error: error.message } : null,
    );
  }
};
