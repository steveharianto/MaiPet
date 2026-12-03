import { HashRouter as Router, Routes, Route, Link } from "react-router-dom";
import { AdminRoute } from "./components/RouteGuards";
import Admin from "./pages/Admin";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";

function NotFound() {
    return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 px-4 text-center">
            <h1 className="font-[var(--font-brand)] text-4xl text-brand">404</h1>
            <p className="text-slate-600">Halaman tidak ditemukan.</p>
            <Link
                to="/"
                className="rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white transition hover:bg-brand-dark"
            >
                Kembali ke Beranda
            </Link>
        </div>
    );
}

export default function App() {
    return (
        <Router>
            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/Login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/Register" element={<Register />} />
                <Route
                    path="/admin"
                    element={
                        <AdminRoute>
                            <Admin />
                        </AdminRoute>
                    }
                />
                {/* TBD: Add /my-ads (seller dashboard) route */}
                <Route path="*" element={<NotFound />} />
            </Routes>
        </Router>
    );
}
