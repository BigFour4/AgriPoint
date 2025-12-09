import Order from "../models/order.model.js";
import { CustomResponse } from "../utils/response.js";


// DRIVER ACCEPTS DELIVERY JOB
export const acceptDelivery = async (req, res) => {
  const response = new CustomResponse(res);

  try {
    const driverId = req.user.id;
    const { orderId } = req.params;

    const order = await Order.findById(orderId);
    if (!order) return response.error(404, "Order not found");

    if (order.driver)
      return response.error(400, "Order already assigned to another driver");

    order.driver = driverId;
    order.status = "Ready for Pickup";
    order.timeline.push({
      status: "Driver Assigned",
      note: `Driver ${driverId} accepted delivery`,
    });

    await order.save();
    return response.success(200, "Delivery accepted", order);
  } catch (err) {
    console.error(err);
    return response.error(500, "Server error", err.message);
  }
};


// DRIVER PICKS UP ORDER FROM FARMER
export const pickupOrder = async (req, res) => {
  const response = new CustomResponse(res);

  try {
    const driverId = req.user.id;
    const { orderId } = req.params;

    const order = await Order.findById(orderId);
    if (!order) return response.error(404, "Order not found");

    if (!order.driver || order.driver.toString() !== driverId)
      return response.error(403, "You are not assigned to this order");

    order.status = "Out for Delivery";
    order.timeline.push({
      status: "Picked Up",
      note: "Driver picked up goods from farmer",
    });

    await order.save();
    return response.success(200, "Order picked up successfully", order);
  } catch (error) {
    console.error(error);
    return response.error(500, "Server error", error.message);
  }
};


// DRIVER DELIVERS ORDER TO BUYER
export const deliverOrder = async (req, res) => {
  const response = new CustomResponse(res);

  try {
    const driverId = req.user.id;
    const { orderId } = req.params;

    const order = await Order.findById(orderId);
    if (!order) return response.error(404, "Order not found");

    if (!order.driver || order.driver.toString() !== driverId)
      return response.error(403, "You are not assigned to this order");

    order.status = "Delivered";
    order.timeline.push({
      status: "Delivered",
      note: "Order delivered to buyer",
    });

    // Update payouts
    order.farmerPayout = order.subtotal;
    order.platformFee = order.totalAmount - order.subtotal;

    await order.save();
    return response.success(200, "Order delivered successfully", order);
  } catch (err) {
    console.error(err);
    return response.error(500, "Server error", err.message);
  }
};


// DRIVER – GET ALL THEIR DELIVERIES
export const myDeliveries = async (req, res) => {
  const response = new CustomResponse(res);

  try {
    const driverId = req.user.id;
    const orders = await Order.find({ driver: driverId }).sort({ createdAt: -1 });

    return response.success(200, "My deliveries fetched successfully", orders);
  } catch (err) {
    console.error(err);
    return response.error(500, "Server error", err.message);
  }
};


// GET AVAILABLE ORDERS FOR DRIVERS
export const availableOrders = async (req, res) => {
  const response = new CustomResponse(res);

  try {
    const orders = await Order.find({
      status: "Ready for Pickup",
      driver: null,
    }).sort({ createdAt: -1 });

    return response.success(200, "Available orders retrieved", orders);
  } catch (err) {
    console.error(err);
    return response.error(500, "Server error", err.message);
  }
};
