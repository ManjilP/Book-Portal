"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

const API_BASE_URL = "/api/backend";

export default function VerifyEmailPage() {
  const params = useParams();
  const router = useRouter();
  const uidb64 = params.uidb64 as string;
  const token = params.token as string;

  const [message, setMessage] = useState("Verifying your email...");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function verify() {
      try {
        const response = await fetch(`${API_BASE_URL}/verify-email/${uidb64}/${token}/`);
        if (!response.ok) {
          throw new Error("This verification link is invalid or has already been used.");
        }
        setSuccess(true);
        setMessage("Email verified! You can now log in.");
      } catch (error: any) {
        setMessage(error.message);
      } finally {
        setLoading(false);
      }
    }
    verify();
  }, [uidb64, token]);

  return (
    <div className="container" style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "80vh" }}>
      <div className="card auth-card" style={{ width: "100%", maxWidth: "400px", textAlign: "center" }}>
        <h2 style={{ marginBottom: "10px" }}>Email Verification</h2>
        <p style={{ color: success ? "var(--primary)" : loading ? "var(--text-muted)" : "red", marginBottom: "20px", fontSize: "14px" }}>
          {message}
        </p>
        {!loading && (
          <button className="btn-primary" style={{ width: "100%" }} onClick={() => router.push("/login")}>
            {success ? "Go to Login" : "Back to Login"}
          </button>
        )}
      </div>
    </div>
  );
}
