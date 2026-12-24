import { randomBytes, scryptSync } from "node:crypto";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const demoPassword = "CravelyDemo123!";

function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

const restaurants = [
  {
    slug: "the-native-pot",
    name: "The Native Pot",
    cuisine: "Nigerian · Soups · Swallow",
    address: "12 Ring Road, Ibadan",
    image: "https://images.unsplash.com/photo-1547592180-85f173990554?w=900&q=85",
    fee: 700,
    meals: [
      { id: "native-jollof", name: "Party Jollof Rice", description: "Smoky jollof rice served with chicken and plantain.", price: 4500, category: "Rice & mains", image: "https://images.unsplash.com/photo-1512058564366-18510be2db19?w=700&q=80" },
      { id: "native-amala", name: "Amala, Ewedu & Gbegiri", description: "Soft amala with traditional ewedu, gbegiri and assorted stew.", price: 3800, category: "Swallow & soups", image: "https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?w=700&q=80" }
    ]
  },
  {
    slug: "rice-republic",
    name: "Rice Republic",
    cuisine: "Jollof · Fried rice · Proteins",
    address: "8 Bodija Road, Ibadan",
    image: "https://images.unsplash.com/photo-1512058564366-18510be2db19?w=900&q=85",
    fee: 600,
    meals: [
      { id: "rice-jollof", name: "Classic Jollof Combo", description: "Party-style jollof, grilled chicken, plantain and slaw.", price: 4200, category: "Rice bowls", image: "https://images.unsplash.com/photo-1512058564366-18510be2db19?w=700&q=80" },
      { id: "rice-fried", name: "Fried Rice Combo", description: "Colourful fried rice with grilled chicken and vegetables.", price: 4500, category: "Rice bowls", image: "https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=700&q=80" }
    ]
  },
  {
    slug: "grill-district",
    name: "Grill District",
    cuisine: "Grills · Chicken · Barbecue",
    address: "3 Oluyole Estate, Ibadan",
    image: "https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?w=900&q=85",
    fee: 800,
    meals: [
      { id: "grill-quarter", name: "Quarter Grilled Chicken", description: "Juicy quarter chicken with chips and pepper dip.", price: 6500, category: "Grills", image: "https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?w=700&q=80" },
      { id: "grill-wings", name: "Peppered Chicken Wings", description: "Eight sticky, spicy wings finished on the grill.", price: 4800, category: "Grills", image: "https://images.unsplash.com/photo-1527477396000-e27163b481c2?w=700&q=80" }
    ]
  },
  {
    slug: "bun-and-beyond",
    name: "Bun & Beyond",
    cuisine: "Burgers · Sandwiches · Fries",
    address: "22 Ring Road, Ibadan",
    image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=900&q=85",
    fee: 650,
    meals: [
      { id: "bun-classic", name: "Classic Beef Burger", description: "Beef patty, lettuce, tomato, cheese and house sauce.", price: 4800, category: "Burgers", image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=700&q=80" },
      { id: "bun-chicken", name: "Crispy Chicken Burger", description: "Crunchy chicken fillet with slaw and creamy sauce.", price: 5200, category: "Burgers", image: "https://images.unsplash.com/photo-1606755962773-d324e0a13086?w=700&q=80" }
    ]
  },
  {
    slug: "mamas-kitchen",
    name: "Mama's Kitchen",
    cuisine: "Amala · Ewedu · Gbegiri",
    address: "5 Challenge Road, Ibadan",
    image: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=900&q=85",
    fee: 500,
    meals: [
      { id: "mama-amala", name: "Amala Special", description: "Amala with ewedu, gbegiri and assorted meat.", price: 4000, category: "Swallow", image: "https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?w=700&q=80" },
      { id: "mama-ewedu", name: "Eba & Ewedu", description: "Fresh eba with ewedu soup and stew.", price: 3200, category: "Swallow", image: "https://images.unsplash.com/photo-1547592180-85f173990554?w=700&q=80" }
    ]
  },
  {
    slug: "sip-society",
    name: "Sip Society",
    cuisine: "Smoothies · Juices · Drinks",
    address: "17 University Road, Ibadan",
    image: "https://images.unsplash.com/photo-1544145945-f90425340c7e?w=900&q=85",
    fee: 500,
    meals: [
      { id: "sip-mango", name: "Mango Smoothie", description: "A creamy blend of ripe mango and yoghurt.", price: 2500, category: "Smoothies", image: "https://images.unsplash.com/photo-1505252585461-04db1eb84625?w=700&q=80" },
      { id: "sip-watermelon", name: "Watermelon Cooler", description: "Fresh watermelon juice served chilled.", price: 1800, category: "Fresh juices", image: "https://images.unsplash.com/photo-1544145945-f90425340c7e?w=700&q=80" }
    ]
  }
];

async function seedUser({ fullName, email, username, phone, role }) {
  return prisma.user.upsert({
    where: { email },
    update: { fullName, username, phone, role, passwordHash: hashPassword(demoPassword) },
    create: { fullName, email, username, phone, role, passwordHash: hashPassword(demoPassword) }
  });
}

async function main() {
  const city = await prisma.city.upsert({
    where: { slug: "ibadan" },
    update: { name: "Ibadan", state: "Oyo", country: "Nigeria", isActive: true },
    create: { name: "Ibadan", state: "Oyo", country: "Nigeria", slug: "ibadan", isActive: true }
  });
  const admin = await seedUser({
    fullName: "Cravely Demo Admin", email: "admin@cravely.local", username: "admin", role: "ADMIN"
  });
  await seedUser({
    fullName: "Cravely Demo Customer", email: "customer@cravely.local", username: "user123",
    phone: "08000000001", role: "CUSTOMER"
  });
  const riderUser = await seedUser({
    fullName: "Cravely Demo Rider", email: "rider@cravely.local", username: "rider",
    phone: "08000000002", role: "RIDER"
  });
  await prisma.rider.upsert({
    where: { userId: riderUser.id },
    update: { isApproved: true, isSuspended: false, vehicleType: "Motorcycle" },
    create: { userId: riderUser.id, isAvailable: true, isApproved: true, vehicleType: "Motorcycle" }
  });

  for (const restaurantData of restaurants) {
    const username = `owner_${restaurantData.slug.replaceAll("-", "_")}`;
    const owner = await seedUser({
      fullName: `${restaurantData.name} Owner`,
      email: `${username}@cravely.local`,
      username,
      role: "RESTAURANT_OWNER"
    });
    const restaurant = await prisma.restaurant.upsert({
      where: { slug: restaurantData.slug },
      update: {
        ownerId: owner.id,
        cityId: city.id,
        name: restaurantData.name,
        description: `${restaurantData.cuisine}. Freshly prepared in Ibadan.`,
        address: restaurantData.address,
        imageUrl: restaurantData.image,
        deliveryFeeKobo: restaurantData.fee * 100,
        status: "ACTIVE",
        isOpen: true
      },
      create: {
        ownerId: owner.id,
        cityId: city.id,
        name: restaurantData.name,
        slug: restaurantData.slug,
        description: `${restaurantData.cuisine}. Freshly prepared in Ibadan.`,
        address: restaurantData.address,
        imageUrl: restaurantData.image,
        deliveryFeeKobo: restaurantData.fee * 100,
        status: "ACTIVE",
        isOpen: true
      }
    });

    for (const meal of restaurantData.meals) {
      const categorySlug = meal.category.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const category = await prisma.foodCategory.upsert({
        where: { slug: categorySlug },
        update: { name: meal.category },
        create: { slug: categorySlug, name: meal.category }
      });
      await prisma.menuItem.upsert({
        where: { id: meal.id },
        update: {
          restaurantId: restaurant.id, categoryId: category.id, name: meal.name,
          description: meal.description, priceKobo: meal.price * 100,
          imageUrl: meal.image, isAvailable: true
        },
        create: {
          id: meal.id, restaurantId: restaurant.id, categoryId: category.id,
          name: meal.name, description: meal.description, priceKobo: meal.price * 100,
          imageUrl: meal.image, isAvailable: true
        }
      });
    }
  }

  console.log("Seeded Ibadan restaurants, menus, customer, admin, restaurant owners, and rider.");
  console.log(`Demo login password: ${demoPassword}`);
  console.log(`Admin account: ${admin.username}`);
}

main()
  .catch(error => {
    console.error("Database seed failed", error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
