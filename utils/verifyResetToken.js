const jwt = require("jsonwebtoken");

const verifyResetToken = (token) => {
  try {
    const decoded = jwt.verify(token, process.env.JWT_RESET_PASSWORD_KEY);
    return { valid: true, expired: false, decoded };
  } catch (error) {
    return {
      valid: false,
      expired: error instanceof jwt.TokenExpiredError,
      decoded: null,
    };
  }
};

module.exports = verifyResetToken;
