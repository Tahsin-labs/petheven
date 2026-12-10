import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../utils/ApiError.js';
import { deleteByPublicId, uploadBuffer } from '../../utils/cloudinary.js';

const profileSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  phone: true,
  address: true,
  businessName: true,
  avatarUrl: true,
  isBlocked: true,
  createdAt: true,
  updatedAt: true,
};

export const getMyProfile = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: profileSelect,
  });

  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  return user;
};

export const updateMyProfile = async (
  userId: string,
  data: {
    name?: string;
    phone?: string;
    address?: string;
    businessName?: string;
  }
) => {
  return prisma.user.update({
    where: { id: userId },
    data,
    select: profileSelect,
  });
};

export const updateMyAvatar = async (userId: string, fileBuffer: Buffer) => {
  const existing = await prisma.user.findUnique({
    where: { id: userId },
    select: { avatarPublicId: true },
  });

  if (!existing) {
    throw new ApiError(404, 'User not found');
  }

  const uploaded = await uploadBuffer(fileBuffer, 'pethaven/avatars');

  if (existing.avatarPublicId) {
    await deleteByPublicId(existing.avatarPublicId).catch(() => undefined);
  }

  return prisma.user.update({
    where: { id: userId },
    data: {
      avatarUrl: uploaded.url,
      avatarPublicId: uploaded.publicId,
    },
    select: profileSelect,
  });
};
