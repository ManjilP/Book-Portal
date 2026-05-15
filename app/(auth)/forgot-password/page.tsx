"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const API_BASE_URL = "/api/backend";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("Enter your email address to receive a password reset link");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  async function handleReset(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setMessage("Sending reset link...");

    try {
      const response = await fetch(`http://192.168.18.220:8000/api/forgot-password/

`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.log("hello");
        if (errorText.includes("<html>")) {
          throw new Error("Backend Server Error (500). Please check your Render logs.");
        }
        throw new Error(errorText || "Failed to send reset link.");
      }

      setSuccess(true);
      console.log("Hello");
      setMessage("Success! Please check your email inbox for the reset link.");
    } catch (error: any) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '80vh' }}>
      {loading && <div className="status-toast">Working...</div>}

      <div className="card auth-card" style={{ width: '100%', maxWidth: '400px' }}>
        <h2 style={{ marginBottom: '10px' }}>Reset Password</h2>
        <p style={{ color: success ? "var(--primary)" : "var(--text-muted)", marginBottom: '20px', fontSize: '14px' }}>
          {message}
        </p>

        {!success ? (
          <form onSubmit={handleReset}>
            <div className="form-group">
              <label>Email Address</label>
              <input
                type="email"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <button className="btn-primary" type="submit" style={{ width: '100%' }} disabled={loading}>
              Send Reset Link
            </button>
          </form>
        ) : (
          <button className="btn-outline" style={{ width: '100%' }} onClick={() => window.location.href = '/login'}>
            Back to Login
          </button>
        )}

        <div style={{ marginTop: "20px", textAlign: "center", fontSize: "14px" }}>
          <Link href="/login" style={{ color: "var(--text-muted)", textDecoration: "none" }}>
            ← Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
