"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const API_BASE_URL = "/api/backend";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("Sign in to access your library");
  const [loading, setLoading] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);

  // If already logged in, go to dashboard
  useEffect(() => {
    const access = localStorage.getItem("book_api_access");
    if (access) {
      router.push("/");
    }
  }, [router]);

  async function login(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setMessage("Verifying credentials...");

    try {
      const response = await fetch(`${API_BASE_URL}/login/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        if (errorText.includes("<!doctype html>") || errorText.includes("<html>")) {
          throw new Error("Backend Server Error (500). Please check your Render logs.");
        }

        try {
          const errorData = JSON.parse(errorText);
          throw new Error(errorData.detail || errorData.message || "Invalid username or password");
        } catch (e: any) {
          if (e.message.includes("Backend Server Error")) throw e;
          throw new Error("Invalid username or password");
        }
      }

      const data = await response.json();
      localStorage.setItem("book_api_access", data.access);
      localStorage.setItem("book_api_refresh", data.refresh);
      
      setMessage("Login successful!");
      router.push("/");
    } catch (error: any) {
      setMessage(error.message);
      setFailedAttempts(prev => prev + 1);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '80vh' }}>
      {loading && <div className="status-toast">Working...</div>}
      
      <div className="card auth-card" style={{ width: '100%', maxWidth: '400px' }}>
        <h2 style={{ marginBottom: '10px' }}>Welcome Back</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '20px', fontSize: '14px' }}>{message}</p>
        
        <form onSubmit={login}>
          <div className="form-group">
            <label>Username</label>
            <input 
              placeholder="Username"
              value={username} 
              onChange={(e) => setUsername(e.target.value)} 
              required 
            />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input 
              type="password" 
              placeholder="Password"
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              required 
            />
          </div>
          <button className="btn-primary" type="submit" style={{ width: '100%' }} disabled={loading}>
            Sign In
          </button>
        </form>

        {failedAttempts >= 1 && (
          <div style={{ marginTop: "15px", textAlign: "center" }}>
            <Link href="/forgot-password" style={{ color: "var(--primary)", fontSize: "13px", textDecoration: "none" }}>
              Forgot Password?
            </Link>
          </div>
        )}
        
        <div style={{ marginTop: "20px", textAlign: "center", fontSize: "14px" }}>
          <span style={{ color: "var(--text-muted)" }}>Don't have an account? </span>
          <Link href="/register" style={{ color: "var(--primary)", fontWeight: "600", textDecoration: "none" }}>
            Register here
          </Link>
        </div>
      </div>
    </div>
  );
}