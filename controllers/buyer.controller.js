import mongoose from "mongoose";
import Buyer from "../models/buyer.model.js";


// ---------------- GET BUYER PROFILE ----------------
export const getBuyerProfile = async (req, res) => {
  try {
    const buyer = await Buyer.findOne({ userId: req.user.id });

    if (!buyer) {
      return res.status(404).json({ message: "Buyer profile not found" });
    }

    res.status(200).json(buyer);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


// ---------------- PATCH BUYER PROFILE (PARTIAL UPDATE) ----------------
export const patchBuyerProfile = async (req, res) => {
  try {
    const updates = req.body; // Only update provided fields

    const buyer = await Buyer.findOneAndUpdate(
      { userId: req.user.id },
      { $set: updates },
      { new: true }
    );

    if (!buyer) {
      return res.status(404).json({ message: "Buyer profile not found" });
    }

    res.status(200).json(buyer);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


// ---------------- PUT BUYER PROFILE (FULL REPLACE) ----------------
export const putBuyerProfile = async (req, res) => {
  try {
    const replaceData = req.body; // Replace entire document

    const buyer = await Buyer.findOneAndUpdate(
      { userId: req.user.id },
      replaceData,
      { new: true, overwrite: true } // overwrite replaces the entire doc
    );

    if (!buyer) {
      return res.status(404).json({ message: "Buyer profile not found" });
    }

    res.status(200).json(buyer);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// import mongoose from 'mongoose';
// import Buyer from '../models/buyer.model.js'

// export const getBuyerProfile = async (req, res) => {
//   try {
//     const buyer = await Buyer.findOne({ userId: new mongoose.Types.ObjectId(req.user.id) }).populate('userId', 'fName role avatar');

//     if (!buyer) {
//       return res.status(404).json({ message: "Buyer profile not found" });
//     }

//     res.status(200).json(buyer);
//   } catch (error) {
//     res.status(500).json({ message: error.message });
//   }
// };

// export const updateBuyerProfile = async (req, res) => {
//   try {
//     const updates = req.body;

//     const buyer = await Buyer.findOneAndUpdate(
//       { userId: new mongoose.Types.ObjectId(req.user.id) },
//       updates,
//       { new: true }
//     );

//     res.status(200).json(buyer);
//   } catch (error) {
//     res.status(500).json({ message: error.message });
//   }
// };
