"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const API_BASE_URL = "/api/backend";

export default function RegisterPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("Create your account to start managing books");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  // If already logged in, go to dashboard
  useEffect(() => {
    const access = localStorage.getItem("book_api_access");
    if (access) {
      router.push("/");
    }
  }, [router]);

  async function register(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setMessage("Creating account...");

    try {
      const response = await fetch(`${API_BASE_URL}/register/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password, email }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        if (errorText.includes("<!doctype html>") || errorText.includes("<html>")) {
          throw new Error("Backend Server Error (500). Please check your Render logs.");
        }
        
        try {
          const errorData = JSON.parse(errorText);
          const messages = Object.values(errorData).flat();
          throw new Error(messages[0] as string || "Registration failed.");
        } catch (e: any) {
          if (e.message.includes("Backend Server Error")) throw e;
          throw new Error(errorText || "Registration failed. User may already exist.");
        }
      }

      setSuccess(true);
      setMessage("Account created! Please check your email to verify your account before logging in.");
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
        <h2 style={{ marginBottom: '10px' }}>Create Account</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '20px', fontSize: '14px' }}>{message}</p>
        
        {success ? (
          <button className="btn-primary" style={{ width: "100%" }} onClick={() => router.push("/login")}>
            Go to Login
          </button>
        ) : (
          <form onSubmit={register}>
            <div className="form-group">
              <label>Username</label>
              <input
                placeholder="Pick a username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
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
            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                placeholder="Create a strong password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <button className="btn-primary" type="submit" style={{ width: "100%" }} disabled={loading}>
              Register
            </button>
          </form>
        )}

        <div style={{ marginTop: "20px", textAlign: "center", fontSize: "14px" }}>
          <span style={{ color: "var(--text-muted)" }}>Already have an account? </span>
          <Link href="/login" style={{ color: "var(--primary)", fontWeight: "600", textDecoration: "none" }}>
            Login here
          </Link>
        </div>
      </div>
    </div>
  );
}
