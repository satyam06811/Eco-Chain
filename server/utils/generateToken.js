import jwt from 'jsonwebtoken';

/**
 * Generate a signed JWT token containing user ID and role
 * @param {string} id - User ObjectId
 * @param {string} role - User role
 * @returns {string} Signed JWT token string
 */
const generateToken = (id, role) => {
  return jwt.sign(
    { id, role },
    process.env.JWT_SECRET || 'ewaste_chain_of_custody_super_secret_jwt_key_2026!',
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    }
  );
};

export default generateToken;
