import crypto from 'crypto';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { clearTokenCookie, generateToken, setTokenCookie } from '../utils/tokenUtils.js';
import {
  ensureUserCategories,
  sanitizeUser,
  seedDefaultCategories,
} from '../services/authService.js';

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, confirmPassword } = req.body;

  if (!name?.trim() || !email?.trim() || !password || !confirmPassword) {
    throw new AppError('All fields (name, email, password, confirm password) are required', 400);
  }

  if (password.length < 6) {
    throw new AppError('Password must be at least 6 characters long', 400);
  }

  if (password !== confirmPassword) {
    throw new AppError('Passwords do not match', 400);
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw new AppError('An account with this email already exists', 409);
  }

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
  });

  await seedDefaultCategories(user._id);

  const token = generateToken(user._id);
  setTokenCookie(res, token);
  const isCapacitor = req.headers['x-client-platform'] === 'capacitor';

  res.status(201).json({
    success: true,
    message: 'Account created successfully',
    user: sanitizeUser(user),
    ...(isCapacitor && { token }),
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email?.trim() || !password) {
    throw new AppError('Email and password are required', 400);
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+password');

  if (!user || !(await user.matchPassword(password))) {
    throw new AppError('Invalid email or password', 401);
  }

  await ensureUserCategories(user._id);

  const token = generateToken(user._id);
  setTokenCookie(res, token);
  const isCapacitor = req.headers['x-client-platform'] === 'capacitor';

  res.status(200).json({
    success: true,
    message: 'Logged in successfully',
    user: sanitizeUser(user),
    ...(isCapacitor && { token }),
  });
});

export const logout = asyncHandler(async (_req, res) => {
  clearTokenCookie(res);
  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: sanitizeUser(req.user),
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email?.trim()) {
    throw new AppError('Please provide your email address', 400);
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() });
  if (!user) {
    // Return generic message in production, helpful message for clarity
    return res.status(200).json({
      success: true,
      message: 'If an account exists with that email, a password reset link has been generated.',
    });
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

  user.resetPasswordToken = hashedToken;
  user.resetPasswordExpire = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
  await user.save({ validateBeforeSave: false });

  const resetUrl = `${env.CLIENT_URL}/reset-password?token=${rawToken}`;

  if (env.NODE_ENV !== 'production') {
    console.log(`[Password Reset] User: ${user.email} | URL: ${resetUrl}`);
  }

  res.status(200).json({
    success: true,
    message: 'Password reset instructions have been generated.',
    ...(env.NODE_ENV !== 'production' && {
      resetToken: rawToken,
      resetUrl,
    }),
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const rawToken = req.body.token || req.params.token;
  const { password, confirmPassword } = req.body;

  if (!rawToken) {
    throw new AppError('Reset token is required', 400);
  }
  if (!password || !confirmPassword) {
    throw new AppError('New password and confirm password are required', 400);
  }
  if (password.length < 6) {
    throw new AppError('Password must be at least 6 characters long', 400);
  }
  if (password !== confirmPassword) {
    throw new AppError('Passwords do not match', 400);
  }

  const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');
  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpire: { $gt: new Date() },
  }).select('+resetPasswordToken +resetPasswordExpire');

  if (!user) {
    throw new AppError('Password reset token is invalid or has expired', 400);
  }

  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  await user.save();

  const token = generateToken(user._id);
  setTokenCookie(res, token);
  const isCapacitor = req.headers['x-client-platform'] === 'capacitor';

  res.status(200).json({
    success: true,
    message: 'Password reset successful',
    user: sanitizeUser(user),
    ...(isCapacitor && { token }),
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, email, currency, theme } = req.body;
  const user = await User.findById(req.user._id);

  if (!user) {
    throw new AppError('User not found', 404);
  }

  if (name !== undefined) {
    if (!name.trim() || name.trim().length < 2) {
      throw new AppError('Name must be at least 2 characters', 400);
    }
    user.name = name.trim();
  }

  if (email !== undefined) {
    const normalized = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(normalized)) {
      throw new AppError('Please provide a valid email address', 400);
    }
    if (normalized !== user.email) {
      const exists = await User.findOne({ email: normalized });
      if (exists) {
        throw new AppError('Email is already in use by another account', 409);
      }
      user.email = normalized;
    }
  }

  if (currency !== undefined) {
    user.currency = currency;
  }

  if (theme !== undefined) {
    user.theme = theme;
  }

  await user.save();

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    user: sanitizeUser(user),
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword, confirmNewPassword } = req.body;

  if (!currentPassword || !newPassword || !confirmNewPassword) {
    throw new AppError('All password fields are required', 400);
  }

  if (newPassword.length < 6) {
    throw new AppError('New password must be at least 6 characters long', 400);
  }

  if (newPassword !== confirmNewPassword) {
    throw new AppError('New passwords do not match', 400);
  }

  const user = await User.findById(req.user._id).select('+password');
  if (!user || !(await user.matchPassword(currentPassword))) {
    throw new AppError('Current password is incorrect', 401);
  }

  user.password = newPassword;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Password updated successfully',
  });
});
