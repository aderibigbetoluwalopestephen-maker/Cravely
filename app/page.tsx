"use client";

import { useMemo, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBowlFood, faUtensils, faBurger, faDrumstickBite, faGlassWater,
  faLocationDot, faChevronDown, faMagnifyingGlass, faStar, faMotorcycle,
  faWandMagicSparkles, faArrowUpRightFromSquare, faClock, faTruckFast
} from "@fortawesome/free-solid-svg-icons";

const categories = [
  { name: "All", emoji: "✦", count: "Explore all" },
  { name: "Local dishes", emoji: "🍲", count: "Nigerian favourites" },
  { name: "Rice & sides", emoji: "🍚", count: "Everyday classics" },
  { name: "Fast food", emoji: "🍔", count: "Quick bites" },
  { name: "Grills", emoji: "🍗", count: "Smoky goodness" },
  { name: "Drinks", emoji: "🥤", count: "Cool refreshment" }
];

const restaurants = [
  { id: 1, name: "The Native Pot", type: "Local dishes", cuisine: "Nigerian • Soups • Swallow", rating: "4.8", time: "25–35 min", fee: "₦700 delivery", image: "https://images.unsplash.com/photo-1547592180-85f173990554?w=900&q=85", tags: ["Popular", "Local favourite"] },
  { id: 2, name: "Rice Republic", type: "Rice & sides", cuisine: "Jollof • Fried rice • Proteins", rating: "4.7", time: "20–30 min", fee: "₦600 delivery", image: "https://images.unsplash.com/photo-1512058564366-18510be2db19?w=900&q=85", tags: ["Bestseller"] },
  { id: 3, name: "Grill District", type: "Grills", cuisine: "Grills • Chicken • Barbecue", rating: "4.9", time: "30–40 min", fee: "₦800 delivery", image: "https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?w=900&q=85", tags: ["Top rated"] },
  { id: 4, name: "Bun & Beyond", type: "Fast food", cuisine: "Burgers • Sandwiches • Fries", rating: "4.6", time: "20–30 min", fee: "₦650 delivery", image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=900&q=85", tags: ["Quick bites"] },
  { id: 5, name: "Mama's Kitchen", type: "Local dishes", cuisine: "Amala • Ewedu • Gbegiri", rating: "4.9", time: "25–40 min", fee: "₦500 delivery", image: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=900&q=85", tags: ["Ibadan pick"] },
  { id: 6, name: "Sip Society", type: "Drinks", cuisine: "Smoothies • Juices • Drinks", rating: "4.5", time: "15–25 min", fee: "₦500 delivery", image: "https://images.unsplash.com/photo-1544145945-f90425340c7e?w=900&q=85", tags: ["Fresh daily"] }
];

export default function Home() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");

  const filteredRestaurants = useMemo(() => restaurants.filter((restaurant) => {
    const matchesCategory = activeCategory === "All" || restaurant.type === activeCategory;
    const query = search.trim().toLowerCase();
    const matchesSearch = !query || [restaurant.name, restaurant.type, restaurant.cuisine].some((value) => value.toLowerCase().includes(query));
    return matchesCategory && matchesSearch;
  }), [activeCategory, search]);

  return (
    <>
      <header className="site-header">
        <div className="container" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 20 }}>
          <a href="#" className="brand" aria-label="Cravely home"><span className="brand-mark">c</span>cravely<span style={{ color: "var(--orange)" }}>.</span></a>
          <nav className="nav-links" aria-label="Main navigation">
            <a href="#restaurants">Explore food</a><a href="#how-it-works">How it works</a><a href="#partner">Become a partner</a>
          </nav>
          <div className="header-actions">
            <span className="location-pill"><FontAwesomeIcon icon={faLocationDot} /> &nbsp;Ibadan, Nigeria <FontAwesomeIcon icon={faChevronDown} /></span>
            <a className="btn" href="/login">Sign in / Get started</a>
          </div>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="container hero-grid">
            <div>
              <div className="eyebrow">Good food, closer to you</div>
              <h1>Your next great meal is <span>closer.</span></h1>
              <p className="hero-copy">The meals you love, from the places you trust. Discover great food around Ibadan and get it brought right to your door.</p>
              <div className="search-box">
                <span className="search-icon"><FontAwesomeIcon icon={faMagnifyingGlass} /></span>
                <input aria-label="Search restaurants and food" placeholder="Search restaurants, dishes or cravings..." value={search} onChange={(event) => { setSearch(event.target.value); document.getElementById("restaurants")?.scrollIntoView({ behavior: "smooth", block: "start" }); }} />
                <button className="btn" onClick={() => document.getElementById("restaurants")?.scrollIntoView({ behavior: "smooth" })}>Search</button>
              </div>
              <div className="hero-note"><FontAwesomeIcon icon={faWandMagicSparkles} style={{ color: "var(--orange)" }} /> Proudly starting in Ibadan. More cities coming soon.</div>
            </div>
            <div className="hero-art">
              <img className="hero-image" src="https://images.unsplash.com/photo-1547592180-85f173990554?w=1100&q=90" alt="A delicious freshly prepared meal" />
              <div className="floating-card float-top"><FontAwesomeIcon icon={faWandMagicSparkles} style={{ color: "var(--orange)" }} /> &nbsp;Made for your cravings<small>Good food from great local spots</small></div>
              <div className="floating-card float-bottom"><FontAwesomeIcon icon={faMotorcycle} style={{ color: "var(--orange)" }} /> &nbsp;At your doorstep<small>Delivery across selected Ibadan areas</small></div>
            </div>
          </div>
        </section>

        <section className="section" id="restaurants">
          <div className="container">
            <div className="section-head">
              <div><div className="section-kicker">Find your kind of food</div><h2>What are you craving?</h2><p className="section-sub">A little something for every appetite.</p></div>
              <a className="text-link" href="#restaurants">Browse all restaurants <FontAwesomeIcon icon={faArrowUpRightFromSquare} /></a>
            </div>
            <div className="category-grid">
              {categories.map((category) => <button key={category.name} className={`category-card ${activeCategory === category.name ? "active" : ""}`} onClick={() => setActiveCategory(category.name)}>
                <span className="category-emoji"><FontAwesomeIcon icon={category.icon} /></span><strong>{category.name}</strong><small>{category.count}</small>
              </button>)}
            </div>
          </div>
        </section>

        <section className="section" style={{ paddingTop: 15 }}>
          <div className="container">
            <div className="section-head">
              <div><div className="section-kicker">Curated around Ibadan</div><h2>Places worth a bite.</h2><p className="section-sub">Discover restaurants and kitchens to make your day better.</p></div>
              <span className="text-link">Ibadan picks · 6 places</span>
            </div>
            <div className="restaurant-grid">
              {filteredRestaurants.length ? filteredRestaurants.map((restaurant) => <article className="restaurant-card" key={restaurant.id}>
                <img className="restaurant-photo" src={restaurant.image} alt={restaurant.name} loading="lazy" />
                <div className="restaurant-info">
                  <div className="restaurant-title-row"><h3>{restaurant.name}</h3><span className="rating"><FontAwesomeIcon icon={faStar} /> {restaurant.rating}</span></div>
                  <div className="restaurant-meta"><span>{restaurant.cuisine}</span><span className="meta-dot">•</span><span><FontAwesomeIcon icon={faClock} /> {restaurant.time}</span></div>
                  <div className="restaurant-meta"><span><FontAwesomeIcon icon={faTruckFast} /> {restaurant.fee}</span><span className="meta-dot">•</span><span>Ibadan</span></div>
                  <div className="tag-row">{restaurant.tags.map((tag) => <span className="tag" key={tag}>{tag}</span>)}</div>
                </div>
              </article>) : <div className="empty-state">No matches yet. Try another search or category.</div>}
            </div>
          </div>
        </section>

        <section className="container" id="how-it-works">
          <div className="promo" id="partner">
            <div><div className="section-kicker" style={{ color: "#f3a183" }}>Good things are better together</div><h2>Run a restaurant in Ibadan?</h2><p>Put your menu in front of more hungry customers. Join Cravely as a restaurant partner and grow with a delivery platform built around your city.</p></div>
            <a className="btn" href="mailto:partners@cravely.ng?subject=Restaurant%20partnership">Become a partner <FontAwesomeIcon icon={faArrowUpRightFromSquare} /></a>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container">
          <div className="footer-grid">
            <div><a href="#" className="brand"><span className="brand-mark">c</span>cravely<span style={{ color: "var(--orange)" }}>.</span></a><p className="footer-copy">Good food, closer to you. Discover the best of your city, one delicious delivery at a time.</p></div>
            <div><div className="footer-heading">Explore</div><div className="footer-links"><a href="#restaurants">Restaurants</a><a href="#restaurants">Popular meals</a><a href="#how-it-works">How it works</a></div></div>
            <div><div className="footer-heading">Partner with us</div><div className="footer-links"><a href="#partner">For restaurants</a><a href="mailto:riders@cravely.ng">For riders</a><a href="mailto:hello@cravely.ng">Contact us</a></div></div>
            <div><div className="footer-heading">Our city</div><div className="footer-links"><span>Ibadan, Oyo State</span><span>Nigeria</span><span>More cities coming soon</span></div></div>
          </div>
          <div className="footer-bottom"><span>© {new Date().getFullYear()} Cravely. All rights reserved.</span><span>Made for the love of good food.</span></div>
        </div>
      </footer>
    </>
  );
}