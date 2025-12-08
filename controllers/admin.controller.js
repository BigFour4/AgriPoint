import Farmer from "../models/farmer.model.js";

// GET all pending farmers
export const getPendingFarmers = async (req, res) => {
  try {
    const farmers = await Farmer.find({ status: "pending" }).populate("user_id", "firstname lastname email");
    res.status(200).json({ farmers });
  } catch (error) {
    res.status(500).json({ message: "Something went wrong", error: error.message });
  }
};

// PATCH verify/reject farmer
export const updateFarmerStatus = async (req, res) => {
  try {
    const { farmerId } = req.params;
    const { status } = req.body; // "verified" or "rejected"

    if (!["verified", "rejected"].includes(status))
      return res.status(400).json({ message: "Invalid status" });

    const farmer = await Farmer.findOneAndUpdate(
  { _id: farmerId, status: "pending" },
  { status },
  { new: true }
);


    if (!farmer) return res.status(404).json({ message: "Farmer not found" });

    res.status(200).json({ message: `Farmer ${status}`, farmer });
  } catch (error) {
    res.status(500).json({ message: "Something went wrong", error: error.message });
  }
};
