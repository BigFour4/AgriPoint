import Order from "../models/order.model.js";
import Farmer from "../models/farmer.model.js";
import Buyer from "../models/buyer.model.js";
import User from "../models/user.model.js";
import { CustomResponse } from "../utils/response.js";

export const getDashboardOverview = async (req, res) => {
  const response = new CustomResponse(res);

  try {
    const { id: userId, role } = req.user;
    let overviewData = {
      revenueLabel: "Total Revenue", // Dynamic label for frontend
      totalRevenue: 0,
      pendingOrders: 0,
      completedOrders: 0,
      metric4Label: "Total Customers", // Dynamic label
      metric4Value: 0,
    };

    // ==========================================
    // 🚜 CASE 1: FARMER
    // ==========================================
    if (role === "farmer") {
      const farmer = await Farmer.findOne({ userId });
      if (!farmer) return response.error(404, "Farmer profile not found");

      const [revenue, pending, completed, customers] = await Promise.all([
        // 1. Revenue: Sum of 'farmerPayout' for completed orders
        Order.aggregate([
          {
            $match: {
              farmer: farmer._id,
              status: "Completed",
              paymentStatus: "Paid",
            },
          },
          { $group: { _id: null, total: { $sum: "$farmerPayout" } } },
        ]),
        // 2. Pending Orders
        Order.countDocuments({
          farmer: farmer._id,
          status: { $in: ["Pending", "Processing"] },
        }),
        // 3. Completed Orders
        Order.countDocuments({ farmer: farmer._id, status: "Completed" }),
        // 4. Unique Customers
        Order.distinct("buyer", { farmer: farmer._id }),
      ]);

      overviewData.totalRevenue = revenue[0]?.total || 0;
      overviewData.pendingOrders = pending;
      overviewData.completedOrders = completed;
      overviewData.metric4Label = "Total Customers";
      overviewData.metric4Value = customers.length;
    }

    // ==========================================
    // 🛒 CASE 2: BUYER
    // ==========================================
    else if (role === "buyer") {
      const buyer = await Buyer.findOne({ userId });
      if (!buyer) return response.error(404, "Buyer profile not found");

      const [spent, pending, completed, total] = await Promise.all([
        // 1. Revenue -> Total Spent (Sum of totalAmount)
        Order.aggregate([
          { $match: { buyer: buyer._id, paymentStatus: "Paid" } },
          { $group: { _id: null, total: { $sum: "$totalAmount" } } },
        ]),
        // 2. Pending Orders
        Order.countDocuments({
          buyer: buyer._id,
          status: { $in: ["Pending", "Processing"] },
        }),
        // 3. Completed Orders
        Order.countDocuments({ buyer: buyer._id, status: "Completed" }),
        // 4. Total Orders Made
        Order.countDocuments({ buyer: buyer._id }),
      ]);

      overviewData.revenueLabel = "Total Spent";
      overviewData.totalRevenue = spent[0]?.total || 0;
      overviewData.pendingOrders = pending;
      overviewData.completedOrders = completed;
      overviewData.metric4Label = "Total Orders";
      overviewData.metric4Value = total;
    }

    // ==========================================
    // 🛡️ CASE 3: ADMIN
    // ==========================================
    else if (role === "admin") {
      const [revenue, pending, completed, users] = await Promise.all([
        // 1. Revenue: Sum of 'platformFee' (Your Commission)
        Order.aggregate([
          { $match: { paymentStatus: "Paid" } },
          { $group: { _id: null, total: { $sum: "$platformFee" } } },
        ]),
        // 2. System-wide Pending
        Order.countDocuments({ status: { $in: ["Pending", "Processing"] } }),
        // 3. System-wide Completed
        Order.countDocuments({ status: "Completed" }),
        // 4. Total Users (Farmers + Buyers)
        User.countDocuments({ role: { $ne: "admin" } }),
      ]);

      overviewData.revenueLabel = "Platform Revenue";
      overviewData.totalRevenue = revenue[0]?.total || 0;
      overviewData.pendingOrders = pending;
      overviewData.completedOrders = completed;
      overviewData.metric4Label = "Total Users";
      overviewData.metric4Value = users;
    }

    // ==========================================
    // 🚚 CASE 4: LOGISTICS / DRIVER
    // ==========================================
    else if (role === "logistics") {
      // Assuming you have a Driver/Logistics model linked to User
      // For now, we query Orders where this user is assigned as 'driver'
      const userIdString = userId.toString();

      const [earnings, active, completed, totalJobs] = await Promise.all([
        // 1. Revenue: Sum of 'deliveryFee'
        Order.aggregate([
          { $match: { driver: userId, status: "Completed" } }, // Assuming 'driver' field stores userId
          { $group: { _id: null, total: { $sum: "$deliveryFee" } } },
        ]),
        // 2. Active Deliveries
        Order.countDocuments({
          driver: userId,
          status: { $in: ["Processing", "In-Transit"] },
        }),
        // 3. Completed Deliveries
        Order.countDocuments({ driver: userId, status: "Completed" }),
        // 4. Total Jobs
        Order.countDocuments({ driver: userId }),
      ]);

      overviewData.revenueLabel = "Total Earnings";
      overviewData.totalRevenue = earnings[0]?.total || 0;
      overviewData.pendingOrders = active; // Reusing key for "Active Jobs"
      overviewData.completedOrders = completed;
      overviewData.metric4Label = "Total Jobs";
      overviewData.metric4Value = totalJobs;
    }

    return response.success(200, "Dashboard overview retrieved", overviewData);
  } catch (error) {
    console.error("Dashboard Overview Error:", error);
    return response.error(500, "Failed to retrieve dashboard overview");
  }
};
