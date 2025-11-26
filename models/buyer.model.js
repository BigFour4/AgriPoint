import mongoose from "mongoose";

const buyerSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true
    },
    Address: {
      type: String,
      default: ""
    },
    preferredPaymentMethod: {
      type: String,
      enum: ["card", "transfer", "cash_on_delivery"],
      default: "transfer"
    },
    avatar: { type: String, default: "" }
  },

  { timestamps: true }
);
const Buyer = mongoose.model("Buyer", buyerSchema);
export default Buyer

// import mongoose from "mongoose";

// const addressSchema = new mongoose.Schema({
//   label: { type: String, default: "Home" },
//   street: String,
//   city: String,
//   state: String,
//   country: { type: String, default: "Nigeria" },
//   gpsLocation: {
//     lat: Number,
//     lng: Number
//   }
// });

// // const buyerSchema = new mongoose.Schema(
// //   {
// //     userId: {
// //       type: mongoose.Schema.Types.ObjectId,
// //       ref: "User",
// //       required: true,
// //       unique: true
// //     },
// //     addresses: [addressSchema],
// //     preferredPaymentMethod: {
// //       type: String,
// //       enum: ["card", "transfer", "cash_on_delivery"],
// //       default: "transfer"
// //     },
// //     avatar: { type: String, default: "" }
// //   },
// //   { timestamps: true }
// // );

// // const Buyer = mongoose.model("Buyer", buyerSchema)
// // export default Buyer
