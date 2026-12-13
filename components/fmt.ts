export const usd = (n?: number | null, d = 1) => n == null || isNaN(n) ? "—" : n >= 1e9 ? "$" + (n / 1e9).toFixed(2) + "B" : n >= 1e6 ? "$" + (n / 1e6).toFixed(2) + "M" : n >= 1e3 ? "$" + (n / 1e3).toFixed(d) + "k" : "$" + n.toFixed(n < 10 ? 2 : 0);
export const num = (n?: number | null) => n == null || isNaN(n) ? "—" : n >= 1e6 ? (n / 1e6).toFixed(2) + "M" : n >= 1e3 ? (n / 1e3).toFixed(1) + "k" : Math.round(n).toLocaleString();
export const price = (p?: number | null) => { if (p == null || isNaN(p)) return "—"; if (p >= 0.01) return "$" + p.toFixed(4); const s = p.toFixed(12); const m = s.match(/^0\.(0+)(\d{4})/); return m ? "$0.0" + "₀₁₂₃₄₅₆₇₈₉"[m[1].length] .replace(/./, c => c) + m[2] : "$" + p.toPrecision(4); };
export const short = (a: string) => a.slice(0, 4) + "…" + a.slice(-4);
export const ago = (t: number) => { const s = Math.max(0, (Date.now() - t) / 1000); return s < 60 ? Math.floor(s) + "s ago" : s < 3600 ? Math.floor(s / 60) + "m ago" : s < 86400 ? Math.floor(s / 3600) + "h ago" : Math.floor(s / 86400) + "d ago"; };
export const pctc = (n?: number) => n == null ? "" : (n >= 0 ? "+" : "") + n.toFixed(1) + "%";
