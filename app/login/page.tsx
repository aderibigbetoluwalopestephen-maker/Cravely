"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      let response: Response | null = null;
      try {
        const saved = JSON.parse(localStorage.getItem("cravely-demo-account") || "null");
        if (saved && saved.username === username.trim().toLowerCase()) {
          const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(password));
          const hash = Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
          if (hash === saved.passwordHash) {
            response = await fetch("/api/auth/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: saved.username, name: saved.name, email: saved.email, password }) });
          }
        }
      } catch {}
      if (!response) response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Login failed.");
      window.location.href = result.redirectTo;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return <main className="auth-shell">
    <section className="auth-story">
      <Link href="/" className="brand"><span className="brand-mark">c</span>cravely<span style={{color:"var(--orange)"}}>.</span></Link>
      <div className="auth-story-copy">
        <div className="eyebrow">A better way to satisfy a craving</div>
        <h1>Good food.<br/><span>Good mood.</span><br/>On your time.</h1>
        <p>Discover local favourites and get the flavours you love delivered across Ibadan.</p>
      </div>
      <div className="auth-story-foot">Starting in Ibadan, Nigeria · More cities coming soon</div>
    </section>
    <section className="auth-panel">
      <div className="auth-card">
        <div className="section-kicker">Welcome to Cravely</div>
        <h2>Sign in to continue</h2>
        <p className="auth-muted">Enter your account details below.</p>
        <form onSubmit={handleSubmit} className="auth-form">
          <label>Username<input autoComplete="username" value={username} onChange={e=>setUsername(e.target.value)} placeholder="Enter your username" required /></label>
          <label>Password<input autoComplete="current-password" type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your password" required /></label>
          {error && <div className="form-error" role="alert">{error}</div>}
          <button className="btn auth-submit" disabled={loading}>{loading ? "Signing in..." : "Sign in →"}</button>
        </form>
        <div className="demo-note"><strong>Demo access</strong><span>Admin: admin / admin</span><span>Customer: user123 / users</span><span>Restaurant: restaurant1 / restaurant</span></div>
        <p className="account-switch">New to Cravely? <Link href="/register">Create an account</Link></p><Link href="/" className="back-link">← Back to Cravely home</Link>
      </div>
    </section>
  </main>;
}