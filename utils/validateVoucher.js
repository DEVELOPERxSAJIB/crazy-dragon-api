/**
 * Validate voucher code and return discount
 * @param {String} code - Voucher code
 * @param {Number} subtotal - Order subtotal
 * @returns {Object} - { valid: Boolean, discount: Number, message: String }
 */
const validateVoucher = (code, subtotal) => {
  // This is a simple example. In production, you'd query a Voucher model
  const vouchers = {
    WELCOME10: { type: "percentage", value: 10, minOrder: 0 },
    SAVE5: { type: "fixed", value: 5, minOrder: 20 },
    FREEFOOD: { type: "fixed", value: 2.5, minOrder: 15 },
  };

  const voucher = vouchers[code.toUpperCase()];

  if (!voucher) {
    return {
      valid: false,
      discount: 0,
      message: "Invalid voucher code",
    };
  }

  if (subtotal < voucher.minOrder) {
    return {
      valid: false,
      discount: 0,
      message: `Minimum order amount is €${voucher.minOrder}`,
    };
  }

  let discount = 0;
  if (voucher.type === "percentage") {
    discount = (subtotal * voucher.value) / 100;
  } else {
    discount = voucher.value;
  }

  return {
    valid: true,
    discount: parseFloat(discount.toFixed(2)),
    message: "Voucher applied successfully",
  };
};

module.exports = { validateVoucher };
