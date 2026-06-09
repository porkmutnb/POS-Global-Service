import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const username = process.env.SUPER_ADMIN_USERNAME!;
  const password = await bcrypt.hash(process.env.SUPER_ADMIN_PASSWORD as string, 10);
  
  const superAdmin = await prisma.user.upsert({
    where: { username: username },
    update: {},
    create: {
      username: username,
      password: password,
      email: process.env.SUPER_ADMIN_EMAIL as string,
      role: 'SUPER_ADMIN',
    },
  });

  console.log('Seed: SuperAdmin created successfully', superAdmin);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });