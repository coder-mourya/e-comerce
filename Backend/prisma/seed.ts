import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const ADMIN_EMAIL = 'admin@appadvent.com';
const ADMIN_PASSWORD = 'String@123';

async function main() {
  console.log('Seeding e-commerce database...');

  // 1. Create Super Administrator (Main Platform Admin)
  const superAdminPasswordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  const superAdmin = await prisma.user.upsert({
    where: { email: ADMIN_EMAIL },
    update: {
      name: 'Super Administrator',
      passwordHash: superAdminPasswordHash,
      status: 'ACTIVE',
    },
    create: {
      name: 'Super Administrator',
      email: ADMIN_EMAIL,
      passwordHash: superAdminPasswordHash,
      status: 'ACTIVE',
    },
  });
  console.log(`  ✓ Super Admin Created: ${superAdmin.email} (Password: ${ADMIN_PASSWORD})`);

  // 2. Create Default E-Commerce Website
  const defaultWebsite = await prisma.website.upsert({
    where: { code: 'dental-in' },
    update: {
      name: 'Dental Store India',
      status: 'ACTIVE',
      currency: 'INR',
    },
    create: {
      name: 'Dental Store India',
      code: 'dental-in',
      domain: 'localhost',
      status: 'ACTIVE',
      currency: 'INR',
      supportEmail: 'support@dentalstore.in',
      supportPhone: '+91 98765 43210',
    },
  });
  console.log(`  ✓ Website Created/Verified: ${defaultWebsite.name} (Code: ${defaultWebsite.code})`);

  // 3. Set Super Admin location preference to default website
  await prisma.websiteAdminPreference.upsert({
    where: { userId: superAdmin.id },
    update: {
      lastLocation: 'WEBSITE_ADMIN',
      lastSelectedWebsiteId: defaultWebsite.id,
    },
    create: {
      userId: superAdmin.id,
      lastLocation: 'WEBSITE_ADMIN',
      lastSelectedWebsiteId: defaultWebsite.id,
    },
  });

  // 4. Create Default Website Subadmin
  const subadminPasswordHash = await bcrypt.hash('Admin@123', 10);
  const subadmin = await prisma.websiteSubadmin.upsert({
    where: {
      websiteId_email: {
        websiteId: defaultWebsite.id,
        email: 'admin@dentalstore.in',
      },
    },
    update: {
      name: 'Store Administrator',
      passwordHash: subadminPasswordHash,
      status: 'ACTIVE',
    },
    create: {
      websiteId: defaultWebsite.id,
      name: 'Store Administrator',
      email: 'admin@dentalstore.in',
      phone: '+919876543210',
      passwordHash: subadminPasswordHash,
      status: 'ACTIVE',
    },
  });
  console.log(`  ✓ Subadmin Created: ${subadmin.email} (Password: Admin@123)`);

  // 5. Create Demo Categories
  const categoriesData = [
    {
      name: 'Dental Loupes',
      slug: 'dental-loupes',
      description: 'High precision optical loupes and illumination systems',
      sortOrder: 1,
    },
    {
      name: 'Surgical Lights',
      slug: 'surgical-lights',
      description: 'Ultra-bright wireless and wired surgical headlight systems',
      sortOrder: 2,
    },
    {
      name: 'Accessories',
      slug: 'accessories',
      description: 'Protective shields, mounts, batteries, and spare cables',
      sortOrder: 3,
    },
  ];

  for (const cat of categoriesData) {
    await prisma.websiteCategory.upsert({
      where: {
        websiteId_slug: {
          websiteId: defaultWebsite.id,
          slug: cat.slug,
        },
      },
      update: {
        name: cat.name,
        description: cat.description,
        sortOrder: cat.sortOrder,
      },
      create: {
        websiteId: defaultWebsite.id,
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        sortOrder: cat.sortOrder,
        isVisible: true,
      },
    });
  }
  console.log(`  ✓ Demo Categories Created`);

  // 6. Create Demo Customer Account
  const customerPasswordHash = await bcrypt.hash('Secret@123', 10);
  const demoCustomer = await prisma.websiteCustomer.upsert({
    where: {
      websiteId_email: {
        websiteId: defaultWebsite.id,
        email: 'rahul.sharma@example.com',
      },
    },
    update: {
      firstName: 'Rahul',
      lastName: 'Sharma',
      phone: '+919876543210',
      status: 'ACTIVE',
    },
    create: {
      websiteId: defaultWebsite.id,
      firstName: 'Rahul',
      lastName: 'Sharma',
      email: 'rahul.sharma@example.com',
      phone: '+919876543210',
      passwordHash: customerPasswordHash,
      status: 'ACTIVE',
    },
  });

  await prisma.websiteCustomerAddress.upsert({
    where: { id: 'a1b2c3d4-e5f6-7890-abcd-1234567890ab' },
    update: {},
    create: {
      id: 'a1b2c3d4-e5f6-7890-abcd-1234567890ab',
      websiteId: defaultWebsite.id,
      customerId: demoCustomer.id,
      fullName: 'Rahul Sharma',
      phone: '+919876543210',
      addressLine1: 'Flat 402, Sunshine Heights',
      addressLine2: 'MG Road, Indiranagar',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560038',
      country: 'India',
      addressType: 'BOTH',
      isDefault: true,
    },
  });

  // Seed Customer Wallet with demo balance
  await prisma.websiteWallet.upsert({
    where: {
      websiteId_customerId: {
        websiteId: defaultWebsite.id,
        customerId: demoCustomer.id,
      },
    },
    update: {},
    create: {
      websiteId: defaultWebsite.id,
      customerId: demoCustomer.id,
      balance: 1500.0,
      currency: 'INR',
    },
  });

  console.log(`  ✓ Customer & Wallet Seeded: ${demoCustomer.firstName} ${demoCustomer.lastName} (${demoCustomer.email})`);
  console.log('\nSeed complete!');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
