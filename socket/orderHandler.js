import { getCollection } from "../config/database.js";
import {
  calculateTotals,
  createOrderDocuments,
  generateOrderId,
} from "../utils/helper.js";

export const orderHandler = (io, socket) => {
  console.log("A User Connected", socket.io);

  // Listen for new orders from clients
  socket.on("placeOrder", async (data, callback) => {
    try {
      console.log(`Placed order from ${socket.id}`);
      const validation = validateOrder(data);
      if (!validation.valid) {
        return callback({ success: false, message: validation.message });
      }
      const totals = calculateTotals(data.items);
      const orderId = generateOrderId();
      const order = createOrderDocuments(data, orderId, totals);

      const ordersCollection = getCollection("orders");
      await ordersCollection.insertOne(order);

      socket.join(`order-${orderId}`);
      socket.join("customers");

      io.to("admins").emit("newOrder", { order });

      callback({ success: true, order });
      console.log(`order created: ${orderId}`);
    } catch (error) {
      console.error("Error placing order:", error);
      callback({ success: false, message: "Failed to place order" });
    }
  });

  //track order status updates
  socket.on("trackOrder", async (data, callback) => {
    try {
      const ordersCollection = getCollection("orders");
      const order = await ordersCollection.findOne({ orderId: data.orderId });
      if (!order) {
        return callback({ success: false, message: "Order not found" });
      }
      socket.join(`order-${data.orderId}`);
      callback({ success: true, order });
    } catch (error) {
      console.error("Error tracking order:", error);
      callback({ success: false, message: "Failed to track order" });
    }
  });

  //cancel order
  socket.on("cancelOrder", async (data, callback) => {
    try {
      const ordersCollection = getCollection("orders");
      const order = await ordersCollection.findOne({ orderId: data.orderId });
      if (!order) {
        return callback({ success: false, message: "Order not found" });
      }

      if (!["pending", "confirmed"].includes(order.status)) {
        return callback({
          success: false,
          message: "Order cannot be canceled at this stage",
        });
      }
      await ordersCollection.updateOne(
        { orderId: data.orderId },
        {
          $set: { status: "canceled", updatedAt: new Date().toISOString() },
          $push: {
            statusHistory: {
              status: "canceled",
              timestamp: new Date().toISOString(),
              by: socket.id,
              note: data.reason || "Order canceled by customer",
            },
          },
        },
      );

      io.to(`order-${data.orderId}`).emit("orderCanceled", {
        orderId: data.orderId,
      });
      io.to("admins").emit("orderCanceled", {
        orderId: data.orderId,
        customerName: order.customerName,
      });

      callback({ success: true, message: "Order canceled successfully" });
    } catch (error) {
      console.error("Error canceling order:", error);
      callback({ success: false, message: "Failed to cancel order" });
    }
  });

  // get order details
  socket.on("getMyOrders", async (data, callback) => {
    try {
      const ordersCollection = getCollection("orders");
      const order = await ordersCollection
        .find({
          customerPhone: data.customerPhone,
        })
        .sort({ createdAt: -1 })
        .limit(10)
        .toArray();

      callback({ success: true, orders: order });
    } catch (error) {
      console.error("Error getting order details:", error);
      callback({ success: false, message: "Failed to get order details" });
    }
  });
};
