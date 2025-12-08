import crypto from "crypto";
import mongoose from "mongoose";
import Transaction from "../models/transaction.model.js";
import Cart from "../models/cart.model.js";
import Order from "../models/order.model.js";
import { Product } from "../models/product.model.js";
import {
  calculateDistance,
  getDeliveryCost,
  getPlatformFee,
} from "../utils/pricing.js";

export const paystackWebhook = async (req, res) => {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  const hash = crypto
    .createHmac("sha512", secret)
    .update(JSON.stringify(req.body))
    .digest("hex");

  if (hash !== req.headers["x-paystack-signature"]) {
    return res.status(200).send("Invalid Signature");
  }

  const event = req.body;

  if (event.event !== "charge.success") {
    return res.status(200).send("Event ignored");
  }

  const reference = event.data.reference;

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const transaction = await Transaction.findOne({ reference }).session(
      session,
    );

    if (!transaction) {
      console.error(`Transaction Ref ${reference} not found in DB`);
      await session.abortTransaction();
      return res.status(200).send("Transaction not found");
    }

    if (transaction.status === "SUCCESS") {
      await session.abortTransaction();
      return res.status(200).send("Already processed");
    }

    // We need the farmer's coordinates to calculate distance
    const cart = await Cart.findById(transaction.cartId)
      .populate({
        path: "items.product",
        populate: { path: "farmer", select: "location" }, // Get coords
      })
      .session(session);

    if (!cart || cart.items.length === 0) {
      console.error(`Cart ${transaction.cartId} is empty or missing`);
      transaction.status = "FAILED";
      await transaction.save({ session });
      await session.commitTransaction();
      return res.status(200).send("Cart empty");
    }

    // CORE LOGIC: SPLIT ORDERS & PREPARE INVENTORY
    const checkoutGroupId = crypto.randomUUID();
    const deliveryCode = Math.floor(1000 + Math.random() * 9000).toString();

    const ordersByFarmer = {};
    const bulkInventoryUpdates = [];

    for (const item of cart.items) {
      const product = item.product;

      if (!product) continue;

      bulkInventoryUpdates.push({
        updateOne: {
          filter: { _id: product._id },
          update: { $inc: { quantity: -item.quantity } },
        },
      });

      const farmerId = product.farmer._id.toString();

      if (!ordersByFarmer[farmerId]) {
        ordersByFarmer[farmerId] = {
          items: [],
          subtotal: 0,
          farmerLocation: product.farmer.location,
        };
      }

      ordersByFarmer[farmerId].items.push({
        product: product._id,
        name: product.name,
        price: product.price,
        quantity: item.quantity,
        unit: product.unit,
        image: product.images[0],
      });

      ordersByFarmer[farmerId].subtotal += product.price * item.quantity;
    }

    const orderPromises = Object.keys(ordersByFarmer).map((farmerId) => {
      const farmerData = ordersByFarmer[farmerId];

      // CALCULATE DISTANCE & DELIVERY ===
      let distance = 0;

      // Ensure we have both locations before calculating
      if (farmerData.farmerLocation && transaction.deliveryAddress?.location) {
        // Transaction location is stored as { location: { coordinates: [lng, lat] } }
        const buyerLng = transaction.deliveryAddress.location.coordinates[0];
        const buyerLat = transaction.deliveryAddress.location.coordinates[1];

        const farmerLng = farmerData.farmerLocation.coordinates[0];
        const farmerLat = farmerData.farmerLocation.coordinates[1];

        distance = calculateDistance(buyerLat, buyerLng, farmerLat, farmerLng);
      }

      const deliveryFee = getDeliveryCost(distance);

      //  CALCULATE COMMISSIONS ===
      const platformFee = getPlatformFee(farmerData.subtotal);

      // Farmer Payout = (Subtotal + Delivery) - Platform Fee
      const farmerPayout = farmerData.subtotal + deliveryFee - platformFee;

      const totalAmount = farmerData.subtotal + deliveryFee;

      return Order.create(
        [
          {
            checkoutGroupId,
            buyer: transaction.user,
            farmer: farmerId,
            items: farmerData.items,

            // Financials
            subtotal: farmerData.subtotal,
            deliveryFee,
            platformFee, // Saved for Analytics
            farmerPayout, // Saved for Wallet Credit
            totalAmount,

            paymentStatus: "Paid",
            paymentRef: reference,
            status: "Pending",
            deliveryCode,
            deliveryAddress: transaction.deliveryAddress,
          },
        ],
        { session },
      );
    });

    await Promise.all(orderPromises);

    // EXECUTE INVENTORY UPDATES
    if (bulkInventoryUpdates.length > 0) {
      await Product.bulkWrite(bulkInventoryUpdates, { session });
    }

    //  CLEAR CART
    cart.items = [];
    await cart.save({ session });

    // UPDATE TRANSACTION STATUS
    transaction.status = "SUCCESS";
    await transaction.save({ session });

    await session.commitTransaction();
    session.endSession();

    return res.status(200).send("Webhook processed successfully");
  } catch (error) {
    await session.abortTransaction();
    session.endSession();

    console.error("Webhook Logic Error:", error);
    return res.status(500).send("Internal Server Error");
  }
};
