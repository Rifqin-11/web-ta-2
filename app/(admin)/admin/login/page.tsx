import Link from "next/link";

export default function AdminLoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-lg">
        <h1 className="text-2xl font-bold text-slate-900">Login Admin</h1>
        <p className="mt-1 text-sm text-slate-500">Halaman ini disiapkan untuk akses admin dashboard.</p>

        <form className="mt-6 space-y-3">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">Email</span>
            <input className="h-11 w-full rounded-xl border border-slate-200 px-3 outline-none focus:border-slate-400" type="email" placeholder="admin@undip.ac.id" />
          </label>

          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">Password</span>
            <input className="h-11 w-full rounded-xl border border-slate-200 px-3 outline-none focus:border-slate-400" type="password" placeholder="••••••••" />
          </label>

          <button type="button" className="h-11 w-full rounded-xl bg-[#0f1a3b] font-semibold text-white transition hover:bg-[#1a2f68]">
            Masuk
          </button>
        </form>

        <Link href="/" className="mt-4 inline-block text-sm font-semibold text-slate-600 hover:text-slate-900">
          ← Kembali ke monitoring publik
        </Link>
      </section>
    </main>
  );
}
