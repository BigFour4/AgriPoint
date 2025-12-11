import axios from "axios";
import Joi from "joi";
import Cart from "../models/cart.model.js";
import User from "../models/user.model.js";
import Transaction from "../models/transaction.model.js";
import { CustomResponse } from "../utils/response.js";
import { calculateDistance, getDeliveryCost } from "../utils/pricing.js";

const checkoutSchema = Joi.object({
  deliveryAddress: Joi.object({
    fullName: Joi.string()
      .required()
      .messages({ "any.required": "Full name is required" }),
    phone: Joi.string()
      .required()
      .min(11)
      .messages({ "any.required": "Phone number is required" }),
    address: Joi.string().required(),
    city: Joi.string().required(),
    lat: Joi.number()
      .required()
      .messages({ "any.required": "Latitude is missing" }),
    lng: Joi.number()
      .required()
      .messages({ "any.required": "Longitude is missing" }),
  })
    .required()
    .messages({ "any.required": "Delivery address is missing" }),
});

export const initializePayment = async (req, res) => {
  const response = new CustomResponse(res);

  // 1. Validation
  const { error } = checkoutSchema.validate(req.body);
  if (error) return response.error(400, error.details[0].message);

  const { id: userId } = req.user;

  try {
    const { deliveryAddress } = req.body;

    const user = await User.findById(userId);
    if (!user) return response.error(400, "User not found");
    const userEmail = user.email;

    // 2. FETCH CART (Crucial Change: Deep Populate Farmer Location)
    // We need: Cart -> Items -> Product -> Farmer -> Location
    const cart = await Cart.findOne({ user: userId }).populate({
      path: "items.product",
      populate: { path: "farmer", select: "location" }, // We need coordinates
    });

    if (!cart || cart.items.length === 0)
      return response.error(400, "Cart is empty");

    // 3. GROUP ITEMS BY FARMER (To calculate separate deliveries)
    const farmerGroups = {};
    let itemsTotal = 0;

    for (const item of cart.items) {
      const product = item.product;

      // Basic Checks
      if (!product) return response.error(404, "Item no longer exists");
      if (!product.isActive)
        return response.error(400, `${product.name} is unavailable`);
      if (product.quantity < item.quantity)
        return response.error(400, `Insufficient stock for ${product.name}`);

      const farmerId = product.farmer._id.toString();

      // Initialize Group
      if (!farmerGroups[farmerId]) {
        farmerGroups[farmerId] = {
          farmerLocation: product.farmer.location,
          subtotal: 0,
        };
      }

      // Add to Item Totals
      const lineTotal = product.price * item.quantity;
      farmerGroups[farmerId].subtotal += lineTotal;
      itemsTotal += lineTotal;
    }

    // 4. CALCULATE DYNAMIC DELIVERY FEE
    let totalDeliveryFee = 0;

    for (const farmerId in farmerGroups) {
      const group = farmerGroups[farmerId];
      let distance = 0;

      // Check if farmer has location set
      if (group.farmerLocation && group.farmerLocation.coordinates) {
        // Mongo stores [Lng, Lat]
        const farmerLng = group.farmerLocation.coordinates[0];
        const farmerLat = group.farmerLocation.coordinates[1];

        distance = calculateDistance(
          deliveryAddress.lat,
          deliveryAddress.lng, // Buyer
          farmerLat,
          farmerLng, // Farmer
        );
      }

      // Get cost for this specific farmer's distance
      const deliveryCost = getDeliveryCost(distance);

      // Add to grand total delivery
      totalDeliveryFee += deliveryCost;
    }

    // 5. CALCULATE GRAND TOTAL
    // Optional: Add Service Fee (e.g. 1%)
    // const serviceFee = Math.ceil(itemsTotal * 0.01);
    const grandTotal = itemsTotal + totalDeliveryFee;

    // 6. SAVE TRANSACTION (Pending State)
    const reference = `AGRI_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

    await Transaction.create({
      user: req.user.id,
      cartId: cart._id,
      amount: grandTotal,
      reference,
      deliveryAddress: {
        ...deliveryAddress,
        location: {
          type: "Point",
          coordinates: [deliveryAddress.lng, deliveryAddress.lat],
        },
      },
      // Optional: Save breakdown so you can debug later
      metadata: {
        itemsTotal,
        totalDeliveryFee,
        distanceDebug: "Calculated based on live coords",
      },
    });

    // 7. INITIALIZE PAYSTACK
    const paystackResponse = await axios.post(
      "https://api.paystack.co/transaction/initialize",
      {
        email: userEmail,
        amount: grandTotal * 100, // Kobo
        callback_url: `${process.env.FRONTEND_URL}/dashboard/buyer/payment/verify`, // Redirects user back to Frontend
        reference: reference,
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
          "Content-Type": "application/json",
        },
      },
    );

    // 8. RESPONSE
    return response.success(200, "Payment initialized", {
      authorization_url: paystackResponse.data.data.authorization_url,
      access_code: paystackResponse.data.data.access_code,
      reference: reference,
      breakdown: {
        subtotal: itemsTotal,
        deliveryFee: totalDeliveryFee,
        total: grandTotal,
      },
    });
  } catch (error) {
    console.error("Init Payment Error:", error);
    return response.error(500, "Payment initialization failed", {
      error: error.message,
    });
  }
};

export const checkPaymentStatus = async (req, res) => {
  const response = new CustomResponse(res);
  try {
    const { reference } = req.params;

    // Check the Transaction table (the one the Webhook updates)
    const transaction = await Transaction.findOne({ reference });

    if (!transaction) {
      return response.error(404, "Transaction not found");
    }

    if (transaction.status === "SUCCESS") {
      return response.success(200, "Payment Successful", { status: "SUCCESS" });
    } else if (transaction.status === "FAILED") {
      return response.success(200, "Payment Failed", { status: "FAILED" });
    } else {
      return response.success(200, "Payment Processing", { status: "PENDING" });
    }
  } catch (error) {
    return response.error(500, "Error checking status");
  }
};
