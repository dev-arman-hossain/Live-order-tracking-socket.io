export function validateOrder(data) {
  if (!data.customerName?.trim()) {
    return {
      valid: false,
      message: "Customer name is required",
    };
  }
  if (!data.customerPhone?.trim()) {
    return {
      valid: false,
      message: "Customer phone is required",
    };
  }

  if (!data.customerAddress?.trim()) {
    return {
      valid: false,
      message: "Customer address is required",
    };
  }
  if (!Array.isArray(data.items) || data.items.length === 0) {
    return {
      valid: false,
      message: "At least one item is required",
    };
  }

  return { valid: true, message: "Order Placed Successfully" };
}

// Order Id generator -> format: ORD-20260325-001
export function generateOrderId() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const random = Math.floor(Math.random() * 1000)
    .toString()
    .padStart(3, "0");
  return `ORD-${year}${month}${day}-${random}`;
}

export function calculateTotals(item) {
  const subTotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );
  const tax = subTotal * 0.1;
  const deliveryFee = 35.0;
  const total = subTotal + tax + deliveryFee;

  return {
    subTotal: Math.round(subTotal * 100) / 100,
    tax: Math.round(tax * 100) / 100,
    deliveryFee,
    totalAmount: Math.round(total * 100) / 100,
  };
}

export function createOrderDocuments(orderData, orderId, totals) {
  return {
    orderId,
    customerName: orderData.customerName.trim(),
    customerPhone: orderData.customerPhone.trim(),
    customerAddress: orderData.customerAddress.trim(),
    items: orderData.items,
    subTotal: totals.subTotal,
    tax: totals.tax,
    deliveryFee: totals.deliveryFee,
    totalAmount: totals.totalAmount,
    specialNotes: orderData.specialNotes || "",
    paymentMethod: orderData.paymentMethod || " cash",
    status: "pending",
    statusHistory: [
      {
        status: "pending",
        timestamp: new Date().toISOString(),
        by: "customer",
        note: "Order placed successfully",
      },
    ],
    estimatedTime: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export function isValidStatusTransition(currentStatus, newStatus) {
  const validTransitions = {
    'pending': ["confirmed", "cancelled"],
    'confirmed': ["preparing", "cancelled"],
    'preparing': ["ready", "cancelled"],
    'ready': ["out for delivery", "cancelled"],
    'out for delivery': ["delivered", "cancelled"],
    'delivered': [],
    'cancelled': [],
  };

  return validTransitions[currentStatus]?.includes(newStatus) || false;
}