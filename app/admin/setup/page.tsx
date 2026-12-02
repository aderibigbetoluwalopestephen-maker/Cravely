"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

const ADMIN_EMAIL = "aderibigbetoluwalopestephen@gmail.com";

export default function AdminSetupPage() {
  const [setupSecret, setSetupSecret] = useState("");
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("cravelyadmin");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/admin/bootstrap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ setupSecret, fullName, username, password, email: ADMIN_EMAIL })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Setup failed.");
      setMessage(result.message || "Admin account created.");
      setSetupSecret("");
      setPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return <main className="auth-shell">
    <section className="auth-panel" style={{ width: "100%", minHeight: "100vh" }}>
      <div className="auth-card">
        <div className="section-kicker">Cravely · Secure account setup</div>
        <h2>Create the first Super Admin</h2>
        <p className="auth-muted">This one-time setup is restricted to the designated administrator. Keep your setup key private.</p>
        <form onSubmit={submit} className="auth-form">
          <label>Administrator email<input value={ADMIN_EMAIL} readOnly /></label>
          <label>Full name<input value={fullName} onChange={e => setFullName(e.target.value)} autoComplete="name" required /></label>
          <label>Admin username<input value={username} onChange={e => setUsername(e.target.value)} autoComplete="username" required minLength={3} /></label>
          <label>Setup key<input type="password" value={setupSecret} onChange={e => setSetupSecret(e.target.value)} autoComplete="off" required /></label>
          <label>New admin password<input type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="new-password" minLength={12} required /></label>
          <p className="auth-muted">Use at least 12 characters. The first-admin setup closes automatically after the account is created.</p>
          {error && <div className="form-error" role="alert">{error}</div>}
          {message && <div className="success-note" role="status">{message} <Link href="/login">Go to login</Link></div>}
          <button className="btn auth-submit" disabled={loading}>{loading ? "Creating account..." : "Create Super Admin →"}</button>
        </form>
        <Link href="/login" className="back-link">← Back to login</Link>
      </div>
    </section>
  </main>;
}
