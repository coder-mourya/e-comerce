import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

// Copy of getPermissions from auth.service.ts
function getPermissions(user: any): string[] {
  const codes = new Set<string>();

  if (user.userPermissions && Array.isArray(user.userPermissions) && user.userPermissions.length > 0) {
    user.userPermissions.forEach((up) => {
      const code = up.permission?.code;
      if (code && up.overrideType === 'GRANT') {
        codes.add(code);
      }
    });
  } else {
    if (user.role?.permissions && Array.isArray(user.role.permissions)) {
      user.role.permissions.forEach((rp) => {
        if (rp.permission?.code) {
          codes.add(rp.permission.code);
        }
      });
    }
  }

  return Array.from(codes);
}

async function main() {
  const user = await prisma.user.findUnique({
    where: { id: '429674b9-3f6a-483b-96e2-9dc4cbfde481' },
    include: {
      role: {
        include: {
          permissions: {
            include: {
              permission: true,
            },
          },
        },
      },
      userPermissions: {
        include: {
          permission: true,
        },
      },
      distributor: true,
    },
  });

  if (!user) {
    console.log('User not found');
    return;
  }

  const permissions = getPermissions(user);
  console.log('Calculated permissions for Atul:', permissions);
}

main().catch(console.error).finally(() => prisma.$disconnect());
