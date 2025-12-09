import crypto from "crypto";
import mongoose from "mongoose";
import Transaction from "../models/transaction.model.js";
import Cart from "../models/cart.model.js";
import Order from "../models/order.model.js";
import { Product } from "../models/product.model.js";
import Buyer from "../models/buyer.model.js";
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

    const buyerProfile = await Buyer.findOne({
      userId: transaction.user,
    }).session(session);

    if (!buyerProfile) {
      console.error(
        `CRITICAL: Buyer profile missing for User ${transaction.user}`,
      );
      await session.abortTransaction();
      return res.status(200).send("Buyer profile missing");
    }

    const cart = await Cart.findById(transaction.cartId)
      .populate({
        path: "items.product",
        populate: { path: "farmer", select: "location" },
      })
      .session(session);

    if (!cart || cart.items.length === 0) {
      console.error(`Cart ${transaction.cartId} is empty or missing`);
      transaction.status = "FAILED";
      await transaction.save({ session });
      await session.commitTransaction();
      return res.status(200).send("Cart empty");
    }

    // Splitting logic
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

      let buyerLat = null;
      let buyerLng = null;
      const tAddr = transaction.deliveryAddress;

      // Check for Flat Format (what your current data has)
      if (
        tAddr &&
        (tAddr.lat || tAddr.latitude) &&
        (tAddr.lng || tAddr.longitude)
      ) {
        buyerLat = tAddr.lat || tAddr.latitude;
        buyerLng = tAddr.lng || tAddr.longitude;
      }
      // Check for Nested GeoJSON Format (what your schema expects)
      else if (tAddr?.location?.coordinates?.length === 2) {
        buyerLng = tAddr.location.coordinates[0];
        buyerLat = tAddr.location.coordinates[1];
      }

      // Extract Farmer Coordinates
      let farmerLat = null;
      let farmerLng = null;
      if (farmerData.farmerLocation?.coordinates?.length === 2) {
        farmerLng = farmerData.farmerLocation.coordinates[0];
        farmerLat = farmerData.farmerLocation.coordinates[1];
      }

      // === 2. CALCULATE DISTANCE ===
      let distance = 0;
      // Ensure we have all 4 points before calculating
      if (buyerLat && buyerLng && farmerLat && farmerLng) {
        distance = calculateDistance(buyerLat, buyerLng, farmerLat, farmerLng);
      } else {
        console.warn(
          `Missing coordinates for Transaction ${reference}. Using default delivery fee.`,
        );
      }

      const deliveryFee = getDeliveryCost(distance);
      const platformFee = getPlatformFee(farmerData.subtotal);
      const farmerPayout = farmerData.subtotal - platformFee;
      const totalAmount = farmerData.subtotal + deliveryFee;

      // Convert whatever format we received into strict GeoJSON for the Order model
      const formattedDeliveryAddress = {
        fullName: tAddr.fullName,
        phone: tAddr.phone,
        address: tAddr.address,
        city: tAddr.city,
        location: {
          type: "Point",
          // Default to [0,0] if coordinates missing to prevent Schema Error
          coordinates: [buyerLng || 0, buyerLat || 0],
        },
      };

      return Order.create(
        [
          {
            checkoutGroupId,
            buyer: buyerProfile._id,
            farmer: farmerId,
            items: farmerData.items,
            subtotal: farmerData.subtotal,
            deliveryFee,
            platformFee,
            farmerPayout,
            totalAmount,
            paymentStatus: "Paid",
            paymentRef: reference,
            status: "Pending",
            deliveryCode,
            deliveryAddress: formattedDeliveryAddress, //
          },
        ],
        { session },
      );
    });

    await Promise.all(orderPromises);

    if (bulkInventoryUpdates.length > 0) {
      await Product.bulkWrite(bulkInventoryUpdates, { session });
    }

    cart.items = [];
    await cart.save({ session });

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
