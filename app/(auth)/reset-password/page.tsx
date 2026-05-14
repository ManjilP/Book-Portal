"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

const API_BASE_URL = "/api/backend";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("Enter your new password below");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (token) {
      validateToken(token);
    } else {
      setMessage("Error: Invalid or missing reset token.");
    }
  }, [token]);

  async function validateToken(t: string) {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/password_reset/validate_token/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: t }),
      });
      if (!response.ok) {
        throw new Error("This reset link has expired or is invalid.");
      }
      setMessage("Token verified. Please enter your new password.");
    } catch (error: any) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleResetConfirm(event: React.FormEvent) {
    event.preventDefault();
    
    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    if (!token) {
      setMessage("Error: Missing token.");
      return;
    }

    setLoading(true);
    setMessage("Updating password...");

    try {
      const response = await fetch(`${API_BASE_URL}/password_reset/confirm/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          password: password,
          token: token 
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        if (errorText.includes("<html>")) {
          throw new Error("Backend Server Error (500). Please check your Render logs.");
        }
        throw new Error(errorText || "Failed to reset password. The link may have expired.");
      }

      setSuccess(true);
      setMessage("Success! Your password has been updated.");
      setTimeout(() => router.push("/login"), 2000);
    } catch (error: any) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card auth-card" style={{ width: '100%', maxWidth: '400px' }}>
      <h2 style={{ marginBottom: '10px' }}>Set New Password</h2>
      <p style={{ color: success ? "var(--primary)" : (token ? "var(--text-muted)" : "red"), marginBottom: '20px', fontSize: '14px' }}>
        {message}
      </p>
      
      {!success && token && (
        <form onSubmit={handleResetConfirm}>
          <div className="form-group">
            <label>New Password</label>
            <input 
              type="password"
              placeholder="Min 8 characters"
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              required 
            />
          </div>
          <div className="form-group">
            <label>Confirm Password</label>
            <input 
              type="password"
              placeholder="Repeat your password"
              value={confirmPassword} 
              onChange={(e) => setConfirmPassword(e.target.value)} 
              required 
            />
          </div>
          <button className="btn-primary" type="submit" style={{ width: '100%' }} disabled={loading}>
            Update Password
          </button>
        </form>
      )}

      {(!token || success) && (
        <button className="btn-outline" style={{ width: '100%', marginTop: "10px" }} onClick={() => router.push('/login')}>
          Back to Login
        </button>
      )}
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '80vh' }}>
      <Suspense fallback={<div>Loading...</div>}>
        <ResetPasswordForm />
      </Suspense>
    </div>
  );
}
