"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Login failed.");
      window.location.href = result.redirectTo;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="cravely-auth-page">
      <section className="auth-visual">
        <div className="auth-visual-overlay" />
        <div className="auth-visual-top">
          <Link href="/" className="auth-brand"><span className="auth-brand-mark">c</span>cravely<span>.</span></Link>
          <span className="auth-city"><i /> SERVING IBADAN</span>
        </div>
        <div className="auth-visual-copy">
          <div className="auth-overline"><span>✳</span> YOUR NEXT FAVOURITE MEAL IS A TAP AWAY</div>
          <h1>Big cravings.<br /><em>Zero</em> stress.</h1>
          <p>From local favourites to the meals you can’t stop thinking about. Get the good stuff delivered to your door.</p>
          <div className="auth-feature-pills">
            <span>✦ Local food spots</span><span>⌁ Easy ordering</span><span>↗ Doorstep delivery</span>
          </div>
        </div>
        <div className="auth-visual-bottom">
          <div className="auth-food-note"><span className="auth-food-note-icon">♨</span><div><strong>Something delicious is waiting.</strong><small>Discover the taste of Ibadan.</small></div></div>
          <span className="auth-visual-caption">GOOD FOOD FINDS YOU HERE.</span>
        </div>
      </section>

      <section className="auth-form-side">
        <div className="auth-mobile-brand"><Link href="/" className="auth-brand"><span className="auth-brand-mark">c</span>cravely<span>.</span></Link><span className="auth-city"><i /> IBADAN</span></div>
        <div className="auth-form-wrap">
          <Link href="/" className="auth-back-link">← <span>Back to Cravely</span></Link>
          <div className="auth-welcome-icon">✳</div>
          <div className="auth-form-kicker">WELCOME BACK</div>
          <h2>Good to have<br />you <span>back.</span></h2>
          <p className="auth-form-intro">Sign in and let’s get your cravings sorted.</p>

          <form onSubmit={handleSubmit} className="cravely-login-form">
            <label htmlFor="login-identity">Email or username</label>
            <div className="auth-input-wrap"><span className="auth-input-icon">◎</span><input id="login-identity" autoComplete="username" value={username} onChange={e => setUsername(e.target.value)} placeholder="Enter your email or username" required /></div>
            <div className="auth-password-heading"><label htmlFor="login-password">Password</label></div>
            <div className="auth-input-wrap"><span className="auth-input-icon">⌑</span><input id="login-password" autoComplete="current-password" type={showPassword ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter your password" required /><button type="button" className="auth-show-password" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? "HIDE" : "SHOW"}</button></div>
            {error && <div className="auth-error" role="alert"><span>!</span>{error}</div>}
            <button className="cravely-auth-submit" disabled={loading}>{loading ? <><span className="auth-spinner" /> Signing you in...</> : <>Sign in to Cravely <span>→</span></>}</button>
          </form>

          <div className="auth-divider"><span>NEW AROUND HERE?</span></div>
          <Link href="/register" className="auth-create-account">Create your Cravely account <span>↗</span></Link>
          <p className="auth-partner-link">Restaurant owner? <Link href="/partner/register">Join Cravely as a partner</Link></p>
        </div>
        <div className="auth-legal"><span>© {new Date().getFullYear()} Cravely</span><span>Made for food lovers in Ibadan, Nigeria <b>♥</b></span></div>
      </section>
    </main>
  );
}
