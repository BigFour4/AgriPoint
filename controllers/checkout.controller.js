import axios from "axios";
import crypto from "crypto";
import Cart from "../models/cart.model.js";
import User from "../models/user.model.js";
import { CustomResponse } from "../utils/response.js";

export const initializePayment = async (req, res) => {
  const response = new CustomResponse(res);

  const { id: userId } = req.user;

  try {
    const { deliveryAddress } = req.body;

    const user = await User.findById(userId);
    if (!user) {
      return response.error(400, "User not found");
    }

    const userEmail = user.email;

    //  FETCH CART FROM DB
    // We populate 'product' to get the REAL price and REAL stock level
    const cart = await Cart.findOne({ user: userId }).populate("items.product");

    if (!cart || cart.items.length === 0) {
      return response.error(400, "Cart is empty");
    }

    //VALIDATION & CALCULATION LOOP
    let calculatedTotal = 0;

    // We create a summary list to send to Paystack metadata (optional but useful)
    const metadataItems = [];

    for (const item of cart.items) {
      const product = item.product;

      // Check if product still exists
      if (!product) {
        return response.error(
          404,
          "One or more items in your cart no longer exist.",
        );
      }

      // Check if active
      if (!product.isActive) {
        return response.error(400, `${product.name} is no longer available.`);
      }

      // Check Stock (Server Authority)
      if (product.quantity < item.quantity) {
        return response.error(
          400,
          `Insufficient stock for ${product.name}. Only ${product.quantity} left.`,
        );
      }

      // Add to total (Use Server Price * Cart Quantity)
      calculatedTotal += product.price * item.quantity;

      metadataItems.push({
        name: product.name,
        qty: item.quantity,
      });
    }

    // ADD DELIVERY FEE
    // Logic: If you have dynamic delivery fees based on distance, calculate it here using 'deliveryAddress'
    const deliveryFee = 2500;
    const grandTotal = calculatedTotal + deliveryFee;

    // 4. INITIALIZE PAYSTACK
    const paystackResponse = await axios.post(
      "https://api.paystack.co/transaction/initialize",
      {
        email: userEmail,
        amount: grandTotal * 100, // Convert to Kobo
        callback_url: `${process.env.BACKEND_URL}/api/v1/checkout/verify`,
        metadata: {
          cart_id: cart._id.toString(), // Store Cart ID to verify later
          custom_fields: [
            {
              display_name: "Items",
              value: metadataItems.map((i) => `${i.qty}x ${i.name}`).join(", "),
            },
            {
              display_name: "Delivery Address",
              value: deliveryAddress.address,
            },
          ],
        },
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
          "Content-Type": "application/json",
        },
      },
    );

    // SEND URL TO FRONTEND
    return response.success(200, "Payment initialized", {
      authorization_url: paystackResponse.data.data.authorization_url,
      access_code: paystackResponse.data.data.access_code,
      reference: paystackResponse.data.data.reference,
      expectedTotal: grandTotal,
    });
  } catch (error) {
    console.error("Init Payment Error:", error);
    return response.error(500, "Payment initialization failed", {
      error: error.message,
    });
  }
};

export const verifyPaymentAndCreateOrder = async (req, res) => {
  const response = new CustomResponse(res);

  // START TRANSACTION (Crucial for data integrity)
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { reference, deliveryAddress } = req.body;
    const userId = req.user.id; // From Auth Middleware

    // 2. VERIFY PAYMENT (Talk to Paystack)
    constverifyResponse = await axios.get(
      `https://api.paystack.co/transaction/verify/${reference}`,
      {
        headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` },
      },
    );

    const paymentData = verifyResponse.data.data;
    if (paymentData.status !== "success") {
      await session.abortTransaction();
      return response.error(400, "Payment verification failed.");
    }

    // 3. FETCH CART (The Source of Truth)
    const cart = await Cart.findOne({ user: userId })
      .populate("items.product")
      .session(session);

    if (!cart || cart.items.length === 0) {
      await session.abortTransaction();
      return response.error(400, "Cart is empty or already processed.");
    }

    // 4. PREPARE SPLIT ORDERS
    const checkoutGroupId = crypto.randomUUID();
    const deliveryCode = Math.floor(1000 + Math.random() * 9000).toString();

    const ordersByFarmer = {};
    const bulkInventoryUpdates = [];

    for (const item of cart.items) {
      const product = item.product;

      // Safety Check: Product might have been deleted while user was paying
      if (!product) continue;

      // Inventory Check (Double check to be safe)
      if (product.quantity < item.quantity) {
        await session.abortTransaction();
        return response.error(
          400,
          `Stock issue: ${product.name} is insufficient.`,
        );
      }

      // Prepare Inventory Update (Decrement)
      bulkInventoryUpdates.push({
        updateOne: {
          filter: { _id: product._id },
          update: { $inc: { quantity: -item.quantity } },
        },
      });

      // Group by Farmer
      const farmerId = product.farmer.toString();
      if (!ordersByFarmer[farmerId]) {
        ordersByFarmer[farmerId] = { items: [], subtotal: 0 };
      }

      ordersByFarmer[farmerId].items.push({
        product: product._id,
        name: product.name,
        price: product.price, // Snapshot current price
        quantity: item.quantity,
        unit: product.unit,
        image: product.images[0],
      });

      ordersByFarmer[farmerId].subtotal += product.price * item.quantity;
    }

    // 5. CREATE ORDER DOCUMENTS
    const orderPromises = Object.keys(ordersByFarmer).map(async (farmerId) => {
      const farmerData = ordersByFarmer[farmerId];
      const deliveryFee = 1000; // Logic for calculating delivery per sub-order
      const totalAmount = farmerData.subtotal + deliveryFee;

      // Note: We use Order.create with [array] to pass { session }
      return Order.create(
        [
          {
            checkoutGroupId,
            buyer: userId,
            farmer: farmerId,
            items: farmerData.items,
            subtotal: farmerData.subtotal,
            deliveryFee,
            totalAmount,
            paymentStatus: "Paid",
            paymentRef: reference,
            status: "Pending",
            deliveryCode,
            // Ensure you convert lat/lng to GeoJSON Point
            deliveryAddress: {
              ...deliveryAddress,
              location: {
                type: "Point",
                coordinates: [deliveryAddress.lng, deliveryAddress.lat],
              },
            },
          },
        ],
        { session },
      );
    });

    await Promise.all(orderPromises);

    // 6. EXECUTE INVENTORY UPDATES
    if (bulkInventoryUpdates.length > 0) {
      await Product.bulkWrite(bulkInventoryUpdates, { session });
    }

    // 7. EMPTY THE CART (The most important part!)
    // We clear the items array but keep the cart document
    cart.items = [];
    await cart.save({ session });

    // 8. COMMIT EVERYTHING
    await session.commitTransaction();
    session.endSession();

    return response.success(201, "Order placed successfully", {
      checkoutGroupId,
    });
  } catch (error) {
    // ROLLBACK IF ANY ERROR
    await session.abortTransaction();
    session.endSession();

    console.error("Verify Order Error:", error);
    return response.error(500, "Order processing failed", {
      error: error.message,
    });
  }
};
