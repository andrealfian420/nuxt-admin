import jwt from 'jsonwebtoken';

const ACCESS_SECRET = () => {
  const secret = process.env.JWT_ACCESS_SECRET;
  if (!secret) throw new Error('JWT_ACCESS_SECRET is not configured');
  return secret;
};

const ACCESS_EXPIRES = process.env.JWT_ACCESS_EXPIRES || '1d';

/**
 * Generate JWT access token.
 * @param {{ sub: number, email: string, name: string }} payload
 */
export const generateAccessToken = (payload) => {
  return jwt.sign(payload, ACCESS_SECRET(), { expiresIn: ACCESS_EXPIRES });
};

/**
 * Verify JWT access token and return decoded payload.
 * Throws JsonWebTokenError or TokenExpiredError on failure.
 */
export const verifyAccessToken = (token) => {
  return jwt.verify(token, ACCESS_SECRET());
};
