"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const API_BASE_URL = "/api/backend";

interface Profile {
  username: string;
  email: string;
  first_name?: string;
  last_name?: string;
  profile_picture_url?: string;
}

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const access = localStorage.getItem("book_api_access");
    if (!access) {
      router.push("/login");
      return;
    }
    fetchProfile(access);
  }, [router]);

  async function refreshAccessToken(): Promise<string> {
    const refresh = localStorage.getItem("book_api_refresh");
    if (!refresh) { router.push("/login"); return ""; }
    const res = await fetch(`${API_BASE_URL}/token/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh }),
    });
    if (!res.ok) { router.push("/login"); return ""; }
    const data = await res.json();
    localStorage.setItem("book_api_access", data.access);
    return data.access;
  }

  async function fetchProfile(token: string) {
    try {
      let res = await fetch(`${API_BASE_URL}/profile/`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        const newToken = await refreshAccessToken();
        if (!newToken) return;
        res = await fetch(`${API_BASE_URL}/profile/`, {
          headers: { Authorization: `Bearer ${newToken}` },
        });
      }
      if (!res.ok) throw new Error("Failed to load profile");
      const data = await res.json();
      setProfile(data);
    } catch (err: any) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPreview(URL.createObjectURL(file));
  }

  async function handleUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const file = fileInputRef.current?.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setMessage("File too large. Maximum size is 5MB.");
      return;
    }

    let token = localStorage.getItem("book_api_access");
    if (!token) { router.push("/login"); return; }

    setUploading(true);
    setMessage("");
    try {
      const formData = new FormData();
      formData.append("profile_picture", file);

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 30000);

      let res = await fetch(`${API_BASE_URL}/profile/update/`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (res.status === 401) {
        token = await refreshAccessToken();
        if (!token) return;
        res = await fetch(`${API_BASE_URL}/profile/update/`, {
          method: "PATCH",
          headers: { Authorization: `Bearer ${token}` },
          body: formData,
        });
      }

      if (!res.ok) {
        const text = await res.text();
        if (text.includes("<!doctype html>") || text.includes("<html>")) {
          throw new Error("Server error (500) — the backend failed to save the image. Check Django media/storage settings.");
        }
        try {
          const json = JSON.parse(text);
          throw new Error(json.error || json.detail || "Upload failed");
        } catch {
          throw new Error(text || "Upload failed");
        }
      }

      const updated = await res.json();
      setProfile(updated);
      setPreview(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setMessage("Profile picture updated!");
    } catch (err: any) {
      if (err.name === "AbortError") {
        setMessage("Upload timed out. Try a smaller image.");
      } else {
        setMessage(err.message);
      }
    } finally {
      setUploading(false);
    }
  }

  if (loading) {
    return (
      <div className="container" style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "80vh" }}>
        <div className="status-toast">Loading profile...</div>
      </div>
    );
  }

  const avatarSrc = preview || profile?.profile_picture_url || null;

  return (
    <div className="container">
      {uploading && <div className="status-toast">Uploading...</div>}

      <header className="header">
        <h1>My Profile</h1>
        <Link href="/" className="btn-outline" style={{ textDecoration: "none", padding: "8px 16px", borderRadius: "6px", border: "1px solid var(--border)", color: "var(--text)", fontSize: "14px" }}>
          Back to Dashboard
        </Link>
      </header>

      <div style={{ maxWidth: "500px", margin: "0 auto" }}>
        <div className="card" style={{ textAlign: "center" }}>
          <div style={{ marginBottom: "20px" }}>
            {avatarSrc ? (
              <img
                src={`${avatarSrc}`}
                alt="Profile"
                style={{ width: "100px", height: "100px", borderRadius: "50%", objectFit: "cover", border: "2px solid var(--border)" }}
              />
            ) : (
              <div style={{
                width: "100px", height: "100px", borderRadius: "50%",
                background: "var(--primary-light)", border: "2px solid var(--border)",
                display: "flex", alignItems: "center", justifyContent: "center",
                margin: "0 auto", fontSize: "36px", color: "var(--primary)",
              }}>
                {profile?.username?.[0]?.toUpperCase() ?? "?"}
              </div>
            )}
          </div>

          <h2 style={{ marginBottom: "4px" }}>{profile?.username}</h2>
          <p style={{ color: "var(--text-muted)", fontSize: "14px", marginBottom: "4px" }}>{profile?.email}</p>
          {(profile?.first_name || profile?.last_name) && (
            <p style={{ color: "var(--text-muted)", fontSize: "13px" }}>
              {[profile.first_name, profile.last_name].filter(Boolean).join(" ")}
            </p>
          )}
        </div>

        <div className="card">
          <h3 style={{ marginBottom: "16px" }}>Update Profile Picture</h3>
          <form onSubmit={handleUpload}>
            <div className="form-group">
              <label style={{ fontSize: "13px", color: "var(--text-muted)", display: "block", marginBottom: "8px" }}>
                Choose an image file
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                required
                style={{ color: "var(--text)", fontSize: "13px" }}
              />
            </div>

            {preview && (
              <div style={{ marginBottom: "16px" }}>
                <p style={{ fontSize: "12px", color: "var(--text-muted)", marginBottom: "8px" }}>Preview:</p>
                <img
                  src={preview}
                  alt="Preview"
                  style={{ width: "80px", height: "80px", borderRadius: "50%", objectFit: "cover", border: "2px solid var(--primary)" }}
                />
              </div>
            )}

            {message && (
              <p style={{ fontSize: "13px", color: message.includes("updated") ? "var(--primary)" : "#ef4444", marginBottom: "12px" }}>
                {message}
              </p>
            )}

            <button className="btn-primary" type="submit" style={{ width: "100%" }} disabled={uploading}>
              {uploading ? "Uploading..." : "Save Picture"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
