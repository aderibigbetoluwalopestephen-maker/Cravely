export type MenuItem = { id: string; name: string; description: string; price: number; image: string; category: string; popular?: boolean };
export type DemoRestaurant = { slug: string; name: string; cuisine: string; rating: string; time: string; fee: number; image: string; description: string; menu: MenuItem[] };

export const demoRestaurants: DemoRestaurant[] = [
  { slug:"the-native-pot", name:"The Native Pot", cuisine:"Nigerian · Soups · Swallow", rating:"4.8", time:"25–35 min", fee:700, image:"https://images.unsplash.com/photo-1547592180-85f173990554?w=900&q=85", description:"Comforting Nigerian favourites, prepared with rich flavours and generous portions.", menu:[
    {id:"native-jollof",name:"Party Jollof Rice",description:"Smoky jollof rice served with a choice piece of chicken and plantain.",price:4500,image:"https://images.unsplash.com/photo-1512058564366-18510be2db19?w=700&q=80",category:"Rice & mains",popular:true},
    {id:"native-amala",name:"Amala, Ewedu & Gbegiri",description:"Soft amala with traditional ewedu, gbegiri and assorted stew.",price:3800,image:"https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?w=700&q=80",category:"Swallow & soups",popular:true},
    {id:"native-egusi",name:"Pounded Yam & Egusi",description:"Fresh pounded yam with richly seasoned egusi soup.",price:5200,image:"https://images.unsplash.com/photo-1547592180-85f173990554?w=700&q=80",category:"Swallow & soups"},
    {id:"native-ofada",name:"Ofada Rice & Ayamase",description:"Local ofada rice with signature green pepper sauce and egg.",price:4800,image:"https://images.unsplash.com/photo-1512058564366-18510be2db19?w=700&q=80",category:"Rice & mains"}
  ]},
  { slug:"rice-republic",name:"Rice Republic",cuisine:"Jollof · Fried rice · Proteins",rating:"4.7",time:"20–30 min",fee:600,image:"https://images.unsplash.com/photo-1512058564366-18510be2db19?w=900&q=85",description:"Rice bowls and satisfying sides for every kind of craving.",menu:[
    {id:"rice-jollof",name:"Classic Jollof Combo",description:"Party-style jollof, grilled chicken, plantain and slaw.",price:4200,image:"https://images.unsplash.com/photo-1512058564366-18510be2db19?w=700&q=80",category:"Rice bowls",popular:true},
    {id:"rice-fried",name:"Fried Rice Combo",description:"Colourful fried rice with grilled chicken and vegetables.",price:4500,image:"https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=700&q=80",category:"Rice bowls"},
    {id:"rice-coconut",name:"Coconut Rice",description:"Fragrant coconut rice served with spicy grilled turkey.",price:5200,image:"https://images.unsplash.com/photo-1512058564366-18510be2db19?w=700&q=80",category:"Rice bowls"},
    {id:"rice-plantain",name:"Dodo & Pepper Sauce",description:"Golden ripe plantain with house pepper sauce.",price:1800,image:"https://images.unsplash.com/photo-1589927986089-35812388d1f4?w=700&q=80",category:"Sides"}
  ]},
  { slug:"grill-district",name:"Grill District",cuisine:"Grills · Chicken · Barbecue",rating:"4.9",time:"30–40 min",fee:800,image:"https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?w=900&q=85",description:"Fire-kissed grills, bold marinades and sides made for sharing.",menu:[
    {id:"grill-quarter",name:"Quarter Grilled Chicken",description:"Juicy quarter chicken with chips and pepper dip.",price:6500,image:"https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?w=700&q=80",category:"Grills",popular:true},
    {id:"grill-wings",name:"Peppered Chicken Wings",description:"Eight sticky, spicy wings finished on the grill.",price:4800,image:"https://images.unsplash.com/photo-1527477396000-e27163b481c2?w=700&q=80",category:"Grills"},
    {id:"grill-asun",name:"Smoky Asun",description:"Smoky diced goat meat tossed in spicy pepper mix.",price:5500,image:"https://images.unsplash.com/photo-1544025162-d76694265947?w=700&q=80",category:"Grills"},
    {id:"grill-suya",name:"Beef Suya Pack",description:"Northern-style spicy beef suya with onions.",price:3500,image:"https://images.unsplash.com/photo-1544025162-d76694265947?w=700&q=80",category:"Grills"}
  ]},
  { slug:"bun-and-beyond",name:"Bun & Beyond",cuisine:"Burgers · Sandwiches · Fries",rating:"4.6",time:"20–30 min",fee:650,image:"https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=900&q=85",description:"Burgers, sandwiches and crispy sides for a quick, delicious break.",menu:[
    {id:"bun-classic",name:"Classic Beef Burger",description:"Beef patty, lettuce, tomato, cheese and house sauce.",price:4800,image:"https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=700&q=80",category:"Burgers",popular:true},
    {id:"bun-chicken",name:"Crispy Chicken Burger",description:"Crunchy chicken fillet with slaw and creamy sauce.",price:5200,image:"https://images.unsplash.com/photo-1606755962773-d324e0a13086?w=700&q=80",category:"Burgers"},
    {id:"bun-fries",name:"Loaded Cheese Fries",description:"Golden fries topped with cheese sauce and herbs.",price:2800,image:"https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=700&q=80",category:"Sides"},
    {id:"bun-sandwich",name:"Club Sandwich",description:"Triple-layer sandwich with chicken, egg and fresh vegetables.",price:4200,image:"https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=700&q=80",category:"Sandwiches"}
  ]},
  { slug:"mamas-kitchen",name:"Mama's Kitchen",cuisine:"Amala · Ewedu · Gbegiri",rating:"4.9",time:"25–40 min",fee:500,image:"https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=900&q=85",description:"Homestyle Yoruba meals with the warmth and flavour of a proper local kitchen.",menu:[
    {id:"mama-amala",name:"Amala Special",description:"Amala with ewedu, gbegiri and assorted meat.",price:4000,image:"https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?w=700&q=80",category:"Swallow",popular:true},
    {id:"mama-ewedu",name:"Eba & Ewedu",description:"Fresh eba with ewedu soup and stew.",price:3200,image:"https://images.unsplash.com/photo-1547592180-85f173990554?w=700&q=80",category:"Swallow"},
    {id:"mama-rice",name:"Native Rice",description:"Local rice cooked in a rich pepper and palm oil sauce.",price:3500,image:"https://images.unsplash.com/photo-1512058564366-18510be2db19?w=700&q=80",category:"Rice"},
    {id:"mama-beans",name:"Beans & Plantain",description:"Slow-cooked beans served with sweet fried plantain.",price:2800,image:"https://images.unsplash.com/photo-1589927986089-35812388d1f4?w=700&q=80",category:"Rice & sides"}
  ]},
  {slug:"sip-society",name:"Sip Society",cuisine:"Smoothies · Juices · Drinks",rating:"4.5",time:"15–25 min",fee:500,image:"https://images.unsplash.com/photo-1544145945-f90425340c7e?w=900&q=85",description:"Fresh, colourful drinks and cool refreshments for every mood.",menu:[
    {id:"sip-mango",name:"Mango Smoothie",description:"A creamy blend of ripe mango and yoghurt.",price:2500,image:"https://images.unsplash.com/photo-1505252585461-04db1eb84625?w=700&q=80",category:"Smoothies",popular:true},
    {id:"sip-watermelon",name:"Watermelon Cooler",description:"Fresh watermelon juice served chilled.",price:1800,image:"https://images.unsplash.com/photo-1544145945-f90425340c7e?w=700&q=80",category:"Fresh juices"},
    {id:"sip-pineapple",name:"Pineapple Ginger",description:"A bright pineapple juice with a ginger kick.",price:2000,image:"https://images.unsplash.com/photo-1600271886742-f049cd451bba?w=700&q=80",category:"Fresh juices"},
    {id:"sip-tropical",name:"Tropical Mix",description:"A refreshing mix of seasonal tropical fruits.",price:2800,image:"https://images.unsplash.com/photo-1505252585461-04db1eb84625?w=700&q=80",category:"Smoothies"}
  ]}
];

export type CartLine = { itemId:string; restaurantSlug:string; restaurantName:string; name:string; price:number; quantity:number; image:string; deliveryFee?: number };
export const CART_KEY = "cravely-demo-cart";
