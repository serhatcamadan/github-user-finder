import { useState, useRef, useEffect } from "react";
import "./index.css";

export default function App() {
  const [username, setUsername] = useState("");
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [recentSearches, setRecentSearches] = useState([]);

  const debounceTimer = useRef(null);

  // Mount: localStorage'dan geçmişi yükle
  useEffect(() => {
    const saved = localStorage.getItem("github-recent-searches");
    if (saved) {
      try {
        setRecentSearches(JSON.parse(saved));
      } catch {
        localStorage.removeItem("github-recent-searches");
      }
    }
  }, []);

  // Cleanup: component unmount'ta bekleyen timer'ı iptal et
  useEffect(() => {
    return () => clearTimeout(debounceTimer.current);
  }, []);

  // query parametresi: debounce'dan gelince input değerini,
  // buton/enter'dan gelince username state'ini kullan
  async function handleSearch(query = username) {
    const q = query.trim();
    if (!q) return;

    setLoading(true);
    setError(null);
    setUser(null);

    try {
      const res = await fetch(`https://api.github.com/users/${q}`);
      if (!res.ok) throw new Error("Kullanıcı bulunamadı");
      const data = await res.json();
      setUser(data);

      // Başarılı aramayı geçmişe ekle (duplicate yok, en fazla 6)
      setRecentSearches((prev) => {
        const updated = [q, ...prev.filter((s) => s !== q)].slice(0, 6);
        localStorage.setItem("github-recent-searches", JSON.stringify(updated));
        return updated;
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleInputChange(e) {
    const value = e.target.value;
    setUsername(value);

    // Önceki timer'ı iptal et
    clearTimeout(debounceTimer.current);

    if (!value.trim()) {
      setUser(null);
      setError(null);
      return;
    }

    // 500ms sonra API çağrısı yap
    debounceTimer.current = setTimeout(() => {
      handleSearch(value);
    }, 500);
  }

  function handleRecentClick(name) {
    clearTimeout(debounceTimer.current);
    setUsername(name);
    handleSearch(name);
  }

  function handleKeyDown(e) {
    if (e.key === "Enter") {
      clearTimeout(debounceTimer.current); // Bekleyen debounce'u iptal et
      handleSearch();
    }
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white flex flex-col items-center py-16 px-4">
      <h1 className="text-4xl font-bold mb-2 tracking-tight">GitHub User Finder</h1>
      <p className="text-gray-400 mb-10 text-sm">GitHub profillerini ara ve keşfet</p>

      {/* Search */}
      <div className="flex gap-2 w-full max-w-md">
        <input
          type="text"
          value={username}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          placeholder="GitHub kullanıcı adı..."
          className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-sm outline-none focus:border-blue-500 transition placeholder-gray-500"
        />
        <button
          onClick={handleSearch}
          disabled={loading}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed px-5 py-2.5 rounded-lg text-sm font-medium transition"
        >
          {loading && (
            <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          )}
          {loading ? "Aranıyor..." : "Ara"}
        </button>
      </div>

      {/* Recent Searches */}
      {recentSearches.length > 0 && (
        <div className="mt-4 w-full max-w-md">
          <p className="text-gray-500 text-xs mb-2 uppercase tracking-wide">Son Aramalar</p>
          <div className="flex flex-wrap gap-2">
            {recentSearches.map((name) => (
              <button
                key={name}
                onClick={() => handleRecentClick(name)}
                className="text-xs bg-gray-800 hover:bg-gray-700 border border-gray-700 hover:border-gray-500 text-gray-300 px-3 py-1.5 rounded-full transition"
              >
                {name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div className="mt-8 w-full max-w-md bg-gray-800 border border-gray-700 rounded-2xl p-6 flex flex-col items-center gap-4 animate-pulse">
          <div className="w-24 h-24 rounded-full bg-gray-700" />
          <div className="flex flex-col items-center gap-2 w-full">
            <div className="h-5 w-36 bg-gray-700 rounded" />
            <div className="h-4 w-24 bg-gray-700 rounded" />
            <div className="h-3 w-48 bg-gray-700 rounded mt-1" />
          </div>
          <div className="flex gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex flex-col items-center gap-1">
                <div className="h-7 w-12 bg-gray-700 rounded" />
                <div className="h-3 w-10 bg-gray-700 rounded" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Error */}
      {error && !loading && (
        <div className="mt-6 w-full max-w-md flex items-start gap-3 text-red-400 text-sm bg-red-900/20 border border-red-800 px-4 py-3 rounded-xl">
          <span className="text-lg leading-none">⚠️</span>
          <div>
            <p className="font-medium">Kullanıcı bulunamadı</p>
            <p className="text-red-400/70 text-xs mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* User Card */}
      {user && !loading && (
        <div className="mt-8 w-full max-w-md bg-gray-800 border border-gray-700 rounded-2xl p-6 flex flex-col items-center gap-4">
          <img
            src={user.avatar_url}
            alt={user.login}
            className="w-24 h-24 rounded-full border-2 border-gray-600"
          />
          <div className="text-center">
            <h2 className="text-xl font-semibold">{user.name || user.login}</h2>
            <a
              href={user.html_url}
              target="_blank"
              rel="noreferrer"
              className="text-blue-400 text-sm hover:underline"
            >
              @{user.login}
            </a>
            {user.bio && (
              <p className="text-gray-400 text-sm mt-2 max-w-xs">{user.bio}</p>
            )}
          </div>

          <div className="flex gap-6 text-center mt-2">
            <div>
              <p className="text-2xl font-bold">{user.followers.toLocaleString()}</p>
              <p className="text-gray-400 text-xs uppercase tracking-wide">Takipçi</p>
            </div>
            <div>
              <p className="text-2xl font-bold">{user.following.toLocaleString()}</p>
              <p className="text-gray-400 text-xs uppercase tracking-wide">Takip</p>
            </div>
            <div>
              <p className="text-2xl font-bold">{user.public_repos}</p>
              <p className="text-gray-400 text-xs uppercase tracking-wide">Repo</p>
            </div>
            
          </div>

          {user.location && (
            <p className="text-gray-400 text-sm">📍 {user.location}</p>
          )}
        </div>
      )}
    </div>
  );
}
