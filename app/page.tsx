"use client";

import { useMemo, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const API_BASE_URL = "/api/backend";

interface Category {
  id: number;
  name: string;
}

interface Book {
  id?: number;
  title: string;
  author: string;
  published_date: string;
  isbn: string;
  category: string | number;
  category_name?: string;
}

const emptyBook: Book = {
  title: "",
  author: "",
  published_date: "",
  isbn: "",
  category: "",
};

export default function Home() {
  const router = useRouter();
  const [accessToken, setAccessToken] = useState("");
  const [refreshToken, setRefreshToken] = useState("");
  const [hasMounted, setHasMounted] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [categoryName, setCategoryName] = useState("");
  const [bookForm, setBookForm] = useState<Book>(emptyBook);
  const [message, setMessage] = useState("Manage your library");
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalBooks, setTotalBooks] = useState(0);
  const [hasNextPage, setHasNextPage] = useState(false);

  useEffect(() => {
    const access = localStorage.getItem("book_api_access") || "";
    const refresh = localStorage.getItem("book_api_refresh") || "";
    
    if (!access) {
      router.push("/login");
      return;
    }

    setAccessToken(access);
    setRefreshToken(refresh);
    setHasMounted(true);
    loadData(access);
  }, [router]);

  async function request(path: string, options: RequestInit = {}, retry = true): Promise<any> {
    const tokenToUse = (options.headers as any)?.Authorization?.replace("Bearer ", "") || accessToken;
    
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(tokenToUse ? { Authorization: `Bearer ${tokenToUse}` } : {}),
        ...(options.headers || {}),
      },
    });

    if (response.status === 401 && retry && refreshToken) {
      const nextAccess = await refreshAccessToken();
      if (nextAccess) return requestWithToken(path, options, nextAccess);
      return null; // refresh failed, user is being redirected to login
    }

    if (response.status === 401 && !refreshToken) {
      logout();
      return null;
    }

    if (!response.ok) {
      const errorText = await response.text();
      console.error("API Request Failed:", { path, status: response.status, body: errorText });
      throw new Error(errorText || `Request failed: ${response.status}`);
    }

    return response.status === 204 ? null : response.json();
  }

  async function requestWithToken(path: string, options: RequestInit, token: string) {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...(options.headers || {}),
      },
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || "Request failed");
    }
    return response.status === 204 ? null : response.json();
  }

  async function refreshAccessToken(): Promise<string> {
    const response = await fetch(`${API_BASE_URL}/token/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh: refreshToken }),
    });
    if (!response.ok) {
      logout();
      return "";
    }
    const data = await response.json();
    setAccessToken(data.access);
    localStorage.setItem("book_api_access", data.access);
    return data.access;
  }

  function logout() {
    localStorage.removeItem("book_api_access");
    localStorage.removeItem("book_api_refresh");
    router.push("/login");
  }

  async function loadData(initialToken?: string, page = 1) {
    setLoading(true);
    try {
      // On first load, we pass the token explicitly since state might not be set yet
      const headers: Record<string, string> = {};
      if (initialToken) {
        headers.Authorization = `Bearer ${initialToken}`;
      }

      const [cats, bks] = await Promise.all([
        request("/categories/", { headers }),
        request(`/books/?page=${page}`, { headers }),
      ]);
      
      // If either returned null (e.g. token expired, user redirected to login), stop here
      if (!cats || !bks) return;

      // Handle both paginated and non-paginated responses
      setCategories(Array.isArray(cats) ? cats : (cats?.results || []));
      
      const bookData = Array.isArray(bks) ? bks : (bks?.results || []);
      setBooks(bookData);
      setTotalBooks(bks?.count || bookData.length);
      setHasNextPage(!!bks?.next);
      setCurrentPage(page);
    } catch (error: any) {
      if (!error.message.includes("401")) {
        console.error("Dashboard load failed:", error);
        setMessage(error.message);
      }
    } finally {
      setLoading(false);
    }
  }

  async function addCategory(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await request("/categories/", {
        method: "POST",
        body: JSON.stringify({ name: categoryName }),
      });
      setCategoryName("");
      await loadData();
    } finally {
      setLoading(false);
    }
  }

  async function addBook(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await request("/books/", {
        method: "POST",
        body: JSON.stringify({ 
          ...bookForm, 
          category: Number(bookForm.category),
          isbn: bookForm.isbn || null
        }),
      });
      setBookForm(emptyBook);
      await loadData();
    } finally {
      setLoading(false);
    }
  }

  if (!hasMounted) return null;

  return (
    <div className="container">
      {loading && <div className="status-toast">Working...</div>}
      
      <header className="header">
        <h1>Library Dashboard</h1>
        <div style={{ display: "flex", gap: "10px" }}>
          <Link href="/profile" style={{ textDecoration: "none", padding: "8px 16px", borderRadius: "6px", border: "1px solid var(--border)", color: "var(--text)", fontSize: "14px" }}>
            Profile
          </Link>
          <button className="btn-outline" onClick={logout}>Logout</button>
        </div>
      </header>

      <div className="grid">
        <aside>
          <div className="card">
            <h3>Categories</h3>
            <form onSubmit={addCategory} style={{ marginTop: "15px" }}>
              <input placeholder="New Category" value={categoryName} onChange={(e) => setCategoryName(e.target.value)} required />
              <button className="btn-primary" style={{ marginTop: "10px", width: "100%" }}>Add</button>
            </form>
            <div style={{ marginTop: "20px" }}>
              {categories.map(c => (
                <div key={c.id} className="list-item">
                  <span>{c.name}</span>
                </div>
              ))}
            </div>
          </div>
        </aside>

        <main>
          <div className="card">
            <h3>Add Book</h3>
            <form onSubmit={addBook} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "15px", marginTop: "15px" }}>
              <div className="form-group" style={{ gridColumn: "span 2" }}>
                <label>Book Title</label>
                <input placeholder="Enter title" value={bookForm.title} onChange={e => setBookForm({...bookForm, title: e.target.value})} required />
              </div>
              <div className="form-group">
                <label>Author</label>
                <input placeholder="Author name" value={bookForm.author} onChange={e => setBookForm({...bookForm, author: e.target.value})} required />
              </div>
              <div className="form-group">
                <label>Category</label>
                <select value={bookForm.category} onChange={e => setBookForm({...bookForm, category: e.target.value})} required>
                  <option value="">Select Category</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Published Date</label>
                <input type="date" value={bookForm.published_date} onChange={e => setBookForm({...bookForm, published_date: e.target.value})} required />
              </div>
              <div className="form-group">
                <label>ISBN (Optional)</label>
                <input placeholder="13-digit ISBN" value={bookForm.isbn} onChange={e => setBookForm({...bookForm, isbn: e.target.value})} maxLength={13} />
              </div>
              <button className="btn-primary" style={{ gridColumn: "span 2", marginTop: "10px" }}>Save Book to Library</button>
            </form>
          </div>

          <div className="card">
            <h3>Books</h3>
            <div style={{ marginTop: "15px" }}>
              {books.map(b => (
                <div key={b.id} className="book-item" style={{ padding: "15px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <strong style={{ fontSize: "16px", color: "var(--text)" }}>{b.title}</strong>
                    <div style={{ fontSize: "13px", color: "var(--text-muted)", marginTop: "4px" }}>
                      by <span style={{ color: "var(--text)" }}>{b.author}</span> • {b.category_name}
                    </div>
                    <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "4px" }}>
                      Published: {b.published_date} {b.isbn && `• ISBN: ${b.isbn}`}
                    </div>
                  </div>
                  <div className="badge" style={{ background: "var(--primary-light)", color: "var(--primary)", padding: "4px 8px", borderRadius: "4px", fontSize: "11px", fontWeight: "600" }}>
                    {b.category_name}
                  </div>
                </div>
              ))}
              {books.length === 0 && !loading && (
                <div style={{ textAlign: "center", padding: "40px", color: "var(--text-muted)" }}>
                  No books found in your library.
                </div>
              )}
            </div>
            
            {totalBooks > 5 && (
              <div style={{ padding: "20px", borderTop: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "13px", color: "var(--text-muted)" }}>
                  Page {currentPage} — Showing {books.length} of {totalBooks} books
                </span>
                <div style={{ display: "flex", gap: "10px" }}>
                  <button 
                    className="btn-outline" 
                    disabled={currentPage === 1 || loading}
                    onClick={() => loadData(accessToken, currentPage - 1)}
                  >
                    Previous
                  </button>
                  <button 
                    className="btn-outline" 
                    disabled={!hasNextPage || loading}
                    onClick={() => loadData(accessToken, currentPage + 1)}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
