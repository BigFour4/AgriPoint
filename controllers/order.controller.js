import Order from "../models/order.model.js";
import Farmer from "../models/farmer.model.js"; // Need this to find Farmer ID from User ID
import Buyer from "../models/buyer.model.js"; // Need this to find Buyer ID from User ID
import { CustomResponse } from "../utils/response.js";

export const getOrders = async (req, res) => {
  const response = new CustomResponse(res);

  try {
    const {
      page = 1,
      limit = 10,
      status,
      paymentStatus,
      checkoutGroupId,
      farmerId, // Optional filters (only Admin can use these freely)
      buyerId, // Optional filters (only Admin can use these freely)
      startDate,
      endDate,
      sort = "newest",
    } = req.query;

    const filter = {};

    const { id: userId, role: userRole } = req.user;

    if (userRole === "admin") {
      // Admin: Can filter by any ID provided in query
      if (farmerId) filter.farmer = farmerId;
      if (buyerId) filter.buyer = buyerId;
    } else if (userRole === "farmer") {
      // Farmer: MUST be restricted to their own Farmer Profile
      const farmerProfile = await Farmer.findOne({ userId });
      if (!farmerProfile) {
        throw { status: 404, message: "Farmer profile not found." };
      }
      filter.farmer = farmerProfile._id;
      // Note: We ignore any 'farmerId' or 'buyerId' passed in query
    } else if (userRole === "buyer") {
      // Buyer: MUST be restricted to their own Buyer Profile
      const buyerProfile = await Buyer.findOne({ userId });
      if (!buyerProfile) {
        throw { status: 404, message: "Buyer profile not found." };
      }
      filter.buyer = buyerProfile._id;
      // Note: We ignore any 'farmerId' or 'buyerId' passed in query
    } else {
      // Driver or other roles (Handle as needed)
      throw { status: 403, message: "Unauthorized access to orders." };
    }

    if (status) filter.status = status;
    if (paymentStatus) filter.paymentStatus = paymentStatus;
    if (checkoutGroupId) filter.checkoutGroupId = checkoutGroupId;

    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }

    const pageNumber = parseInt(page, 10);
    const limitNumber = parseInt(limit, 10);
    const skip = (pageNumber - 1) * limitNumber;

    let sortOption = { createdAt: -1 };
    if (sort === "oldest") sortOption = { createdAt: 1 };

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .sort(sortOption)
        .skip(skip)
        .limit(limitNumber)
        // Populate is safe now because the main query is filtered by owner
        .populate("buyer", "firstName lastName email phone")
        .populate("farmer", "farmName address phone")
        .populate("driver", "firstName lastName phone")
        .populate("items.product", "name category"),

      Order.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(total / limitNumber);

    return response.success(200, "Orders retrieved successfully", {
      orders,
      pagination: {
        total,
        page: pageNumber,
        limit: limitNumber,
        totalPages,
        hasNextPage: pageNumber < totalPages,
        hasPrevPage: pageNumber > 1,
      },
    });
  } catch (error) {
    console.error("Get Orders Error:", error);
    const statusCode = error.status || 500;
    return response.error(
      statusCode,
      error.message || "Failed to retrieve orders",
    );
  }
};
