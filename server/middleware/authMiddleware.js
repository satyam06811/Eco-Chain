import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { USER_ROLE } from '../models/enums.js';

/**
 * Protect Middleware
 * Verifies JWT token from Authorization header (Bearer <token>)
 * Attaches authenticated user object to req.user (excluding password)
 */
export const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      // Get token from header
      token = req.headers.authorization.split(' ')[1];

      // Verify token
      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || 'ewaste_chain_of_custody_super_secret_jwt_key_2026!'
      );

      // Get user from database excluding password
      const user = await User.findById(decoded.id).select('-password');

      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Not authorized: User account no longer exists',
        });
      }

      if (user.status !== 'ACTIVE') {
        return res.status(403).json({
          success: false,
          message: `Account is currently ${user.status.toLowerCase()}. Access denied.`,
        });
      }

      req.user = user;
      next();
    } catch (error) {
      console.error('[JWT Auth Error]:', error.message);
      return res.status(401).json({
        success: false,
        message: 'Not authorized: Invalid or expired access token',
      });
    }
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized: No Bearer token provided in request header',
    });
  }
};

// Restrict to Controller
export const isController = (req, res, next) => {
  if (req.user && req.user.role === USER_ROLE.CONTROLLER) {
    next();
  } else {
    res.status(403).json({
      success: false,
      message: 'Not authorized as a Controller',
    });
  }
};

// Restrict to Organization Admin
export const isOrgAdmin = (req, res, next) => {
  if (req.user && req.user.role === USER_ROLE.ORGANIZATION_ADMIN) {
    next();
  } else {
    res.status(403).json({
      success: false,
      message: 'Not authorized as Organization Admin',
    });
  }
};

// Restrict to Recycler Admin
export const isRecyclerAdmin = (req, res, next) => {
  if (req.user && req.user.role === USER_ROLE.RECYCLER_ADMIN) {
    next();
  } else {
    res.status(403).json({
      success: false,
      message: 'Not authorized as Recycler Admin',
    });
  }
};

/**
 * Role Authorization Middleware
 * Restricts route access to specified user roles
 * @param  {...string} roles - Permitted user roles
 */
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden access: Role '${req.user.role}' is not authorized to perform this operation. Allowed roles: [${roles.join(', ')}]`,
      });
    }

    next();
  };
};
