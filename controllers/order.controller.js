import Order from "../models/order.model.js";
import Farmer from "../models/farmer.model.js";
import Buyer from "../models/buyer.model.js";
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
      farmerId,
      buyerId,
      startDate,
      endDate,
      sort = "newest",
    } = req.query;

    const filter = {};

    const { id: userId, role: userRole } = req.user;

    // === ROLE BASED FILTERING ===
    if (userRole === "admin") {
      if (farmerId) filter.farmer = farmerId;
      if (buyerId) filter.buyer = buyerId;
    } else if (userRole === "farmer") {
      const farmerProfile = await Farmer.findOne({ userId });
      if (!farmerProfile) {
        throw { status: 404, message: "Farmer profile not found." };
      }
      filter.farmer = farmerProfile._id;
    } else if (userRole === "buyer") {
      const buyerProfile = await Buyer.findOne({ userId });
      if (!buyerProfile) {
        throw { status: 404, message: "Buyer profile not found." };
      }
      filter.buyer = buyerProfile._id;
    } else {
      throw { status: 403, message: "Unauthorized access to orders." };
    }

    // === ADDITIONAL FILTERS ===
    if (status) filter.status = status;
    if (paymentStatus) filter.paymentStatus = paymentStatus;
    if (checkoutGroupId) filter.checkoutGroupId = checkoutGroupId;

    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }

    // === PAGINATION & SORTING ===
    const pageNumber = parseInt(page, 10);
    const limitNumber = parseInt(limit, 10);
    const skip = (pageNumber - 1) * limitNumber;

    let sortOption = { createdAt: -1 };
    if (sort === "oldest") sortOption = { createdAt: 1 };

    // === QUERY EXECUTION ===
    const [orders, total] = await Promise.all([
      Order.find(filter)
        .sort(sortOption)
        .skip(skip)
        .limit(limitNumber)

        .populate({
          path: "buyer", // 1. First get the Buyer Profile
          populate: {
            path: "userId", // 2. Then go deeper to the linked User Model
            select: "fName lName email phone", // 3. Select the User fields
          },
        })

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

export const getOrderByRef = async (req, res) => {
  const response = new CustomResponse(res);

  try {
    const { paymentRef } = req.params;
    const { id: userId, role: userRole } = req.user;

    const order = await Order.findOne({ paymentRef })
      .populate({
        path: "buyer",
        populate: {
          path: "userId",
          select: "fName lName email phone photo",
        },
      })
      .populate("farmer", "farmName address phone email location") // Populate farmer details
      .populate("driver", "firstName lastName phone vehicleDetails")
      .populate("items.product", "name category images price unit");

    if (!order) {
      return response.error(404, "Order not found");
    }

    let isAuthorized = false;

    if (userRole === "admin") {
      isAuthorized = true; // Admin sees all
    } else if (userRole === "buyer") {
      if (order.buyer?.userId?._id?.toString() === userId) {
        isAuthorized = true;
      }
    } else if (userRole === "farmer") {
      // We need to find the Farmer Profile of the requesting user
      const farmerProfile = await Farmer.findOne({ userId });

      if (
        farmerProfile &&
        order.farmer?._id?.toString() === farmerProfile._id.toString()
      ) {
        isAuthorized = true;
      }
    }

    if (!isAuthorized) {
      return response.error(403, "You are not authorized to view this order.");
    }

    return response.success(200, "Order details retrieved successfully", order);
  } catch (error) {
    console.error("Get Order By Ref Error:", error);
    return response.error(500, "Internal Server Error");
  }
};
