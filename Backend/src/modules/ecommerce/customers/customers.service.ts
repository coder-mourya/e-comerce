import type { FastifyInstance } from 'fastify';
import type { Prisma } from '@prisma/client';
import { AppError } from '../../../common/errors/app-error.js';
import {
  SendOtpInput,
  VerifyOtpInput,
  OtpSignupInput,
  UpdateCustomerProfileInput,
  CustomerAddressInput,
  AdminCustomerQueryInput,
  AdminUpdateCustomerStatusInput,
} from './customers.schemas.js';
import {
  normalizeMobileNumber,
  generateOtp,
  storeOtpInRedis,
  verifyOtpFromRedis,
} from '../../../services/otp/otp.service.js';

export async function getOrCreateDefaultWebsiteId(app: FastifyInstance): Promise<string> {
  const defaultWebsite = await app.prisma.website.findFirst({
    orderBy: { createdAt: 'asc' },
  });
  if (!defaultWebsite) {
    throw new AppError('NOT_FOUND', 'No website instance found. Please create a website first.', 404);
  }
  return defaultWebsite.id;
}

// ==========================================
// MOBILE OTP AUTHENTICATION SERVICES
// ==========================================

export async function requestCustomerOtp(_app: FastifyInstance, input: SendOtpInput) {
  const normalizedMobile = normalizeMobileNumber(input.mobileNumber);
  if (normalizedMobile.length < 10) {
    throw new AppError('VALIDATION_ERROR', 'Please enter a valid 10-digit mobile number.', 400);
  }

  const otp = generateOtp();
  const expiresIn = await storeOtpInRedis(normalizedMobile, otp);

  return {
    mobileNumber: normalizedMobile,
    otp,
    expiresIn,
    message: 'OTP sent successfully',
  };
}

export async function verifyCustomerOtp(app: FastifyInstance, input: VerifyOtpInput) {
  const normalizedMobile = normalizeMobileNumber(input.mobileNumber);
  const isValid = await verifyOtpFromRedis(normalizedMobile, input.otp);

  if (!isValid) {
    throw new AppError('UNAUTHORIZED', 'Invalid or expired OTP. Please request a new OTP.', 401);
  }

  // Look up existing customer by phone / mobileNumber
  const existingCustomer = await app.prisma.websiteCustomer.findFirst({
    where: {
      phone: normalizedMobile,
    },
    select: {
      id: true,
      websiteId: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      status: true,
      createdAt: true,
    },
  });

  // 1. Existing Customer -> Log in immediately
  if (existingCustomer) {
    if (existingCustomer.status === 'SUSPENDED' || (existingCustomer.status as string) === 'BLOCKED') {
      throw new AppError('FORBIDDEN', 'Your account has been suspended. Please contact customer support.', 403);
    }

    if (existingCustomer.status === 'INACTIVE') {
      throw new AppError('FORBIDDEN', 'Your account is inactive. Please contact customer support.', 403);
    }

    const token = app.jwt.sign(
      {
        sub: existingCustomer.id,
        email: existingCustomer.email,
        websiteId: existingCustomer.websiteId,
        userType: 'WEBSITE_CUSTOMER',
        permissions: [],
      },
      { expiresIn: '30d' }
    );

    return {
      isNewUser: false,
      isSignupRequired: false,
      accessToken: token,
      customer: existingCustomer,
    };
  }

  // 2. New Customer -> Issue verified signup token
  const signupToken = app.jwt.sign(
    {
      sub: normalizedMobile,
      mobileNumber: normalizedMobile,
      type: 'VERIFIED_SIGNUP',
    },
    { expiresIn: '15m' }
  );

  return {
    isNewUser: true,
    isSignupRequired: true,
    signupToken,
    mobileNumber: normalizedMobile,
  };
}

export async function completeCustomerSignup(app: FastifyInstance, input: OtpSignupInput) {
  // Decode & verify signup token
  let decoded: any;
  try {
    decoded = app.jwt.verify(input.signupToken);
    if (decoded?.type !== 'VERIFIED_SIGNUP' || !decoded?.mobileNumber) {
      throw new Error('Invalid token payload');
    }
  } catch (err) {
    throw new AppError('UNAUTHORIZED', 'Session expired or invalid signup token. Please request OTP again.', 401);
  }

  const mobileNumber = decoded.mobileNumber;

  const website = await app.prisma.website.findUnique({
    where: { id: input.websiteId },
  });
  if (!website) {
    throw new AppError('NOT_FOUND', 'Website instance not found.', 404);
  }

  // Check email uniqueness per website
  const existingEmail = await app.prisma.websiteCustomer.findUnique({
    where: {
      websiteId_email: {
        websiteId: input.websiteId,
        email: input.email.toLowerCase().trim(),
      },
    },
  });

  if (existingEmail) {
    throw new AppError('CONFLICT', 'An account with this email address already exists for this website.', 409);
  }

  const customer = await app.prisma.websiteCustomer.create({
    data: {
      websiteId: input.websiteId,
      firstName: input.firstName.trim(),
      lastName: input.lastName?.trim() || null,
      email: input.email.toLowerCase().trim(),
      phone: mobileNumber,
      status: 'ACTIVE',
      wallet: {
        create: {
          websiteId: input.websiteId,
          balance: 0.00,
          currency: 'INR',
          isBlocked: false,
        },
      },
    },
    select: {
      id: true,
      websiteId: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      status: true,
      createdAt: true,
    },
  });

  const token = app.jwt.sign(
    {
      sub: customer.id,
      email: customer.email,
      websiteId: customer.websiteId,
      userType: 'WEBSITE_CUSTOMER',
      permissions: [],
    },
    { expiresIn: '30d' }
  );

  return {
    customer,
    accessToken: token,
  };
}

// ==========================================
// CUSTOMER PROFILE & ADDRESS BOOK SERVICES
// ==========================================

export async function getCustomerProfile(app: FastifyInstance, customerId: string) {
  const customer = await app.prisma.websiteCustomer.findUnique({
    where: { id: customerId },
    select: {
      id: true,
      websiteId: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      addresses: {
        orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
      },
    },
  });

  if (!customer) {
    throw new AppError('NOT_FOUND', 'Customer account not found.', 404);
  }

  return customer;
}

export async function updateCustomerProfile(
  app: FastifyInstance,
  customerId: string,
  input: UpdateCustomerProfileInput
) {
  const customer = await app.prisma.websiteCustomer.findUnique({
    where: { id: customerId },
  });

  if (!customer) {
    throw new AppError('NOT_FOUND', 'Customer account not found.', 404);
  }

  const updatedCustomer = await app.prisma.websiteCustomer.update({
    where: { id: customerId },
    data: {
      ...(input.firstName ? { firstName: input.firstName.trim() } : {}),
      ...(input.lastName !== undefined ? { lastName: input.lastName ? input.lastName.trim() : null } : {}),
      ...(input.phone !== undefined ? { phone: input.phone ? input.phone.trim() : null } : {}),
    },
    select: {
      id: true,
      websiteId: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      status: true,
      updatedAt: true,
    },
  });

  return updatedCustomer;
}

export async function listCustomerAddresses(app: FastifyInstance, customerId: string) {
  return app.prisma.websiteCustomerAddress.findMany({
    where: { customerId },
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
  });
}

export async function createCustomerAddress(
  app: FastifyInstance,
  customerId: string,
  input: CustomerAddressInput
) {
  const customer = await app.prisma.websiteCustomer.findUnique({
    where: { id: customerId },
  });

  if (!customer) {
    throw new AppError('NOT_FOUND', 'Customer account not found.', 404);
  }

  return app.prisma.$transaction(async (tx) => {
    if (input.isDefault) {
      await tx.websiteCustomerAddress.updateMany({
        where: { customerId, isDefault: true },
        data: { isDefault: false },
      });
    }

    const existingCount = await tx.websiteCustomerAddress.count({
      where: { customerId },
    });
    const shouldBeDefault = existingCount === 0 ? true : input.isDefault;

    return tx.websiteCustomerAddress.create({
      data: {
        websiteId: customer.websiteId,
        customerId,
        fullName: input.fullName.trim(),
        phone: input.phone.trim(),
        addressLine1: input.addressLine1.trim(),
        addressLine2: input.addressLine2 ? input.addressLine2.trim() : null,
        city: input.city.trim(),
        state: input.state.trim(),
        postalCode: input.postalCode.trim(),
        country: input.country || 'India',
        addressType: input.addressType || 'BOTH',
        isDefault: shouldBeDefault,
      },
    });
  });
}

export async function updateCustomerAddress(
  app: FastifyInstance,
  customerId: string,
  addressId: string,
  input: CustomerAddressInput
) {
  const address = await app.prisma.websiteCustomerAddress.findFirst({
    where: { id: addressId, customerId },
  });

  if (!address) {
    throw new AppError('NOT_FOUND', 'Address record not found or access denied.', 404);
  }

  return app.prisma.$transaction(async (tx) => {
    if (input.isDefault && !address.isDefault) {
      await tx.websiteCustomerAddress.updateMany({
        where: { customerId, isDefault: true },
        data: { isDefault: false },
      });
    }

    return tx.websiteCustomerAddress.update({
      where: { id: addressId },
      data: {
        fullName: input.fullName.trim(),
        phone: input.phone.trim(),
        addressLine1: input.addressLine1.trim(),
        addressLine2: input.addressLine2 ? input.addressLine2.trim() : null,
        city: input.city.trim(),
        state: input.state.trim(),
        postalCode: input.postalCode.trim(),
        country: input.country || 'India',
        addressType: input.addressType || 'BOTH',
        isDefault: input.isDefault,
      },
    });
  });
}

export async function deleteCustomerAddress(
  app: FastifyInstance,
  customerId: string,
  addressId: string
) {
  const address = await app.prisma.websiteCustomerAddress.findFirst({
    where: { id: addressId, customerId },
  });

  if (!address) {
    throw new AppError('NOT_FOUND', 'Address record not found or access denied.', 404);
  }

  await app.prisma.websiteCustomerAddress.delete({
    where: { id: addressId },
  });

  return { deleted: true, addressId };
}

// ==========================================
// ADMIN CUSTOMER SERVICES
// ==========================================

export async function listAdminCustomers(app: FastifyInstance, query?: AdminCustomerQueryInput) {
  let websiteId = query?.websiteId;
  if (!websiteId) {
    websiteId = await getOrCreateDefaultWebsiteId(app);
  }

  const page = query?.page || 1;
  const limit = query?.limit || 20;
  const skip = (page - 1) * limit;

  const where: Prisma.WebsiteCustomerWhereInput = {
    websiteId,
  };

  if (query?.status) {
    where.status = query.status as any;
  }

  if (query?.search) {
    where.OR = [
      { firstName: { contains: query.search, mode: 'insensitive' } },
      { lastName: { contains: query.search, mode: 'insensitive' } },
      { email: { contains: query.search, mode: 'insensitive' } },
      { phone: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  const [customers, total] = await Promise.all([
    app.prisma.websiteCustomer.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        websiteId: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        status: true,
        createdAt: true,
        _count: {
          select: {
            orders: true,
            addresses: true,
          },
        },
      },
    }),
    app.prisma.websiteCustomer.count({ where }),
  ]);

  return {
    items: customers,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

export async function getAdminCustomerById(app: FastifyInstance, customerId: string) {
  const customer = await app.prisma.websiteCustomer.findUnique({
    where: { id: customerId },
    select: {
      id: true,
      websiteId: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      website: { select: { id: true, name: true, code: true } },
      addresses: { orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }] },
      orders: {
        take: 10,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          orderNumber: true,
          totalAmount: true,
          status: true,
          createdAt: true,
        },
      },
    },
  });

  if (!customer) {
    throw new AppError('NOT_FOUND', 'Customer account not found.', 404);
  }

  return customer;
}

export async function updateAdminCustomerStatus(
  app: FastifyInstance,
  customerId: string,
  input: AdminUpdateCustomerStatusInput
) {
  const customer = await app.prisma.websiteCustomer.findUnique({
    where: { id: customerId },
  });

  if (!customer) {
    throw new AppError('NOT_FOUND', 'Customer account not found.', 404);
  }

  const updatedCustomer = await app.prisma.websiteCustomer.update({
    where: { id: customerId },
    data: { status: input.status as any },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      status: true,
      updatedAt: true,
    },
  });

  return updatedCustomer;
}
