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
};
