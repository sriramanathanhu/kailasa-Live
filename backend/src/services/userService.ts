import prisma from '../config/database';
import { hashPassword, verifyPassword } from '../utils/password';
import { notFoundError, conflictError, validationError } from '../middleware/errorHandler';
import { User, UserRole } from '../shared/types';
import logger from '../utils/logger';

/**
 * User Service
 * Handles user-related business logic
 */

export interface CreateUserData {
  username: string;
  email: string;
  password: string;
  role?: UserRole;
}

export interface UpdateUserData {
  username?: string;
  email?: string;
  password?: string;
  role?: UserRole;
  isActive?: boolean;
}

/**
 * Create new user
 */
export async function createUser(data: CreateUserData): Promise<User> {
  // Check if username already exists
  const existingUsername = await prisma.user.findUnique({
    where: { username: data.username },
  });

  if (existingUsername) {
    throw conflictError('Username already exists');
  }

  // Check if email already exists
  const existingEmail = await prisma.user.findUnique({
    where: { email: data.email },
  });

  if (existingEmail) {
    throw conflictError('Email already exists');
  }

  // Hash password
  const passwordHash = await hashPassword(data.password);

  // Create user
  const user = await prisma.user.create({
    data: {
      username: data.username,
      email: data.email,
      passwordHash,
      role: data.role || UserRole.OPERATOR,
      isActive: true,
    },
  });

  logger.info('User created', { userId: user.id, username: user.username });

  return {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role as UserRole,
    isActive: user.isActive,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

/**
 * Get user by ID
 */
export async function getUserById(userId: string): Promise<User> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw notFoundError('User');
  }

  return {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role as UserRole,
    isActive: user.isActive,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

/**
 * Get user by username
 */
export async function getUserByUsername(username: string): Promise<User | null> {
  const user = await prisma.user.findUnique({
    where: { username },
  });

  if (!user) {
    return null;
  }

  return {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role as UserRole,
    isActive: user.isActive,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

/**
 * Get user by email
 */
export async function getUserByEmail(email: string): Promise<User | null> {
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    return null;
  }

  return {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role as UserRole,
    isActive: user.isActive,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

/**
 * Authenticate user with username and password
 */
export async function authenticateUser(
  username: string,
  password: string
): Promise<User | null> {
  const user = await prisma.user.findUnique({
    where: { username },
  });

  if (!user) {
    return null;
  }

  // Check if user is active
  if (!user.isActive) {
    throw validationError('User account is inactive');
  }

  // Verify password
  const isPasswordValid = await verifyPassword(password, user.passwordHash);

  if (!isPasswordValid) {
    return null;
  }

  return {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role as UserRole,
    isActive: user.isActive,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

/**
 * Update user
 */
export async function updateUser(userId: string, data: UpdateUserData): Promise<User> {
  // Check if user exists
  const existingUser = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!existingUser) {
    throw notFoundError('User');
  }

  // Check username uniqueness if updating
  if (data.username && data.username !== existingUser.username) {
    const usernameExists = await prisma.user.findUnique({
      where: { username: data.username },
    });

    if (usernameExists) {
      throw conflictError('Username already exists');
    }
  }

  // Check email uniqueness if updating
  if (data.email && data.email !== existingUser.email) {
    const emailExists = await prisma.user.findUnique({
      where: { email: data.email },
    });

    if (emailExists) {
      throw conflictError('Email already exists');
    }
  }

  // Hash password if provided
  let passwordHash = existingUser.passwordHash;
  if (data.password) {
    passwordHash = await hashPassword(data.password);
  }

  // Update user
  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      username: data.username,
      email: data.email,
      passwordHash: data.password ? passwordHash : undefined,
      role: data.role,
      isActive: data.isActive,
    },
  });

  logger.info('User updated', { userId: user.id, username: user.username });

  return {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role as UserRole,
    isActive: user.isActive,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

/**
 * Delete user
 */
export async function deleteUser(userId: string): Promise<void> {
  // Check if user exists
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw notFoundError('User');
  }

  // Delete user (cascade will handle audit logs)
  await prisma.user.delete({
    where: { id: userId },
  });

  logger.info('User deleted', { userId, username: user.username });
}

/**
 * List all users
 */
export async function listUsers(): Promise<User[]> {
  const users = await prisma.user.findMany({
    orderBy: {
      createdAt: 'desc',
    },
  });

  return users.map((user) => ({
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role as UserRole,
    isActive: user.isActive,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  }));
}

/**
 * Get active users count
 */
export async function getActiveUsersCount(): Promise<number> {
  return prisma.user.count({
    where: { isActive: true },
  });
}

/**
 * Change user password
 */
export async function changeUserPassword(
  userId: string,
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw notFoundError('User');
  }

  // Verify current password
  const isCurrentPasswordValid = await verifyPassword(currentPassword, user.passwordHash);

  if (!isCurrentPasswordValid) {
    throw validationError('Current password is incorrect');
  }

  // Hash new password
  const newPasswordHash = await hashPassword(newPassword);

  // Update password
  await prisma.user.update({
    where: { id: userId },
    data: {
      passwordHash: newPasswordHash,
    },
  });

  logger.info('User password changed', { userId, username: user.username });
}
