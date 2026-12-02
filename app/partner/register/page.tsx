"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

export default function PartnerRegisterPage() {
  const [form, setForm] = useState({ ownerName: "", email: "", username: "", phone: "", password: "", restaurantName: "", address: "", description: "", imageUrl: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  function update(field: keyof typeof form, value: string) { setForm(current => ({ ...current, [field]: value })); }

  async function uploadRestaurantImage(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) { setError("Choose an image file."); return; }
    if (file.size > 8 * 1024 * 1024) { setError("Choose an image smaller than 8MB."); return; }
    setError("");
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Your browser could not process this image.");
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      let quality = 0.78;
      let dataUrl = canvas.toDataURL("image/jpeg", quality);
      while (dataUrl.length > 1_300_000 && quality > 0.4) {
        quality -= 0.08;
        dataUrl = canvas.toDataURL("image/jpeg", quality);
      }
      if (dataUrl.length > 1_300_000) throw new Error("This photo is too large after compression. Choose another image.");
      update("imageUrl", dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to process this photo.");
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setLoading(true);
    try {
      const response = await fetch("/api/partner/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to submit your application.");
      window.location.href = data.redirectTo;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally { setLoading(false); }
  }

  return <main className="auth-shell">
    <section className="auth-story">
      <Link href="/" className="brand"><span className="brand-mark">c</span>cravely<span style={{color:"var(--orange)"}}>.</span></Link>
      <div className="auth-story-copy"><div className="eyebrow">Become a Cravely partner</div><h1>More orders.<br/><span>More growth.</span><br/>Your kitchen.</h1><p>Bring your restaurant online and reach hungry customers across Ibadan.</p></div>
      <div className="auth-story-foot">Restaurant partnerships · Ibadan, Oyo State</div>
    </section>
    <section className="auth-panel">
      <div className="auth-card" style={{maxWidth:560}}>
        <div className="section-kicker">Restaurant onboarding</div><h2>List your restaurant</h2><p className="auth-muted">Create your partner account. Your restaurant will be reviewed before it goes live.</p>
        <form className="auth-form" onSubmit={submit}>
          <label>Restaurant name<input value={form.restaurantName} onChange={e=>update("restaurantName",e.target.value)} placeholder="e.g. The Native Pot" required minLength={2}/></label>
          <label>Restaurant address in Ibadan<input value={form.address} onChange={e=>update("address",e.target.value)} placeholder="Street, area, Ibadan" required minLength={8}/></label>
          <label>Upload restaurant photo <span className="auth-muted">(optional · JPG, PNG or WEBP, max 8MB; stored in Cravely)</span><input type="file" accept="image/*" onChange={e=>void uploadRestaurantImage(e.target.files?.[0])}/></label>
          <p className="auth-muted">Your photo is compressed and stored directly in Cravely. No external image account is needed.</p>
          {form.imageUrl && <img src={form.imageUrl} alt="Restaurant preview" style={{width:"100%",maxHeight:180,objectFit:"cover",borderRadius:14}} onError={e=>{e.currentTarget.style.display="none";}}/>}
          <label>Short description <span className="auth-muted">(optional)</span><input value={form.description} onChange={e=>update("description",e.target.value)} placeholder="What makes your food special?"/></label>
          <div className="section-kicker" style={{marginTop:10}}>Owner account</div>
          <label>Owner&apos;s full name<input autoComplete="name" value={form.ownerName} onChange={e=>update("ownerName",e.target.value)} placeholder="Your full name" required minLength={2}/></label>
          <label>Email address<input type="email" autoComplete="email" value={form.email} onChange={e=>update("email",e.target.value)} placeholder="you@example.com" required/></label>
          <label>Username<input autoComplete="username" value={form.username} onChange={e=>update("username",e.target.value.toLowerCase())} placeholder="Choose a username" required minLength={3} maxLength={20} pattern="[a-z0-9_]+"/></label>
          <label>Phone number <span className="auth-muted">(optional)</span><input type="tel" autoComplete="tel" value={form.phone} onChange={e=>update("phone",e.target.value)} placeholder="080..."/></label>
          <label>Password<input type="password" autoComplete="new-password" value={form.password} onChange={e=>update("password",e.target.value)} placeholder="At least 8 characters" required minLength={8}/></label>
          {error && <div className="form-error" role="alert">{error}</div>}
          <button className="btn auth-submit" disabled={loading}>{loading ? "Submitting application..." : "Submit restaurant application →"}</button>
        </form>
        <p className="account-switch">Already have an account? <Link href="/login">Sign in</Link></p><Link href="/" className="back-link">← Back to Cravely home</Link>
      </div>
    </section>
  </main>;
}
