"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { addCartItem, cartCount, readCart } from "../lib/cart";
import {
  faBowlFood, faUtensils, faBurger, faDrumstickBite, faGlassWater,
  faLocationDot, faChevronDown, faMagnifyingGlass, faStar, faMotorcycle,
  faWandMagicSparkles, faArrowUpRightFromSquare, faClock, faTruckFast,
  faArrowRight, faShieldHeart, faLeaf, faSliders, faCartShopping, faBars, faXmark, faBell
} from "@fortawesome/free-solid-svg-icons";

type FeaturedMeal = { id: string; name: string; price: number; image: string; restaurantSlug: string; restaurantName: string };

const categories = [
  { name: "All", icon: faUtensils, count: "Explore everything" },
  { name: "Local dishes", icon: faBowlFood, count: "Nigerian favourites" },
  { name: "Rice & sides", icon: faBowlFood, count: "Everyday classics" },
  { name: "Fast food", icon: faBurger, count: "Quick bites" },
  { name: "Grills", icon: faDrumstickBite, count: "Smoky goodness" },
  { name: "Drinks", icon: faGlassWater, count: "Cool refreshment" }
];

type LiveRestaurant = { id: string; slug: string; name: string; description: string | null; address: string; image: string | null; menu: { id: string; name: string; category: string; price: number; image: string | null }[] };


export default function Home() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("recommended");
  const [basketCount, setBasketCount] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [restaurants, setRestaurants] = useState<LiveRestaurant[]>([]);
  const [restaurantsLoading, setRestaurantsLoading] = useState(true);
  const [restaurantsError, setRestaurantsError] = useState("");
  const [featuredMeals, setFeaturedMeals] = useState<FeaturedMeal[]>([]);
  const [featuredMealsLoading, setFeaturedMealsLoading] = useState(true);
  useEffect(() => {
    const refresh = () => setBasketCount(cartCount(readCart()));
    refresh();
    window.addEventListener("cravely-cart-updated", refresh);
    return () => window.removeEventListener("cravely-cart-updated", refresh);
  }, []);
  useEffect(() => {
    let active = true;
    fetch("/api/customer/restaurants", { cache: "no-store" })
      .then(async response => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Unable to load restaurants.");
        return result.restaurants as LiveRestaurant[];
      })
      .then(items => { if (active) { setRestaurants(Array.isArray(items) ? items : []); setRestaurantsError(""); } })
      .catch(error => { if (active) setRestaurantsError(error instanceof Error ? error.message : "Unable to load restaurants."); })
      .finally(() => { if (active) setRestaurantsLoading(false); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    let active = true;
    fetch("/api/customer/popular-meals", { cache: "no-store" })
      .then(async response => {
        if (!response.ok) throw new Error("Could not load meals");
        return response.json();
      })
      .then(result => { if (active) setFeaturedMeals(Array.isArray(result.meals) ? result.meals : []); })
      .catch(() => { if (active) setFeaturedMeals([]); })
      .finally(() => { if (active) setFeaturedMealsLoading(false); });
    return () => { active = false; };
  }, []);

  const filteredRestaurants = useMemo(() => {
    const query = search.trim().toLowerCase();
    const matches = restaurants.filter((restaurant) => {
      const matchesCategory = activeCategory === "All" || restaurant.menu.some(item => item.category === activeCategory);
      const matchesSearch = !query || [restaurant.name, restaurant.address, restaurant.description || "", ...restaurant.menu.map(item => item.name)].some((value) => value.toLowerCase().includes(query));
      return matchesCategory && matchesSearch;
    });
    if (sortBy === "name") return [...matches].sort((a, b) => a.name.localeCompare(b.name));
    return matches;
  }, [activeCategory, search, sortBy, restaurants]);

  const scrollToRestaurants = () => document.getElementById("restaurants")?.scrollIntoView({ behavior: "smooth", block: "start" });
  return (
    <>
      <div className="announcement-bar"><span><FontAwesomeIcon icon={faWandMagicSparkles} /> Cravely is getting Ibadan ready for something delicious.</span><a href="#restaurants">Explore the food <FontAwesomeIcon icon={faArrowRight} /></a></div>
      <header className="site-header">
        <div className="container header-inner">
          <Link href="/" className="brand brand-logo-link" aria-label="Cravely home"><span className="brand-wordmark">Cravely</span></Link>
          <nav className="nav-links" aria-label="Main navigation">
            <a href="#restaurants">Discover</a><a href="#how-it-works">How it works</a><a href="#partner">For restaurants</a>
          </nav>
          <div className="header-actions">
            <span className="location-pill"><FontAwesomeIcon icon={faLocationDot} /> <span>Ibadan, Nigeria</span> <FontAwesomeIcon icon={faChevronDown} /></span>
            <a className="header-cart-link" href="/cart"><FontAwesomeIcon icon={faCartShopping} /> Cart <span className="header-cart-count">{basketCount}</span></a>
            <a className="btn header-login" href="/login">Sign in <FontAwesomeIcon icon={faArrowUpRightFromSquare} /></a>
            <a className="mobile-notification-button" href="/notifications" aria-label="Notifications"><FontAwesomeIcon icon={faBell} /></a>
            <button className="mobile-menu-toggle" type="button" aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"} aria-expanded={mobileMenuOpen} aria-controls="mobile-navigation" onClick={() => setMobileMenuOpen((open) => !open)}>
              <FontAwesomeIcon icon={mobileMenuOpen ? faXmark : faBars} />
            </button>
          </div>
        </div>
        <nav id="mobile-navigation" className={`mobile-navigation ${mobileMenuOpen ? "is-open" : ""}`} aria-label="Mobile navigation" aria-hidden={!mobileMenuOpen}>
          <a href="#restaurants" onClick={() => setMobileMenuOpen(false)}>Discover <span>Explore restaurants and meals</span></a>
          <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)}>How it works <span>See how ordering works</span></a>
          <a href="#partner" onClick={() => setMobileMenuOpen(false)}>For restaurants <span>Partner with Cravely</span></a>
          <a href="/cart" onClick={() => setMobileMenuOpen(false)}>Your cart <span>Review your selected meals</span></a>
          <a href="/login" onClick={() => setMobileMenuOpen(false)}>Sign in <span>Access your Cravely account</span></a>
          <div className="mobile-menu-location"><FontAwesomeIcon icon={faLocationDot} /> Delivering in <strong>Ibadan, Nigeria</strong></div>
        </nav>
      </header>

      <main>
        <section className="hero hero-redesign">
          <div className="container hero-grid">
            <div className="hero-content">
              <div className="hero-label"><span className="hero-label-dot" /> GOOD FOOD. GOOD MOOD.</div>
              <h1>Big cravings.<br /><span>Beautifully</span> handled.</h1>
              <p className="hero-copy">Discover crave-worthy meals from kitchens around Ibadan. Find a restaurant, explore its menu and build your order in just a few taps.</p>
              <div className="hero-search-wrap">
                <div className="search-box hero-search">
                  <span className="search-icon"><FontAwesomeIcon icon={faMagnifyingGlass} /></span>
                  <input aria-label="Search restaurants and food" placeholder="Try “jollof rice” or “amala”" value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") scrollToRestaurants(); }} />
                  <button className="btn" onClick={scrollToRestaurants}>Find food <FontAwesomeIcon icon={faArrowRight} /></button>
                </div>
                <div className="popular-searches"><span>Popular:</span><button onClick={() => { setSearch("Jollof"); scrollToRestaurants(); }}>Jollof rice</button><button onClick={() => { setSearch("Amala"); scrollToRestaurants(); }}>Amala</button><button onClick={() => { setSearch("Chicken"); scrollToRestaurants(); }}>Chicken</button></div>
              </div>
              <div className="hero-proof"><span><FontAwesomeIcon icon={faLocationDot} /> Starting in Ibadan</span><i /> <span><FontAwesomeIcon icon={faTruckFast} /> More cities coming soon</span></div>
            </div>
            <div className="hero-art hero-art-new">
              <div className="hero-image-frame"><img className="hero-image" src="https://images.unsplash.com/photo-1547592180-85f173990554?w=1100&q=90" alt="A colourful freshly prepared meal" /></div>
              <div className="hero-floating hero-floating-top"><span className="floating-icon"><FontAwesomeIcon icon={faStar} /></span><div><strong>Made for your cravings</strong><small>Discover something delicious</small></div></div>
              <div className="hero-floating hero-floating-bottom"><span className="floating-icon"><FontAwesomeIcon icon={faMotorcycle} /></span><div><strong>Good food, on its way</strong><small>Delivery in selected areas</small></div></div>
              <div className="hero-orbit" />
            </div>
          </div>
        </section>

        <section className="benefit-strip">
          <div className="container benefit-grid">
            <div><span className="benefit-icon"><FontAwesomeIcon icon={faShieldHeart} /></span><span><strong>Made for your city</strong><small>Local food, local favourites</small></span></div>
            <div><span className="benefit-icon"><FontAwesomeIcon icon={faTruckFast} /></span><span><strong>Easy delivery</strong><small>From kitchen to your door</small></span></div>
            <div><span className="benefit-icon"><FontAwesomeIcon icon={faLeaf} /></span><span><strong>More to discover</strong><small>New tastes around Ibadan</small></span></div>
          </div>
        </section>

        <section className="section discover-section" id="restaurants">
          <div className="container">
            <div className="section-head">
              <div><div className="section-kicker">A LITTLE OF WHAT YOU LOVE</div><h2>What sounds delicious today?</h2><p className="section-sub">Pick a category and find your next favourite.</p></div>
              <a className="text-link" href="#restaurant-list">Explore restaurants <FontAwesomeIcon icon={faArrowUpRightFromSquare} /></a>
            </div>
            <div className="category-grid category-grid-new">
              {categories.map((category) => <button key={category.name} className={`category-card ${activeCategory === category.name ? "active" : ""}`} onClick={() => setActiveCategory(category.name)}>
                <span className="category-emoji"><FontAwesomeIcon icon={category.icon} /></span><strong>{category.name}</strong><small>{category.count}</small>
              </button>)}
            </div>
          </div>
        </section>

        <section className="section popular-meals-section" id="popular-meals">
          <div className="container">
            <div className="section-head">
              <div><div className="section-kicker">CUSTOMER FAVOURITES</div><h2>Popular meals right now.</h2><p className="section-sub">A few delicious picks to get your order started.</p></div>
              <a className="text-link" href="#restaurant-list">See all restaurants <FontAwesomeIcon icon={faArrowUpRightFromSquare} /></a>
            </div>
            <div className="popular-meals-grid">
              {featuredMeals.map((item) => <article className="popular-meal-card" key={item.id}>
                <a className="popular-meal-image" href={"/restaurant/" + item.restaurantSlug}><img src={item.image} alt={item.name} loading="lazy"/><span>Fresh from the kitchen</span></a>
                <div className="popular-meal-info"><small>{item.restaurantName}</small><a href={"/restaurant/" + item.restaurantSlug}><h3>{item.name}</h3></a><div className="popular-meal-bottom"><strong>₦{item.price.toLocaleString("en-NG")}</strong><button onClick={() => addCartItem({itemId:item.id,restaurantSlug:item.restaurantSlug,restaurantName:item.restaurantName,name:item.name,price:item.price,image:item.image})}>+ Add</button></div></div>
              </article>)}
              {!featuredMealsLoading && featuredMeals.length === 0 && <div className="empty-state">No meals have been posted by restaurants yet. Check back when our restaurant partners publish their menus.</div>}
              {featuredMealsLoading && <div className="empty-state">Loading meals from Cravely restaurants…</div>}
            </div>
          </div>
        </section>

        <section className="section restaurant-section" id="restaurant-list">
          <div className="container">
            <div className="section-head restaurant-section-head">
              <div><div className="section-kicker">GOOD FOOD IS NEVER FAR</div><h2>Find your next favourite.</h2><p className="section-sub">Browse restaurants currently accepting orders in Ibadan.</p></div>
              <label className="sort-control"><FontAwesomeIcon icon={faSliders} /><select aria-label="Sort restaurants" value={sortBy} onChange={(event) => setSortBy(event.target.value)}><option value="recommended">Recently added</option><option value="name">Name A–Z</option></select></label>
            </div>
            <div className="restaurant-grid restaurant-grid-new">
              {restaurantsLoading ? <div className="empty-state">Loading restaurants…</div> : restaurantsError ? <div className="empty-state">{restaurantsError}</div> : filteredRestaurants.length ? filteredRestaurants.map((restaurant) => <a href={"/restaurant/" + restaurant.slug} className="restaurant-card restaurant-card-new" key={restaurant.id} aria-label={"View " + restaurant.name + " menu"}>
                <div className="restaurant-image-wrap">{restaurant.image ? <img className="restaurant-photo" src={restaurant.image} alt={restaurant.name} loading="lazy" /> : <div className="restaurant-photo restaurant-photo-placeholder" />}<span className="restaurant-open-label">Accepting orders</span></div>
                <div className="restaurant-info">
                  <div className="restaurant-title-row"><h3>{restaurant.name}</h3></div>
                  <div className="restaurant-cuisine">{Array.from(new Set(restaurant.menu.map(item => item.category))).join(" · ") || "Restaurant"}</div>
                  <div className="restaurant-meta restaurant-meta-new"><span>{restaurant.menu.length} available menu items</span></div>
                  <div className="tag-row"><span className="tag">{restaurant.address}</span></div>
                </div>
              </a>) : <div className="empty-state">No restaurants are accepting orders in Ibadan right now. Please check back soon.</div>}
            </div>
          </div>
        </section>

        <section className="container" id="how-it-works">
          <div className="how-panel">
            <div className="how-intro"><div className="section-kicker">THREE SIMPLE STEPS</div><h2>Good food is<br />just around the corner.</h2><p>Cravings should be simple. We’re building a smoother way to enjoy the food your city does best.</p></div>
            <div className="how-steps"><div><span>01</span><strong>Find your food</strong><p>Explore meals and restaurants you’ll love.</p></div><div><span>02</span><strong>Place your order</strong><p>Choose your favourites and confirm your details.</p></div><div><span>03</span><strong>Enjoy every bite</strong><p>Get your meal delivered to your doorstep.</p></div></div>
          </div>
        </section>

        <section className="container" id="partner">
          <div className="promo promo-new">
            <div><div className="section-kicker" style={{ color: "#d5c8ff" }}>GROW WITH CRAVELY</div><h2>Your kitchen deserves<br />to be discovered.</h2><p>Are you a restaurant or food business in Ibadan? Let’s bring your menu closer to more hungry customers.</p></div>
            <a className="btn" href="mailto:partners@cravely.ng?subject=Restaurant%20partnership">Become a partner <FontAwesomeIcon icon={faArrowUpRightFromSquare} /></a>
          </div>
        </section>
      </main>

      <footer className="site-footer site-footer-new">
        <div className="container">
          <div className="footer-grid">
            <div><Link href="/" className="brand brand-logo-link" aria-label="Cravely home"><span className="brand-wordmark footer-wordmark">Cravely</span></Link><p className="footer-copy">Good food, closer to you. Discover the best of your city, one delicious delivery at a time.</p></div>
            <div><div className="footer-heading">Discover</div><div className="footer-links"><a href="#restaurants">Restaurants</a><a href="#restaurants">Food categories</a><a href="#how-it-works">How it works</a></div></div>
            <div><div className="footer-heading">Work with us</div><div className="footer-links"><a href="#partner">Restaurant partners</a><a href="mailto:riders@cravely.ng">Become a rider</a><a href="mailto:hello@cravely.ng">Contact us</a></div></div>
            <div><div className="footer-heading">Our home</div><div className="footer-links"><span>Ibadan, Oyo State</span><span>Nigeria</span><span>More cities coming soon</span></div></div>
          </div>
          <div className="footer-bottom"><span>© {new Date().getFullYear()} Cravely. All rights reserved.</span><span>Made for the love of good food.</span></div>
        </div>
      </footer>
    </>
  );
}