/**
 * Thermal Printer Utility for Order Receipts
 * Generates plain text receipts formatted for thermal printers (58mm/80mm)
 */

/**
 * Center text with padding
 */
const centerText = (text, width = 32) => {
  const padding = Math.max(0, Math.floor((width - text.length) / 2));
  return " ".repeat(padding) + text;
};

/**
 * Left-right aligned text (price on right)
 * Ensures right text is always right-aligned at the end
 */
const leftRightText = (left, right, width = 32) => {
  // Create the full line with proper spacing
  const totalLength = left.length + right.length;

  if (totalLength >= width) {
    // If combined text is too long, truncate left text
    const maxLeft = width - right.length - 1;
    return left.substring(0, maxLeft) + " " + right;
  }

  // Calculate exact spaces needed between left and right
  const spaces = width - totalLength;

  // Build line: left text + spaces + right text
  return left + " ".repeat(spaces) + right;
};

/**
 * Line separator
 */
const separator = (width = 32, char = "-") => {
  return char.repeat(width);
};

/**
 * Format currency
 */
const formatCurrency = (amount) => {
  return `€${parseFloat(amount).toFixed(2)}`;
};

/**
 * Format date/time (Dutch format: "8 okt. 2025 14:05:41")
 */
const formatDateTime = (date) => {
  const d = new Date(date);
  const day = d.getDate();
  const monthNames = [
    "jan.",
    "feb.",
    "mrt.",
    "apr.",
    "mei",
    "jun.",
    "jul.",
    "aug.",
    "sep.",
    "okt.",
    "nov.",
    "dec.",
  ];
  const month = monthNames[d.getMonth()];
  const year = d.getFullYear();
  const hours = String(d.getHours()).padStart(2, "0");
  const minutes = String(d.getMinutes()).padStart(2, "0");
  const seconds = String(d.getSeconds()).padStart(2, "0");

  return `${day} ${month} ${year} ${hours}:${minutes}:${seconds}`;
};

/**
 * Generate Kitchen Receipt (for kitchen staff)
 * Matches physical receipt format - Printer 2
 * Plain text version without ESC/POS codes for preview
 */
const generateKitchenReceipt = (order) => {
  const width = 32;
  let receipt = "";

  // Header - "Printer 2: ???" (will be BOLD when printed)
  receipt += centerText("Printer 2: ???", width) + "\n";
  receipt += "\n";

  // Order number - Extract simple index from orderNumber (e.g., "172" from "ORD-16929770-172")
  const orderIndex = order.orderNumber
    ? order.orderNumber.split("-").pop()
    : "000";
  receipt += `Order : ${orderIndex}\n`;

  // Table/Type - IMPORTANT: Shows delivery or collection
  const isDelivery = order.deliveryInfo?.type === "delivery";
  const tableLabel = isDelivery ? "Bezorging" : "Table 1";
  receipt += `Tafel: ${tableLabel}\n`;

  // Date/Time
  receipt += `Datum: ${formatDateTime(order.createdAt)}\n`;

  // Source
  receipt += "Verzonden van: Kassa\n";
  receipt += "\n";

  // Products header (will be UNDERLINED when printed)
  receipt += "Producten\n";
  receipt += separator(width, "-") + "\n";
  receipt += "\n";

  // Items - simple format: "2x Smash Burger"
  order.items.forEach((item) => {
    receipt += `${item.quantity}x ${item.name}\n`;

    // Menu option selected
    if (item.selectedMenuOption && item.selectedMenuOption.name) {
      receipt += `   >> ${item.selectedMenuOption.name}\n`;
    }

    // Addons (legacy field)
    if (item.selectedAddons && item.selectedAddons.length > 0) {
      item.selectedAddons.forEach((addon) => {
        receipt += `   + ${addon.name}\n`;
      });
    }

    // Recommended Addons (new field)
    if (
      item.selectedRecommendedAddons &&
      item.selectedRecommendedAddons.length > 0
    ) {
      item.selectedRecommendedAddons.forEach((addon) => {
        receipt += `   + ${addon.name} (x${addon.quantity})\n`;
      });
    }

    // Special notes
    if (item.notes) {
      receipt += `   ** NOTE: ${item.notes}\n`;
    }
  });

  // Special instructions
  if (order.specialInstructions) {
    receipt += "\n";
    receipt += "*** SPECIAL INSTRUCTIONS ***\n";
    receipt += order.specialInstructions + "\n";
  }

  // Customer info (for DELIVERY orders)
  if (isDelivery && order.deliveryInfo.address) {
    const addr = order.deliveryInfo.address;
    receipt += "\n";
    receipt += "=== DELIVERY ADDRESS ===\n";
    if (order.customerInfo?.firstName && order.customerInfo?.lastName) {
      receipt += `${order.customerInfo.firstName} ${order.customerInfo.lastName}\n`;
    }
    if (typeof addr === "string") {
      receipt += `${addr}\n`;
    } else {
      if (addr.street) receipt += `${addr.street}\n`;
      if (addr.postalCode && addr.city)
        receipt += `${addr.postalCode} ${addr.city}\n`;
      if (addr.country) receipt += `${addr.country}\n`;
    }
    if (order.customerInfo?.phone) {
      receipt += `Tel: ${order.customerInfo.phone}\n`;
    }
    receipt += separator(width, "=") + "\n";
  }

  // Collection instructions
  if (!isDelivery) {
    receipt += "\n";
    receipt += "*** COLLECTION ORDER ***\n";
    if (order.deliveryInfo?.collectionTime) {
      const collectionTime = order.deliveryInfo.collectionTime;
      if (collectionTime.date) {
        receipt += `Ready: ${formatDateTime(collectionTime.date)}\n`;
      }
      if (order.deliveryInfo.asap) {
        receipt += "(Zo snel mogelijk - ASAP)\n";
      }
    }
    if (order.customerInfo?.phone) {
      receipt += `Customer: ${order.customerInfo.phone}\n`;
    }
  }

  receipt += "\n";

  return receipt;
};

/**
 * Generate Customer Receipt (for customer)
 * Matches physical receipt format exactly
 * Plain text version without ESC/POS codes for preview
 */
const generateCustomerReceipt = (order, restaurantInfo = {}) => {
  const width = 40;
  let receipt = "";

  // Date and Table at top
  receipt += `Datum:              ${formatDateTime(order.createdAt)}\n`;

  // IMPORTANT: Show delivery or collection type
  const isDelivery = order.deliveryInfo?.type === "delivery";
  const tableLabel = isDelivery ? "Bezorging" : "Table 1";
  receipt += `Tafel:              ${tableLabel}\n`;
  receipt += "\n";

  // Product header - perfectly aligned columns
  receipt += "Product            Prijs  Aantal  Totaal\n";
  receipt += separator(width, "-") + "\n";

  // Items - table format matching header exactly
  order.items.forEach((item) => {
    const itemPrice = parseFloat(item.price).toFixed(2).replace(".", ",");
    const itemTotal = (item.price * item.quantity).toFixed(2).replace(".", ",");

    // Truncate product name to 16 chars
    const productName =
      item.name.length > 16 ? item.name.substring(0, 13) + "..." : item.name;

    // Column widths:
    // Product: 19 chars | Price: 7 chars | Qty: 8 chars | Total: 6 chars
    const line =
      productName.padEnd(19) +
      itemPrice.padStart(5) +
      "  " +
      ("x" + item.quantity).padStart(6) +
      "  " +
      itemTotal.padStart(6);

    receipt += line + "\n";

    // Menu option
    if (item.selectedMenuOption && item.selectedMenuOption.name) {
      receipt += `  ${item.selectedMenuOption.name}\n`;
    }

    // Addons (legacy field)
    if (item.selectedAddons && item.selectedAddons.length > 0) {
      item.selectedAddons.forEach((addon) => {
        receipt += `  + ${addon.name}\n`;
      });
    }

    // Recommended Addons (new field)
    if (
      item.selectedRecommendedAddons &&
      item.selectedRecommendedAddons.length > 0
    ) {
      item.selectedRecommendedAddons.forEach((addon) => {
        receipt += `  + ${addon.name} (${addon.quantity}x)\n`;
      });
    }
  });

  receipt += separator(width, "-") + "\n";

  // Product count summary
  const uniqueProducts = order.items.length;
  const totalProducts = order.items.reduce(
    (sum, item) => sum + item.quantity,
    0
  );
  receipt += `Aantal verschillende producten: ${uniqueProducts}\n`;
  receipt += `Totaal aantal producten: ${totalProducts}\n`;
  receipt += "\n";

  // Total (will be BOLD when printed)
  const totalAmount = order.pricing.total.toFixed(2).replace(".", ",");
  receipt += `Totaal                             ${totalAmount}\n`;
  receipt += "\n";

  // Tax breakdown
  const excVAT = (order.pricing.total - (order.pricing.tax || 0))
    .toFixed(2)
    .replace(".", ",");
  const vat = (order.pricing.tax || 0).toFixed(2).replace(".", ",");
  receipt += `Exc BTW:                           ${excVAT}\n`;
  receipt += `BTW:                                ${vat}\n`;
  receipt += "\n";

  // Footer message
  receipt += "Dank u wel voor uw komst en tot ziens\n";
  receipt += "\n";

  return receipt;
};

/**
 * Generate Order Summary (short version for quick view)
 */
const generateOrderSummary = (order) => {
  const width = 32;
  let summary = "";

  summary += separator(width) + "\n";
  summary += centerText(`Order #${order.orderNumber}`, width) + "\n";
  summary += separator(width) + "\n";
  summary += leftRightText("Items:", `${order.items.length}`, width) + "\n";
  summary +=
    leftRightText("Total:", formatCurrency(order.pricing.total), width) + "\n";
  summary +=
    leftRightText("Status:", order.status?.toUpperCase(), width) + "\n";
  summary += separator(width) + "\n";

  return summary;
};

/**
 * Generate ESC/POS formatted receipt (for actual thermal printers)
 * Compatible with 80mm thermal printers
 */
const generateESCPOSReceipt = (order, restaurantInfo = {}) => {
  const ESC = "\x1B"; // ESC character
  const GS = "\x1D"; // GS character

  let receipt = "";

  // Initialize printer
  receipt += ESC + "@"; // Initialize

  // Set double height and width for header
  receipt += GS + "!" + "\x11"; // Double size
  receipt += centerText(restaurantInfo.name || "CRAZY DRAGON", 40) + "\n";
  receipt += GS + "!" + "\x00"; // Normal size

  // Restaurant info
  if (restaurantInfo.address) {
    receipt += centerText(restaurantInfo.address, 40) + "\n";
  }
  if (restaurantInfo.phone) {
    receipt += centerText(`Tel: ${restaurantInfo.phone}`, 40) + "\n";
  }
  if (restaurantInfo.taxNumber) {
    receipt += centerText(`BTW: ${restaurantInfo.taxNumber}`, 40) + "\n";
  }

  receipt += separator(40, "=") + "\n";

  // Order details
  receipt += `Order #: ${order.orderNumber}\n`;
  receipt += `Date: ${formatDateTime(order.createdAt)}\n`;
  receipt += `Type: ${
    order.deliveryInfo?.type === "delivery" ? "Delivery" : "Collection"
  }\n`;
  receipt += separator(40) + "\n";

  // Items with bold font
  receipt += ESC + "E" + "\x01"; // Bold ON
  receipt += "ITEMS\n";
  receipt += ESC + "E" + "\x00"; // Bold OFF
  receipt += separator(40) + "\n";

  order.items.forEach((item) => {
    const qty = `${item.quantity}x`;
    const name = item.name;
    const price = formatCurrency(item.subtotal);
    receipt += leftRightText(`${qty} ${name}`, price, 40) + "\n";

    if (item.selectedMenuOption && item.selectedMenuOption.name) {
      receipt += `  ${item.selectedMenuOption.name}\n`;
    }

    if (item.selectedAddons && item.selectedAddons.length > 0) {
      item.selectedAddons.forEach((addon) => {
        receipt += `  + ${addon.name}\n`;
      });
    }

    if (
      item.selectedRecommendedAddons &&
      item.selectedRecommendedAddons.length > 0
    ) {
      item.selectedRecommendedAddons.forEach((addon) => {
        receipt += `  + ${addon.name} (x${addon.quantity})\n`;
      });
    }
  });

  receipt += separator(40) + "\n";

  // Totals
  receipt +=
    leftRightText("Subtotal:", formatCurrency(order.pricing.subtotal), 40) +
    "\n";

  if (order.pricing.discount > 0) {
    receipt +=
      leftRightText(
        "Discount:",
        `-${formatCurrency(order.pricing.discount)}`,
        40
      ) + "\n";
  }

  if (order.pricing.serviceFee && order.pricing.serviceFee > 0) {
    receipt +=
      leftRightText(
        "Service Fee:",
        formatCurrency(order.pricing.serviceFee),
        40
      ) + "\n";
  }

  if (order.pricing.deliveryFee > 0) {
    receipt +=
      leftRightText(
        "Delivery:",
        formatCurrency(order.pricing.deliveryFee),
        40
      ) + "\n";
  }

  if (order.pricing.tax && order.pricing.tax > 0) {
    const taxRate = order.pricing.taxRate || 0;
    const taxLabel = taxRate > 0 ? `Tax (${taxRate}%):` : "Tax:";
    receipt +=
      leftRightText(taxLabel, formatCurrency(order.pricing.tax), 40) + "\n";
  }

  receipt += separator(40, "=") + "\n";

  // Total in double size
  receipt += GS + "!" + "\x11"; // Double size
  receipt +=
    leftRightText("TOTAL:", formatCurrency(order.pricing.total), 40) + "\n";
  receipt += GS + "!" + "\x00"; // Normal size

  receipt += separator(40, "=") + "\n";

  // Payment method
  receipt += `Payment: ${order.payment.method?.toUpperCase() || "CASH"}\n`;
  receipt += `Status: ${order.payment.status?.toUpperCase() || "PENDING"}\n`;

  // Delivery address if applicable
  if (order.deliveryInfo?.type === "delivery" && order.deliveryInfo.address) {
    const addr = order.deliveryInfo.address;
    receipt += "\nDeliver to:\n";
    receipt += `${order.customerInfo?.name || ""}\n`;
    receipt += `${addr.street}\n`;
    receipt += `${addr.postalCode} ${addr.city}\n`;
    if (order.customerInfo?.phone) {
      receipt += `Tel: ${order.customerInfo.phone}\n`;
    }
  }

  receipt += "\n";
  receipt += centerText("THANK YOU!", 40) + "\n";
  receipt += centerText("Enjoy your meal!", 40) + "\n";

  if (restaurantInfo.website) {
    receipt += centerText(restaurantInfo.website, 40) + "\n";
  }

  receipt += "\n\n";

  // Cut paper
  receipt += GS + "V" + "\x41" + "\x00"; // Partial cut

  return receipt;
};

/**
 * Send to thermal printer (mock implementation)
 * In production, integrate with actual thermal printer library like:
 * - node-thermal-printer
 * - escpos
 * - star-prnt
 */
const printToThermalPrinter = async (receiptText, printerName = "default") => {
  // This is a placeholder for actual printer integration
  // In production, you would use a library like:

  /*
  const ThermalPrinter = require("node-thermal-printer").printer;
  const PrinterTypes = require("node-thermal-printer").types;

  const printer = new ThermalPrinter({
    type: PrinterTypes.EPSON,
    interface: printerName,
    width: 48,
    characterSet: 'SLOVENIA',
  });

  printer.alignCenter();
  printer.bold(true);
  printer.println("CRAZY DRAGON");
  printer.bold(false);
  printer.println(receiptText);
  await printer.execute();
  await printer.cut();
  */

  // For now, just log to console
  console.log("\n📄 THERMAL PRINT OUTPUT:");
  console.log(receiptText);
  console.log("✅ Print job sent to:", printerName);

  return { success: true, printer: printerName };
};

module.exports = {
  generateKitchenReceipt,
  generateCustomerReceipt,
  generateOrderSummary,
  generateESCPOSReceipt,
  printToThermalPrinter,
  // Export formatting utilities
  centerText,
  leftRightText,
  separator,
  formatCurrency,
  formatDateTime,
};
