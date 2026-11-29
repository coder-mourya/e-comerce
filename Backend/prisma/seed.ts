import {
  PrismaClient,
  EcomOrderStatus,
  EcomPaymentStatus,
  EcomFulfillmentStatus,
  EcomPaymentMethod,
  EcomPaymentTransactionType,
  EcomRefundDestination,
  EcomRefundStatus,
  EcomWalletTransactionType,
  EcomInventoryChangeType,
  EcomTicketPriority,
  EcomTicketStatus,
  EcomMessageSenderType,
  EcomShipmentStatus,
  EcomProductStatus,
  EcomCustomerStatus,
  EcomAddressType,
} from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL || 'admin@appadvent.com';
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'String@123';
const SUBADMIN_PASSWORD = process.env.SEED_SUBADMIN_PASSWORD || 'Admin@123';
const CUSTOMER_PASSWORD = process.env.SEED_CUSTOMER_PASSWORD || 'Secret@123';

async function main() {
  console.log('Seeding e-commerce database with common e-commerce dummy data...');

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
  console.log(`  ✓ Super Admin: ${superAdmin.email} (Password: ${ADMIN_PASSWORD})`);

  // 2. Create or Find Default Website
  let defaultWebsite = await prisma.website.findFirst({
    where: {
      OR: [
        { code: 'E-Commerce' },
        { code: 'dental-in' },
        { domain: 'localhost' },
      ],
    },
  });

  if (!defaultWebsite) {
    defaultWebsite = await prisma.website.create({
      data: {
        name: 'Apex E-Commerce Store',
        code: 'E-Commerce',
        domain: 'localhost',
        status: EcomCustomerStatus.ACTIVE,
        currency: 'INR',
        supportEmail: 'support@apexstore.in',
        supportPhone: '+91 98765 43210',
      },
    });
  } else {
    defaultWebsite = await prisma.website.update({
      where: { id: defaultWebsite.id },
      data: {
        name: 'Apex E-Commerce Store',
        status: EcomCustomerStatus.ACTIVE,
        currency: 'INR',
        supportEmail: 'support@apexstore.in',
        supportPhone: '+91 98765 43210',
      },
    });
  }
  console.log(`  ✓ Website: ${defaultWebsite.name} (Code: ${defaultWebsite.code})`);

  // 3. Set Super Admin Preference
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
  const subadminPasswordHash = await bcrypt.hash(SUBADMIN_PASSWORD, 10);
  const subadmin = await prisma.websiteSubadmin.upsert({
    where: {
      websiteId_email: {
        websiteId: defaultWebsite.id,
        email: 'admin@apexstore.in',
      },
    },
    update: {
      name: 'Store Manager',
      passwordHash: subadminPasswordHash,
      status: 'ACTIVE',
    },
    create: {
      websiteId: defaultWebsite.id,
      name: 'Store Manager',
      email: 'admin@apexstore.in',
      phone: '+919876543210',
      passwordHash: subadminPasswordHash,
      status: 'ACTIVE',
    },
  });
  console.log(`  ✓ Subadmin: ${subadmin.email} (Password: Admin@123)`);

  // 5. Seed Website Settings
  const settingsData = [
    {
      key: 'general_settings',
      value: {
        storeName: 'Apex E-Commerce Store',
        tagline: 'Premium Lifestyle, Electronics & Fashion',
        currency: 'INR',
        timezone: 'Asia/Kolkata',
        maintenanceMode: false,
      },
    },
    {
      key: 'shipping_settings',
      value: {
        standardShippingFee: 99.0,
        freeShippingThreshold: 999.0,
        expressShippingFee: 199.0,
        enableCod: true,
      },
    },
    {
      key: 'payment_gateways',
      value: {
        razorpay: { enabled: true, mode: 'test' },
        stripe: { enabled: true, mode: 'test' },
        cod: { enabled: true },
        wallet: { enabled: true },
      },
    },
  ];

  for (const s of settingsData) {
    await prisma.websiteSetting.upsert({
      where: {
        websiteId_key: {
          websiteId: defaultWebsite.id,
          key: s.key,
        },
      },
      update: { value: s.value },
      create: {
        websiteId: defaultWebsite.id,
        key: s.key,
        value: s.value,
      },
    });
  }
  console.log(`  ✓ Website Settings Configured`);

  // 6. Seed Common E-Commerce Categories (Hierarchical with Parents & Children)
  const parentCategories = [
    {
      name: 'Electronics',
      slug: 'electronics',
      description: 'Cutting-edge consumer electronics, gadgets, and smart devices',
      imageUrl: 'https://images.unsplash.com/photo-1498049794561-7780e7231661?w=600&auto=format&fit=crop&q=80',
      sortOrder: 1,
    },
    {
      name: 'Fashion & Apparel',
      slug: 'fashion-apparel',
      description: 'Contemporary casual, formal, and athletic fashion wear',
      imageUrl: 'https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?w=600&auto=format&fit=crop&q=80',
      sortOrder: 2,
    },
    {
      name: 'Home & Workspace',
      slug: 'home-workspace',
      description: 'Ergonomic furniture, workspace accessories, and ambient lighting',
      imageUrl: 'https://images.unsplash.com/photo-1524758631624-e2822e304c36?w=600&auto=format&fit=crop&q=80',
      sortOrder: 3,
    },
    {
      name: 'Health & Personal Care',
      slug: 'health-personal-care',
      description: 'Daily grooming, oral care, and premium personal wellness devices',
      imageUrl: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=600&auto=format&fit=crop&q=80',
      sortOrder: 4,
    },
  ];

  const parentCatMap: Record<string, string> = {};

  for (const cat of parentCategories) {
    const record = await prisma.websiteCategory.upsert({
      where: {
        websiteId_slug: {
          websiteId: defaultWebsite.id,
          slug: cat.slug,
        },
      },
      update: {
        name: cat.name,
        description: cat.description,
        imageUrl: cat.imageUrl,
        sortOrder: cat.sortOrder,
        isVisible: true,
      },
      create: {
        websiteId: defaultWebsite.id,
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        imageUrl: cat.imageUrl,
        sortOrder: cat.sortOrder,
        isVisible: true,
      },
    });
    parentCatMap[cat.slug] = record.id;
  }

  // Child Categories
  const childCategories = [
    {
      name: 'Audio & Headphones',
      slug: 'audio-headphones',
      parentSlug: 'electronics',
      description: 'Wireless noise-canceling headphones, earbuds, and speakers',
      imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=80',
      sortOrder: 1,
    },
    {
      name: 'Smart Wearables',
      slug: 'smart-wearables',
      parentSlug: 'electronics',
      description: 'Smartwatches, fitness bands, and health trackers',
      imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80',
      sortOrder: 2,
    },
    {
      name: 'Mobile Accessories',
      slug: 'mobile-accessories',
      parentSlug: 'electronics',
      description: 'Fast chargers, cables, power banks, and phone docks',
      imageUrl: 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=600&auto=format&fit=crop&q=80',
      sortOrder: 3,
    },
    {
      name: "Men's Fashion",
      slug: 'mens-fashion',
      parentSlug: 'fashion-apparel',
      description: 'Casual cotton shirts, formal wear, and jackets',
      imageUrl: 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=600&auto=format&fit=crop&q=80',
      sortOrder: 1,
    },
    {
      name: "Women's Fashion",
      slug: 'womens-fashion',
      parentSlug: 'fashion-apparel',
      description: 'Trendy casual wear, dresses, and work-ready tops',
      imageUrl: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=600&auto=format&fit=crop&q=80',
      sortOrder: 2,
    },
    {
      name: 'Ergonomic Furniture',
      slug: 'ergonomic-furniture',
      parentSlug: 'home-workspace',
      description: 'High-back mesh chairs, motorized standing desks, and footrests',
      imageUrl: 'https://images.unsplash.com/photo-1580481077195-c22ae9a3f7e4?w=600&auto=format&fit=crop&q=80',
      sortOrder: 1,
    },
    {
      name: 'Oral Care & Wellness',
      slug: 'oral-care',
      parentSlug: 'health-personal-care',
      description: 'Sonic electric toothbrushes, water flossers, and replacement heads',
      imageUrl: 'https://images.unsplash.com/photo-1559591937-e62fb330bc1f?w=600&auto=format&fit=crop&q=80',
      sortOrder: 1,
    },
  ];

  const catMap: Record<string, string> = { ...parentCatMap };

  for (const cat of childCategories) {
    const parentId = parentCatMap[cat.parentSlug];
    const record = await prisma.websiteCategory.upsert({
      where: {
        websiteId_slug: {
          websiteId: defaultWebsite.id,
          slug: cat.slug,
        },
      },
      update: {
        parentId,
        name: cat.name,
        description: cat.description,
        imageUrl: cat.imageUrl,
        sortOrder: cat.sortOrder,
        isVisible: true,
      },
      create: {
        websiteId: defaultWebsite.id,
        parentId,
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        imageUrl: cat.imageUrl,
        sortOrder: cat.sortOrder,
        isVisible: true,
      },
    });
    catMap[cat.slug] = record.id;
  }
  console.log(`  ✓ E-Commerce Categories Created (Parent & Child Hierarchy)`);

  // 7. Seed Common E-Commerce Products with Images, Options, and Variants
  const productsData = [
    {
      title: 'Sony WH-1000XM5 Wireless Headphones',
      slug: 'sony-wh-1000xm5-wireless-headphones',
      categorySlug: 'audio-headphones',
      brand: 'Sony',
      description:
        'Industry-leading noise canceling with two processors and 8 microphones. Enjoy magnificent sound quality, ultra-clear hands-free calling, and up to 30 hours of battery life with quick charging.',
      specifications: {
        'Headphone Type': 'Closed, dynamic',
        'Driver Unit': '30 mm',
        'Noise Cancellation': 'Dual Processor ANC',
        'Battery Life': 'Max 30 hrs (NC ON)',
        'Bluetooth Version': '5.2',
        Weight: '250 g',
      },
      tags: ['electronics', 'headphones', 'audio', 'anc', 'wireless', 'sony'],
      basePrice: 24999.0,
      compareAtPrice: 29990.0,
      sku: 'SONY-XM5-BASE',
      isFeatured: true,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&auto=format&fit=crop&q=80',
          altText: 'Sony WH-1000XM5 Black front angle',
          isPrimary: true,
          sortOrder: 1,
        },
        {
          url: 'https://images.unsplash.com/photo-1484704849700-f032a568e944?w=800&auto=format&fit=crop&q=80',
          altText: 'Sony WH-1000XM5 Silver folded view',
          isPrimary: false,
          sortOrder: 2,
        },
      ],
      options: [
        {
          name: 'Color',
          values: ['Midnight Black', 'Platinum Silver'],
        },
      ],
      variants: [
        {
          title: 'Midnight Black',
          sku: 'SONY-XM5-BLK',
          price: 24999.0,
          compareAtPrice: 29990.0,
          costPrice: 18500.0,
          optionValues: { Color: 'Midnight Black' },
          imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&auto=format&fit=crop&q=80',
          stock: 35,
        },
        {
          title: 'Platinum Silver',
          sku: 'SONY-XM5-SLV',
          price: 24999.0,
          compareAtPrice: 29990.0,
          costPrice: 18500.0,
          optionValues: { Color: 'Platinum Silver' },
          imageUrl: 'https://images.unsplash.com/photo-1484704849700-f032a568e944?w=800&auto=format&fit=crop&q=80',
          stock: 20,
        },
      ],
    },
    {
      title: 'Apple Watch Series 9 GPS + Cellular',
      slug: 'apple-watch-series-9',
      categorySlug: 'smart-wearables',
      brand: 'Apple',
      description:
        'Smarter, brighter, and mightier. Powered by the S9 chip with Double Tap gesture, brighter Always-On Retina display, advanced health and fitness sensors, and precision finding for iPhone.',
      specifications: {
        Processor: 'S9 SiP with 64-bit dual-core',
        Display: 'Always-On Retina OLED, up to 2000 nits',
        'Water Resistance': '50 meters swimproof',
        Connectivity: 'GPS, Cellular, Wi-Fi, Bluetooth 5.3',
        Sensors: 'Blood Oxygen, ECG, Temperature, Fall Detection',
      },
      tags: ['smartwatch', 'apple', 'wearables', 'fitness', 'tech'],
      basePrice: 39900.0,
      compareAtPrice: 44900.0,
      sku: 'AW9-BASE',
      isFeatured: true,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80',
          altText: 'Apple Watch Series 9 on wrist',
          isPrimary: true,
          sortOrder: 1,
        },
      ],
      options: [
        {
          name: 'Case Size',
          values: ['41mm', '45mm'],
        },
        {
          name: 'Strap Color',
          values: ['Midnight', 'Starlight'],
        },
      ],
      variants: [
        {
          title: '41mm / Midnight',
          sku: 'AW9-41-MID',
          price: 39900.0,
          compareAtPrice: 44900.0,
          costPrice: 31000.0,
          optionValues: { 'Case Size': '41mm', 'Strap Color': 'Midnight' },
          imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80',
          stock: 18,
        },
        {
          title: '45mm / Midnight',
          sku: 'AW9-45-MID',
          price: 42900.0,
          compareAtPrice: 47900.0,
          costPrice: 33500.0,
          optionValues: { 'Case Size': '45mm', 'Strap Color': 'Midnight' },
          imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80',
          stock: 25,
        },
        {
          title: '45mm / Starlight',
          sku: 'AW9-45-STR',
          price: 42900.0,
          compareAtPrice: 47900.0,
          costPrice: 33500.0,
          optionValues: { 'Case Size': '45mm', 'Strap Color': 'Starlight' },
          imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80',
          stock: 15,
        },
      ],
    },
    {
      title: 'UrbanFit Classic Cotton Oxford Shirt',
      slug: 'urbanfit-classic-cotton-oxford-shirt',
      categorySlug: 'mens-fashion',
      brand: 'UrbanFit',
      description:
        'Crafted from 100% long-staple combed cotton with durable double-stitched seams. Features button-down collar, comfortable regular fit, and pre-shrunk fabric for lasting comfort.',
      specifications: {
        Material: '100% Combed Cotton',
        Fit: 'Regular Modern Fit',
        Collar: 'Button-Down Oxford',
        Sleeve: 'Full Sleeve with adjustable cuffs',
        Care: 'Machine wash cold with like colors',
      },
      tags: ['clothing', 'mens-fashion', 'shirt', 'oxford', 'cotton', 'casual'],
      basePrice: 1499.0,
      compareAtPrice: 2499.0,
      sku: 'UF-SHIRT-BASE',
      isFeatured: false,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=800&auto=format&fit=crop&q=80',
          altText: 'Classic Oxford Cotton Shirt in Navy',
          isPrimary: true,
          sortOrder: 1,
        },
      ],
      options: [
        {
          name: 'Size',
          values: ['M', 'L', 'XL'],
        },
        {
          name: 'Color',
          values: ['Sky Blue', 'Navy Blue', 'Crisp White'],
        },
      ],
      variants: [
        {
          title: 'M / Sky Blue',
          sku: 'UF-SHIRT-SKY-M',
          price: 1499.0,
          compareAtPrice: 2499.0,
          costPrice: 650.0,
          optionValues: { Size: 'M', Color: 'Sky Blue' },
          imageUrl: 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=800&auto=format&fit=crop&q=80',
          stock: 45,
        },
        {
          title: 'L / Sky Blue',
          sku: 'UF-SHIRT-SKY-L',
          price: 1499.0,
          compareAtPrice: 2499.0,
          costPrice: 650.0,
          optionValues: { Size: 'L', Color: 'Sky Blue' },
          imageUrl: 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=800&auto=format&fit=crop&q=80',
          stock: 40,
        },
        {
          title: 'M / Navy Blue',
          sku: 'UF-SHIRT-NVY-M',
          price: 1499.0,
          compareAtPrice: 2499.0,
          costPrice: 650.0,
          optionValues: { Size: 'M', Color: 'Navy Blue' },
          imageUrl: 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=800&auto=format&fit=crop&q=80',
          stock: 50,
        },
        {
          title: 'L / Navy Blue',
          sku: 'UF-SHIRT-NVY-L',
          price: 1499.0,
          compareAtPrice: 2499.0,
          costPrice: 650.0,
          optionValues: { Size: 'L', Color: 'Navy Blue' },
          imageUrl: 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=800&auto=format&fit=crop&q=80',
          stock: 35,
        },
        {
          title: 'XL / Crisp White',
          sku: 'UF-SHIRT-WHT-XL',
          price: 1499.0,
          compareAtPrice: 2499.0,
          costPrice: 650.0,
          optionValues: { Size: 'XL', Color: 'Crisp White' },
          imageUrl: 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=800&auto=format&fit=crop&q=80',
          stock: 25,
        },
      ],
    },
    {
      title: 'ErgoPro Matrix High-Back Mesh Chair',
      slug: 'ergopro-matrix-high-back-mesh-chair',
      categorySlug: 'ergonomic-furniture',
      brand: 'ErgoPro',
      description:
        'Engineered for 12+ hour comfort. Features dynamic breathable mesh, adjustable 3D lumbar support, multi-angle tilt lock, 4D armrests, and certified Class-4 hydraulic gas lift.',
      specifications: {
        'Weight Capacity': '150 kg',
        Mechanism: 'Syncro-tilt with 4-position lock',
        Base: 'Heavy-duty polished aluminum',
        Castors: '65mm PU nylon silent wheels',
        Certification: 'BIFMA Level 3 & GreenGuard Gold',
      },
      tags: ['furniture', 'chair', 'ergonomic', 'office', 'wfh', 'desk'],
      basePrice: 11999.0,
      compareAtPrice: 16999.0,
      sku: 'ERGO-CHAIR-BASE',
      isFeatured: true,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1580481077195-c22ae9a3f7e4?w=800&auto=format&fit=crop&q=80',
          altText: 'ErgoPro High Back Mesh Chair in Studio',
          isPrimary: true,
          sortOrder: 1,
        },
      ],
      options: [
        {
          name: 'Color',
          values: ['Charcoal Black', 'Slate Grey'],
        },
        {
          name: 'Headrest',
          values: ['With 3D Headrest', 'Without Headrest'],
        },
      ],
      variants: [
        {
          title: 'Charcoal Black / With 3D Headrest',
          sku: 'ERGO-CHAIR-BLK-HDR',
          price: 11999.0,
          compareAtPrice: 16999.0,
          costPrice: 7500.0,
          optionValues: { Color: 'Charcoal Black', Headrest: 'With 3D Headrest' },
          imageUrl: 'https://images.unsplash.com/photo-1580481077195-c22ae9a3f7e4?w=800&auto=format&fit=crop&q=80',
          stock: 12,
        },
        {
          title: 'Slate Grey / With 3D Headrest',
          sku: 'ERGO-CHAIR-GRY-HDR',
          price: 11999.0,
          compareAtPrice: 16999.0,
          costPrice: 7500.0,
          optionValues: { Color: 'Slate Grey', Headrest: 'With 3D Headrest' },
          imageUrl: 'https://images.unsplash.com/photo-1580481077195-c22ae9a3f7e4?w=800&auto=format&fit=crop&q=80',
          stock: 8,
        },
        {
          title: 'Charcoal Black / Without Headrest',
          sku: 'ERGO-CHAIR-BLK-STD',
          price: 9999.0,
          compareAtPrice: 14999.0,
          costPrice: 6200.0,
          optionValues: { Color: 'Charcoal Black', Headrest: 'Without Headrest' },
          imageUrl: 'https://images.unsplash.com/photo-1580481077195-c22ae9a3f7e4?w=800&auto=format&fit=crop&q=80',
          stock: 15,
        },
      ],
    },
    {
      title: 'SonicGlow Electric Toothbrush Pro with UV Sanitizer',
      slug: 'sonicglow-electric-toothbrush-pro',
      categorySlug: 'oral-care',
      brand: 'SonicGlow',
      description:
        'Deliver dentist-grade clean at home with 42,000 vibrations per minute sonic motor, 5 cleaning modes, 2-minute quad-pacer smart timer, and a travel case with built-in UV-C sanitizer.',
      specifications: {
        'Vibration Frequency': 'Up to 42,000 VPM',
        Modes: 'Clean, White, Polish, Gum Care, Sensitive',
        'Battery Life': '45 days per charge',
        Waterproofing: 'IPX8 fully submersible',
        'Sanitizer Technology': 'UV-C 99.9% germ elimination',
      },
      tags: ['health', 'oral-care', 'dental', 'toothbrush', 'electric', 'hygiene'],
      basePrice: 2499.0,
      compareAtPrice: 3799.0,
      sku: 'SONIC-BRUSH-BASE',
      isFeatured: false,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1559591937-e62fb330bc1f?w=800&auto=format&fit=crop&q=80',
          altText: 'SonicGlow Electric Toothbrush and sanitizing dock',
          isPrimary: true,
          sortOrder: 1,
        },
      ],
      options: [
        {
          name: 'Color',
          values: ['Glacier White', 'Matte Black'],
        },
      ],
      variants: [
        {
          title: 'Glacier White',
          sku: 'SONIC-BRUSH-WHT',
          price: 2499.0,
          compareAtPrice: 3799.0,
          costPrice: 1100.0,
          optionValues: { Color: 'Glacier White' },
          imageUrl: 'https://images.unsplash.com/photo-1559591937-e62fb330bc1f?w=800&auto=format&fit=crop&q=80',
          stock: 40,
        },
        {
          title: 'Matte Black',
          sku: 'SONIC-BRUSH-BLK',
          price: 2499.0,
          compareAtPrice: 3799.0,
          costPrice: 1100.0,
          optionValues: { Color: 'Matte Black' },
          imageUrl: 'https://images.unsplash.com/photo-1559591937-e62fb330bc1f?w=800&auto=format&fit=crop&q=80',
          stock: 35,
        },
      ],
    },
    {
      title: 'Anker 65W GaN Fast Charger Trio',
      slug: 'anker-65w-gan-fast-charger-trio',
      categorySlug: 'mobile-accessories',
      brand: 'Anker',
      description:
        'Compact high-speed multi-device charger powered by GaN II technology. Powers MacBook Pro, iPad, and iPhone simultaneously with dual USB-C ports and one USB-A port.',
      specifications: {
        'Total Output': '65W Max',
        'Port Configuration': '2x USB-C + 1x USB-A',
        Technology: 'GaN II Fast Charging',
        Compatibility: 'Laptops, Tablets, Phones, Earbuds',
        Dimensions: '38 x 29 x 66 mm',
      },
      tags: ['electronics', 'charger', 'fast-charging', 'gan', 'accessories'],
      basePrice: 2999.0,
      compareAtPrice: 3999.0,
      sku: 'ANKER-65W-BASE',
      isFeatured: false,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=800&auto=format&fit=crop&q=80',
          altText: 'Anker 65W GaN Charger plugged into wall',
          isPrimary: true,
          sortOrder: 1,
        },
      ],
      options: [
        {
          name: 'Color',
          values: ['Space Gray', 'Arctic White'],
        },
      ],
      variants: [
        {
          title: 'Space Gray',
          sku: 'ANKER-65W-GRY',
          price: 2999.0,
          compareAtPrice: 3999.0,
          costPrice: 1450.0,
          optionValues: { Color: 'Space Gray' },
          imageUrl: 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=800&auto=format&fit=crop&q=80',
          stock: 75,
        },
        {
          title: 'Arctic White',
          sku: 'ANKER-65W-WHT',
          price: 2999.0,
          compareAtPrice: 3999.0,
          costPrice: 1450.0,
          optionValues: { Color: 'Arctic White' },
          imageUrl: 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=800&auto=format&fit=crop&q=80',
          stock: 60,
        },
      ],
    },
  ];

  const seededVariantMap: Record<string, { id: string; productId: string; price: number; title: string }> = {};

  for (const prodData of productsData) {
    const categoryId = catMap[prodData.categorySlug];

    const product = await prisma.websiteProduct.upsert({
      where: {
        websiteId_slug: {
          websiteId: defaultWebsite.id,
          slug: prodData.slug,
        },
      },
      update: {
        categoryId,
        title: prodData.title,
        brand: prodData.brand,
        description: prodData.description,
        specifications: prodData.specifications,
        tags: prodData.tags,
        basePrice: prodData.basePrice,
        compareAtPrice: prodData.compareAtPrice,
        sku: prodData.sku,
        status: EcomProductStatus.ACTIVE,
        isVisible: true,
        isFeatured: prodData.isFeatured,
      },
      create: {
        websiteId: defaultWebsite.id,
        categoryId,
        title: prodData.title,
        slug: prodData.slug,
        brand: prodData.brand,
        description: prodData.description,
        specifications: prodData.specifications,
        tags: prodData.tags,
        basePrice: prodData.basePrice,
        compareAtPrice: prodData.compareAtPrice,
        sku: prodData.sku,
        status: EcomProductStatus.ACTIVE,
        isVisible: true,
        isFeatured: prodData.isFeatured,
      },
    });

    // Clean old images and insert fresh ones
    await prisma.websiteProductImage.deleteMany({ where: { productId: product.id } });
    for (const img of prodData.images) {
      await prisma.websiteProductImage.create({
        data: {
          productId: product.id,
          url: img.url,
          altText: img.altText,
          isPrimary: img.isPrimary,
          sortOrder: img.sortOrder,
        },
      });
    }

    // Options & Values
    await prisma.websiteProductOption.deleteMany({ where: { productId: product.id } });
    for (let i = 0; i < prodData.options.length; i++) {
      const opt = prodData.options[i];
      const createdOpt = await prisma.websiteProductOption.create({
        data: {
          productId: product.id,
          name: opt.name,
          position: i,
        },
      });

      for (let j = 0; j < opt.values.length; j++) {
        await prisma.websiteProductOptionValue.create({
          data: {
            optionId: createdOpt.id,
            value: opt.values[j],
            position: j,
          },
        });
      }
    }

    // Product Variants & Inventory
    for (const v of prodData.variants) {
      const variant = await prisma.websiteProductVariant.upsert({
        where: {
          productId_sku: {
            productId: product.id,
            sku: v.sku,
          },
        },
        update: {
          title: v.title,
          price: v.price,
          compareAtPrice: v.compareAtPrice,
          costPrice: v.costPrice,
          optionValues: v.optionValues,
          imageUrl: v.imageUrl,
          isAvailable: true,
        },
        create: {
          productId: product.id,
          title: v.title,
          sku: v.sku,
          price: v.price,
          compareAtPrice: v.compareAtPrice,
          costPrice: v.costPrice,
          optionValues: v.optionValues,
          imageUrl: v.imageUrl,
          isAvailable: true,
        },
      });

      seededVariantMap[v.sku] = {
        id: variant.id,
        productId: product.id,
        price: v.price,
        title: `${prodData.title} - ${v.title}`,
      };

      // Seed Variant Inventory
      const inventory = await prisma.websiteInventory.upsert({
        where: {
          productId_variantId: {
            productId: product.id,
            variantId: variant.id,
          },
        },
        update: {
          quantity: v.stock,
          lowStockThreshold: 5,
          trackQuantity: true,
        },
        create: {
          websiteId: defaultWebsite.id,
          productId: product.id,
          variantId: variant.id,
          quantity: v.stock,
          lowStockThreshold: 5,
          trackQuantity: true,
        },
      });

      // Initial Stock-In Log
      await prisma.websiteInventoryLog.create({
        data: {
          websiteId: defaultWebsite.id,
          inventoryId: inventory.id,
          changeType: EcomInventoryChangeType.STOCK_IN,
          quantityDelta: v.stock,
          quantityAfter: v.stock,
          note: 'Initial catalog inventory intake',
        },
      });
    }
  }
  console.log(`  ✓ E-Commerce Products, Variants & Inventories Seeded`);

  // 8. Seed Customers & Addresses
  const customerPasswordHash = await bcrypt.hash(CUSTOMER_PASSWORD, 10);
  const customersData = [
    {
      firstName: 'Rahul',
      lastName: 'Sharma',
      email: 'rahul.sharma@example.com',
      phone: '+919876543210',
      walletBalance: 1500.0,
      address: {
        fullName: 'Rahul Sharma',
        phone: '+919876543210',
        addressLine1: 'Flat 402, Sunshine Heights',
        addressLine2: 'MG Road, Indiranagar',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560038',
        country: 'India',
      },
    },
    {
      firstName: 'Ananya',
      lastName: 'Iyer',
      email: 'ananya.iyer@example.com',
      phone: '+919812345678',
      walletBalance: 2500.0,
      address: {
        fullName: 'Ananya Iyer',
        phone: '+919812345678',
        addressLine1: '1201 Marina Bay Towers',
        addressLine2: 'Bandra West',
        city: 'Mumbai',
        state: 'Maharashtra',
        postalCode: '400050',
        country: 'India',
      },
    },
    {
      firstName: 'Vikram',
      lastName: 'Patel',
      email: 'vikram.patel@example.com',
      phone: '+919823456789',
      walletBalance: 750.0,
      address: {
        fullName: 'Vikram Patel',
        phone: '+919823456789',
        addressLine1: '45 Shivalik Enclave',
        addressLine2: 'Drive-in Road',
        city: 'Ahmedabad',
        state: 'Gujarat',
        postalCode: '380054',
        country: 'India',
      },
    },
  ];

  const seededCustomerMap: Record<string, { id: string; email: string; name: string; phone: string; address: any }> = {};

  for (const c of customersData) {
    const customer = await prisma.websiteCustomer.upsert({
      where: {
        websiteId_email: {
          websiteId: defaultWebsite.id,
          email: c.email,
        },
      },
      update: {
        firstName: c.firstName,
        lastName: c.lastName,
        phone: c.phone,
        status: EcomCustomerStatus.ACTIVE,
      },
      create: {
        websiteId: defaultWebsite.id,
        firstName: c.firstName,
        lastName: c.lastName,
        email: c.email,
        phone: c.phone,
        passwordHash: customerPasswordHash,
        status: EcomCustomerStatus.ACTIVE,
      },
    });

    // Customer Address
    const address = await prisma.websiteCustomerAddress.create({
      data: {
        websiteId: defaultWebsite.id,
        customerId: customer.id,
        addressType: EcomAddressType.BOTH,
        isDefault: true,
        fullName: c.address.fullName,
        phone: c.address.phone,
        addressLine1: c.address.addressLine1,
        addressLine2: c.address.addressLine2,
        city: c.address.city,
        state: c.address.state,
        postalCode: c.address.postalCode,
        country: c.address.country,
      },
    });

    // Customer Wallet & Initial Transaction
    const wallet = await prisma.websiteWallet.upsert({
      where: {
        websiteId_customerId: {
          websiteId: defaultWebsite.id,
          customerId: customer.id,
        },
      },
      update: {
        balance: c.walletBalance,
      },
      create: {
        websiteId: defaultWebsite.id,
        customerId: customer.id,
        balance: c.walletBalance,
        currency: 'INR',
      },
    });

    await prisma.websiteWalletTransaction.create({
      data: {
        walletId: wallet.id,
        transactionType: EcomWalletTransactionType.TOPUP,
        amount: c.walletBalance,
        balanceBefore: 0.0,
        balanceAfter: c.walletBalance,
        description: 'Welcome promotion balance credit',
      },
    });

    seededCustomerMap[c.email] = {
      id: customer.id,
      email: customer.email,
      name: `${customer.firstName} ${customer.lastName || ''}`.trim(),
      phone: customer.phone || '+919876543210',
      address,
    };
  }
  console.log(`  ✓ E-Commerce Customers, Addresses & Wallets Seeded`);

  // 9. Seed Active Shopping Carts
  const ananya = seededCustomerMap['ananya.iyer@example.com'];
  if (ananya && seededVariantMap['UF-SHIRT-SKY-M']) {
    const v = seededVariantMap['UF-SHIRT-SKY-M'];
    const cart = await prisma.websiteCart.create({
      data: {
        websiteId: defaultWebsite.id,
        customerId: ananya.id,
        couponCode: 'WELCOME10',
      },
    });

    await prisma.websiteCartItem.create({
      data: {
        cartId: cart.id,
        productId: v.productId,
        variantId: v.id,
        quantity: 2,
      },
    });
    console.log(`  ✓ Active Customer Cart Seeded`);
  }

  // 10. Seed Demo Orders across various realistic statuses
  const rahul = seededCustomerMap['rahul.sharma@example.com'];
  const vikram = seededCustomerMap['vikram.patel@example.com'];

  // Order 1: Delivered High-Value Order (Sony Headphones)
  if (rahul && seededVariantMap['SONY-XM5-BLK']) {
    const v = seededVariantMap['SONY-XM5-BLK'];
    const order1 = await prisma.websiteOrder.upsert({
      where: {
        websiteId_orderNumber: {
          websiteId: defaultWebsite.id,
          orderNumber: 'ORD-2026-1001',
        },
      },
      update: {},
      create: {
        websiteId: defaultWebsite.id,
        orderNumber: 'ORD-2026-1001',
        customerId: rahul.id,
        customerEmail: rahul.email,
        customerPhone: rahul.phone,
        status: EcomOrderStatus.DELIVERED,
        paymentStatus: EcomPaymentStatus.PAID,
        fulfillmentStatus: EcomFulfillmentStatus.FULFILLED,
        subtotalAmount: 24999.0,
        discountAmount: 1000.0,
        taxAmount: 2160.0,
        shippingAmount: 0.0,
        totalAmount: 26159.0,
        currency: 'INR',
        notes: 'Please leave with building security if unavailable',
      },
    });

    await prisma.websiteOrderItem.create({
      data: {
        orderId: order1.id,
        productId: v.productId,
        variantId: v.id,
        productName: 'Sony WH-1000XM5 Wireless Headphones',
        variantTitle: 'Midnight Black',
        sku: 'SONY-XM5-BLK',
        price: 24999.0,
        quantity: 1,
        totalAmount: 24999.0,
        snapshotData: {
          color: 'Midnight Black',
          warranty: '1 Year Manufacturer',
        },
      },
    });

    await prisma.websiteOrderAddress.create({
      data: {
        orderId: order1.id,
        addressType: EcomAddressType.SHIPPING,
        fullName: rahul.address.fullName,
        phone: rahul.address.phone,
        addressLine1: rahul.address.addressLine1,
        addressLine2: rahul.address.addressLine2,
        city: rahul.address.city,
        state: rahul.address.state,
        postalCode: rahul.address.postalCode,
        country: rahul.address.country,
      },
    });

    // Status Timeline
    const history1 = [
      { from: null, to: EcomOrderStatus.PENDING, remarks: 'Order placed by customer via Razorpay' },
      { from: EcomOrderStatus.PENDING, to: EcomOrderStatus.CONFIRMED, remarks: 'Payment captured successfully' },
      { from: EcomOrderStatus.CONFIRMED, to: EcomOrderStatus.PROCESSING, remarks: 'Assigned to warehouse fulfillment' },
      { from: EcomOrderStatus.PROCESSING, to: EcomOrderStatus.SHIPPED, remarks: 'Handed over to BlueDart courier' },
      { from: EcomOrderStatus.SHIPPED, to: EcomOrderStatus.DELIVERED, remarks: 'Delivered and signed by recipient' },
    ];

    for (const h of history1) {
      await prisma.websiteOrderStatusHistory.create({
        data: {
          orderId: order1.id,
          fromStatus: h.from,
          toStatus: h.to,
          changedByRole: 'SYSTEM',
          remarks: h.remarks,
        },
      });
    }

    // Payment Record
    const pay1 = await prisma.websitePayment.create({
      data: {
        websiteId: defaultWebsite.id,
        orderId: order1.id,
        paymentMethod: EcomPaymentMethod.RAZORPAY,
        amount: 26159.0,
        currency: 'INR',
        status: EcomPaymentStatus.PAID,
        gatewayName: 'Razorpay',
        gatewayOrderId: 'order_rzp_98124791',
        gatewayPaymentId: 'pay_rzp_12893798',
      },
    });

    await prisma.websitePaymentTransaction.create({
      data: {
        paymentId: pay1.id,
        transactionType: EcomPaymentTransactionType.PAYMENT_SUCCESS,
        gatewayTransactionId: 'txn_rzp_781923',
        amount: 26159.0,
        status: 'SUCCESS',
      },
    });

    // Shipment & Tracking
    const ship1 = await prisma.websiteShipment.create({
      data: {
        websiteId: defaultWebsite.id,
        orderId: order1.id,
        carrierName: 'BlueDart Express',
        trackingNumber: 'BD-98234123',
        shippingMethod: 'Express Air',
        shippingCost: 0.0,
        status: EcomShipmentStatus.DELIVERED,
      },
    });

    const trackingEvents1 = [
      { status: EcomShipmentStatus.LABEL_CREATED, location: 'Bengaluru Central Hub', desc: 'Shipping label created' },
      { status: EcomShipmentStatus.PICKED_UP, location: 'Warehouse 1', desc: 'Package picked up by courier' },
      { status: EcomShipmentStatus.IN_TRANSIT, location: 'Electronic City Hub', desc: 'In transit to delivery center' },
      { status: EcomShipmentStatus.OUT_FOR_DELIVERY, location: 'Indiranagar Hub', desc: 'Out for delivery' },
      { status: EcomShipmentStatus.DELIVERED, location: 'Bengaluru', desc: 'Successfully delivered to customer' },
    ];

    for (const ev of trackingEvents1) {
      await prisma.websiteShipmentTracking.create({
        data: {
          shipmentId: ship1.id,
          status: ev.status,
          location: ev.location,
          description: ev.desc,
          eventTimestamp: new Date(),
        },
      });
    }

    // Customer Support Ticket on Order 1
    const ticket1 = await prisma.websiteSupportTicket.upsert({
      where: {
        websiteId_ticketNumber: {
          websiteId: defaultWebsite.id,
          ticketNumber: 'TICK-1001',
        },
      },
      update: {},
      create: {
        websiteId: defaultWebsite.id,
        ticketNumber: 'TICK-1001',
        customerId: rahul.id,
        orderId: order1.id,
        subject: 'Dual device Bluetooth pairing query',
        category: 'Product Inquiry',
        priority: EcomTicketPriority.MEDIUM,
        status: EcomTicketStatus.RESOLVED,
      },
    });

    await prisma.websiteSupportMessage.createMany({
      data: [
        {
          ticketId: ticket1.id,
          senderType: EcomMessageSenderType.CUSTOMER,
          message: 'Hello, can the Sony WH-1000XM5 connect simultaneously to my MacBook Pro and Android phone?',
        },
        {
          ticketId: ticket1.id,
          senderType: EcomMessageSenderType.SUBADMIN,
          message: 'Hi Rahul! Yes, the Sony WH-1000XM5 features Bluetooth Multipoint connection. You can pair and switch between both devices seamlessly.',
        },
      ],
    });
  }

  // Order 2: Shipped Multi-item Order (Apple Watch + Fast Charger)
  if (ananya && seededVariantMap['AW9-45-STR'] && seededVariantMap['ANKER-65W-GRY']) {
    const vWatch = seededVariantMap['AW9-45-STR'];
    const vCharger = seededVariantMap['ANKER-65W-GRY'];

    const order2 = await prisma.websiteOrder.upsert({
      where: {
        websiteId_orderNumber: {
          websiteId: defaultWebsite.id,
          orderNumber: 'ORD-2026-1002',
        },
      },
      update: {},
      create: {
        websiteId: defaultWebsite.id,
        orderNumber: 'ORD-2026-1002',
        customerId: ananya.id,
        customerEmail: ananya.email,
        customerPhone: ananya.phone,
        status: EcomOrderStatus.SHIPPED,
        paymentStatus: EcomPaymentStatus.PAID,
        fulfillmentStatus: EcomFulfillmentStatus.FULFILLED,
        subtotalAmount: 45899.0,
        discountAmount: 1500.0,
        taxAmount: 3995.0,
        shippingAmount: 0.0,
        totalAmount: 48394.0,
        currency: 'INR',
      },
    });

    await prisma.websiteOrderItem.createMany({
      data: [
        {
          orderId: order2.id,
          productId: vWatch.productId,
          variantId: vWatch.id,
          productName: 'Apple Watch Series 9 GPS + Cellular',
          variantTitle: '45mm / Starlight',
          sku: 'AW9-45-STR',
          price: 42900.0,
          quantity: 1,
          totalAmount: 42900.0,
          snapshotData: { caseSize: '45mm', color: 'Starlight' },
        },
        {
          orderId: order2.id,
          productId: vCharger.productId,
          variantId: vCharger.id,
          productName: 'Anker 65W GaN Fast Charger Trio',
          variantTitle: 'Space Gray',
          sku: 'ANKER-65W-GRY',
          price: 2999.0,
          quantity: 1,
          totalAmount: 2999.0,
          snapshotData: { color: 'Space Gray', output: '65W' },
        },
      ],
    });

    await prisma.websiteOrderAddress.create({
      data: {
        orderId: order2.id,
        addressType: EcomAddressType.SHIPPING,
        fullName: ananya.address.fullName,
        phone: ananya.address.phone,
        addressLine1: ananya.address.addressLine1,
        addressLine2: ananya.address.addressLine2,
        city: ananya.address.city,
        state: ananya.address.state,
        postalCode: ananya.address.postalCode,
        country: ananya.address.country,
      },
    });

    const history2 = [
      { from: null, to: EcomOrderStatus.PENDING, remarks: 'Customer placed order with Stripe' },
      { from: EcomOrderStatus.PENDING, to: EcomOrderStatus.CONFIRMED, remarks: 'Payment authorized' },
      { from: EcomOrderStatus.CONFIRMED, to: EcomOrderStatus.PROCESSING, remarks: 'Packed in warehouse' },
      { from: EcomOrderStatus.PROCESSING, to: EcomOrderStatus.SHIPPED, remarks: 'Dispatched via Delhivery Express' },
    ];

    for (const h of history2) {
      await prisma.websiteOrderStatusHistory.create({
        data: {
          orderId: order2.id,
          fromStatus: h.from,
          toStatus: h.to,
          changedByRole: 'SYSTEM',
          remarks: h.remarks,
        },
      });
    }

    const pay2 = await prisma.websitePayment.create({
      data: {
        websiteId: defaultWebsite.id,
        orderId: order2.id,
        paymentMethod: EcomPaymentMethod.STRIPE,
        amount: 48394.0,
        currency: 'INR',
        status: EcomPaymentStatus.PAID,
        gatewayName: 'Stripe',
        gatewayPaymentId: 'ch_stripe_9823419082',
      },
    });

    await prisma.websitePaymentTransaction.create({
      data: {
        paymentId: pay2.id,
        transactionType: EcomPaymentTransactionType.PAYMENT_SUCCESS,
        gatewayTransactionId: 'txn_str_448192',
        amount: 48394.0,
        status: 'SUCCESS',
      },
    });

    const ship2 = await prisma.websiteShipment.create({
      data: {
        websiteId: defaultWebsite.id,
        orderId: order2.id,
        carrierName: 'Delhivery Surface Express',
        trackingNumber: 'DEL-7819230',
        shippingMethod: 'Express Air',
        shippingCost: 0.0,
        status: EcomShipmentStatus.IN_TRANSIT,
      },
    });

    await prisma.websiteShipmentTracking.createMany({
      data: [
        {
          shipmentId: ship2.id,
          status: EcomShipmentStatus.LABEL_CREATED,
          location: 'Bengaluru Facility',
          description: 'Airway bill generated',
          eventTimestamp: new Date(),
        },
        {
          shipmentId: ship2.id,
          status: EcomShipmentStatus.PICKED_UP,
          location: 'Bengaluru Hub',
          description: 'Package picked up by courier vehicle',
          eventTimestamp: new Date(),
        },
        {
          shipmentId: ship2.id,
          status: EcomShipmentStatus.IN_TRANSIT,
          location: 'Mumbai National Transit Hub',
          description: 'Package arrived at sorting facility',
          eventTimestamp: new Date(),
        },
      ],
    });

    // Support Ticket 2
    const ticket2 = await prisma.websiteSupportTicket.upsert({
      where: {
        websiteId_ticketNumber: {
          websiteId: defaultWebsite.id,
          ticketNumber: 'TICK-1002',
        },
      },
      update: {},
      create: {
        websiteId: defaultWebsite.id,
        ticketNumber: 'TICK-1002',
        customerId: ananya.id,
        orderId: order2.id,
        subject: 'Estimated delivery timeline for birthday gift',
        category: 'Delivery Tracking',
        priority: EcomTicketPriority.HIGH,
        status: EcomTicketStatus.IN_PROGRESS,
      },
    });

    await prisma.websiteSupportMessage.createMany({
      data: [
        {
          ticketId: ticket2.id,
          senderType: EcomMessageSenderType.CUSTOMER,
          message: 'Can you please confirm if this package will arrive in Mumbai before Saturday evening? It is a birthday surprise.',
        },
        {
          ticketId: ticket2.id,
          senderType: EcomMessageSenderType.SUBADMIN,
          message: 'Hello Ananya! Your package is already at the Mumbai sorting hub. It is scheduled for delivery by Friday afternoon.',
        },
      ],
    });
  }

  // Order 3: Processing Order Paid with Wallet (Sonic Toothbrush)
  if (vikram && seededVariantMap['SONIC-BRUSH-WHT']) {
    const vBrush = seededVariantMap['SONIC-BRUSH-WHT'];

    const order3 = await prisma.websiteOrder.upsert({
      where: {
        websiteId_orderNumber: {
          websiteId: defaultWebsite.id,
          orderNumber: 'ORD-2026-1003',
        },
      },
      update: {},
      create: {
        websiteId: defaultWebsite.id,
        orderNumber: 'ORD-2026-1003',
        customerId: vikram.id,
        customerEmail: vikram.email,
        customerPhone: vikram.phone,
        status: EcomOrderStatus.PROCESSING,
        paymentStatus: EcomPaymentStatus.PAID,
        fulfillmentStatus: EcomFulfillmentStatus.UNFULFILLED,
        subtotalAmount: 2499.0,
        discountAmount: 0.0,
        taxAmount: 225.0,
        shippingAmount: 99.0,
        walletAmountUsed: 250.0,
        totalAmount: 2573.0,
        currency: 'INR',
      },
    });

    await prisma.websiteOrderItem.create({
      data: {
        orderId: order3.id,
        productId: vBrush.productId,
        variantId: vBrush.id,
        productName: 'SonicGlow Electric Toothbrush Pro with UV Sanitizer',
        variantTitle: 'Glacier White',
        sku: 'SONIC-BRUSH-WHT',
        price: 2499.0,
        quantity: 1,
        totalAmount: 2499.0,
        snapshotData: { color: 'Glacier White' },
      },
    });

    await prisma.websiteOrderAddress.create({
      data: {
        orderId: order3.id,
        addressType: EcomAddressType.SHIPPING,
        fullName: vikram.address.fullName,
        phone: vikram.address.phone,
        addressLine1: vikram.address.addressLine1,
        addressLine2: vikram.address.addressLine2,
        city: vikram.address.city,
        state: vikram.address.state,
        postalCode: vikram.address.postalCode,
        country: vikram.address.country,
      },
    });

    await prisma.websiteOrderStatusHistory.createMany({
      data: [
        {
          orderId: order3.id,
          fromStatus: null,
          toStatus: EcomOrderStatus.PENDING,
          changedByRole: 'SYSTEM',
          remarks: 'Order placed by customer using Store Wallet + Card',
        },
        {
          orderId: order3.id,
          fromStatus: EcomOrderStatus.PENDING,
          toStatus: EcomOrderStatus.CONFIRMED,
          changedByRole: 'SYSTEM',
          remarks: 'Payment verified',
        },
        {
          orderId: order3.id,
          fromStatus: EcomOrderStatus.CONFIRMED,
          toStatus: EcomOrderStatus.PROCESSING,
          changedByRole: 'SUBADMIN',
          remarks: 'Picking items from inventory shelf B-14',
        },
      ],
    });

    await prisma.websitePayment.create({
      data: {
        websiteId: defaultWebsite.id,
        orderId: order3.id,
        paymentMethod: EcomPaymentMethod.WALLET,
        amount: 2573.0,
        currency: 'INR',
        status: EcomPaymentStatus.PAID,
        gatewayName: 'Store Wallet',
      },
    });
  }

  // Order 4: Pending Cash On Delivery (COD) Order (Ergonomic Chair)
  if (rahul && seededVariantMap['ERGO-CHAIR-BLK-HDR']) {
    const vChair = seededVariantMap['ERGO-CHAIR-BLK-HDR'];

    const order4 = await prisma.websiteOrder.upsert({
      where: {
        websiteId_orderNumber: {
          websiteId: defaultWebsite.id,
          orderNumber: 'ORD-2026-1004',
        },
      },
      update: {},
      create: {
        websiteId: defaultWebsite.id,
        orderNumber: 'ORD-2026-1004',
        customerId: rahul.id,
        customerEmail: rahul.email,
        customerPhone: rahul.phone,
        status: EcomOrderStatus.PENDING,
        paymentStatus: EcomPaymentStatus.PENDING,
        fulfillmentStatus: EcomFulfillmentStatus.UNFULFILLED,
        subtotalAmount: 11999.0,
        discountAmount: 500.0,
        taxAmount: 1035.0,
        shippingAmount: 199.0,
        totalAmount: 12733.0,
        currency: 'INR',
        notes: 'Call before delivery',
      },
    });

    await prisma.websiteOrderItem.create({
      data: {
        orderId: order4.id,
        productId: vChair.productId,
        variantId: vChair.id,
        productName: 'ErgoPro Matrix High-Back Mesh Chair',
        variantTitle: 'Charcoal Black / With 3D Headrest',
        sku: 'ERGO-CHAIR-BLK-HDR',
        price: 11999.0,
        quantity: 1,
        totalAmount: 11999.0,
        snapshotData: { color: 'Charcoal Black', headrest: '3D Headrest' },
      },
    });

    await prisma.websiteOrderAddress.create({
      data: {
        orderId: order4.id,
        addressType: EcomAddressType.SHIPPING,
        fullName: rahul.address.fullName,
        phone: rahul.address.phone,
        addressLine1: rahul.address.addressLine1,
        addressLine2: rahul.address.addressLine2,
        city: rahul.address.city,
        state: rahul.address.state,
        postalCode: rahul.address.postalCode,
        country: rahul.address.country,
      },
    });

    await prisma.websiteOrderStatusHistory.create({
      data: {
        orderId: order4.id,
        fromStatus: null,
        toStatus: EcomOrderStatus.PENDING,
        changedByRole: 'SYSTEM',
        remarks: 'Order received with Cash on Delivery (COD)',
      },
    });

    await prisma.websitePayment.create({
      data: {
        websiteId: defaultWebsite.id,
        orderId: order4.id,
        paymentMethod: EcomPaymentMethod.COD,
        amount: 12733.0,
        currency: 'INR',
        status: EcomPaymentStatus.PENDING,
        gatewayName: 'Cash on Delivery',
      },
    });

    // Seed Sample Refund Record for past returned item
    await prisma.websiteRefund.upsert({
      where: {
        websiteId_refundNumber: {
          websiteId: defaultWebsite.id,
          refundNumber: 'REF-2026-0001',
        },
      },
      update: {},
      create: {
        websiteId: defaultWebsite.id,
        orderId: order4.id,
        refundNumber: 'REF-2026-0001',
        amount: 500.0,
        reason: 'Price guarantee difference reimbursement',
        refundDestination: EcomRefundDestination.WALLET,
        status: EcomRefundStatus.COMPLETED,
        completedAt: new Date(),
      },
    });
  }

  console.log(`  ✓ E-Commerce Orders, Order Items, Shipments, Payments & Support Tickets Seeded`);
  console.log('\n==========================================');
  console.log('🎉 Seed Complete! All E-Commerce Sections Populated:');
  console.log('  - Super Admin: admin@appadvent.com (String@123)');
  console.log('  - Store Subadmin: admin@apexstore.in (Admin@123)');
  console.log('  - Categories: 4 Top-level + 7 Hierarchical Subcategories');
  console.log('  - Products: 6 Realistic Multi-variant Products with Images & Options');
  console.log('  - Inventory: 16 Variant Inventory Records with Stock Tracking Logs');
  console.log('  - Customers: 3 Active Customers with Addresses & Wallets');
  console.log('  - Orders: 4 Orders (Delivered, Shipped, Processing, Pending COD)');
  console.log('  - Shipments: BlueDart & Delhivery with Milestone Tracking');
  console.log('  - Support: 2 Tickets with Customer-Subadmin Conversations');
  console.log('==========================================\n');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
