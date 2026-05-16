'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useEffect } from 'react';
import { Play, LogOut, ChevronRight } from 'lucide-react';

const APPS = [
  { id: 1, name: 'DramaBite', logo: '/logos/dramabite.png', color: 'from-emerald-400 to-green-600', slug: 'dramabite' },
  { id: 2, name: 'FunDrama', logo: '/logos/fundrama.png', color: 'from-indigo-400 to-purple-600', slug: 'fundrama' },
  { id: 3, name: 'DramaBox', logo: '/logos/dramabox.png', color: 'from-rose-400 to-pink-600', slug: 'dramabox' },
  { id: 4, name: 'DramaWave', logo: '/logos/dramawave.png', color: 'from-orange-400 to-red-500', slug: 'dramawave' },
  { id: 5, name: 'NetShort', logo: '/logos/netshort.png', color: 'from-red-400 to-rose-600', slug: 'netshort' },
  { id: 6, name: 'iDrama', logo: '/logos/idrama.png', color: 'from-sky-400 to-blue-600', slug: 'idrama' },
  { id: 7, name: 'GoodShort', logo: '/logos/goodshort.png', color: 'from-amber-400 to-orange-600', slug: 'goodshort' },
  { id: 8, name: 'Melolo', logo: '/logos/melolo.png', color: 'from-zinc-400 to-zinc-600', slug: 'melolo' },
  { id: 9, name: 'Velolo', logo: '/logos/velolo.png', color: 'from-lime-400 to-green-500', slug: 'velolo' },
  { id: 10, name: 'ReelShort', logo: '/logos/reelshort.png', color: 'from-red-500 to-rose-700', slug: 'reelshort' },
  { id: 11, name: 'FlickReels', logo: '/logos/flickreels.png', color: 'from-yellow-400 to-amber-500', slug: 'flickreels' },
  { id: 12, name: 'Stardusttv', logo: '/logos/stardusttv.png', color: 'from-fuchsia-400 to-purple-500', slug: 'stardusttv' },
  { id: 13, name: 'DotDrama', logo: '/logos/dotdrama.png', color: 'from-yellow-300 to-yellow-500', slug: 'dotdrama' },
];

export default function DashboardPage() {
  useEffect(() => {
    const login = localStorage.getItem('zmovie_login');
    if (!login) window.location.href = '/';
  }, []);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <header className="sticky top-0 z-30 bg-zinc-950/85 backdrop-blur-md border-b border-zinc-900">
        <div className="max-w-3xl mx-auto px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center">
              <Play className="w-3.5 h-3.5 text-zinc-900 fill-zinc-900 ml-0.5" />
            </div>
            <div>
              <h1 className="font-bold text-base leading-none">
                Zmovie<span className="text-amber-400"> Premium</span>
              </h1>
              <p className="text-[10px] text-zinc-500 mt-0.5">Buyer Premium</p>
            </div>
          </div>

          <button
            onClick={() => {
              localStorage.removeItem('zmovie_login');
              window.location.href = '/';
            }}
            className="text-zinc-500 hover:text-zinc-200 transition-colors flex items-center gap-1.5 text-xs"
          >
            <LogOut className="w-3.5 h-3.5" /> Keluar
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-5 pb-12">
        <div className="pt-7 pb-5">
          <h2 className="text-2xl font-bold mb-1">Platform Premium</h2>
          <p className="text-sm text-zinc-500">Pilih platform untuk mulai menonton</p>
        </div>

        <section className="space-y-2.5">
          {APPS.map((app, idx) => (
            <Link
              key={app.id}
              href={`/watch/${app.slug}`}
              className="group w-full text-left flex items-center gap-4 p-3.5 rounded-2xl bg-zinc-900/50 hover:bg-zinc-900 border border-zinc-800 hover:border-zinc-700 transition-all"
              style={{ animationDelay: `${idx * 0.04}s` }}
            >
              <div className={`relative w-12 h-12 rounded-xl overflow-hidden bg-gradient-to-br ${app.color} flex items-center justify-center flex-shrink-0`}>
                <Image
                  src={app.logo}
                  alt={app.name}
                  width={48}
                  height={48}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    // Fallback ke huruf kalau logo nggak ada
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
                <span className="absolute inset-0 flex items-center justify-center text-lg font-bold text-white drop-shadow -z-10">
                  {app.name.charAt(0)}
                </span>
              </div>

              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-sm group-hover:text-amber-400 transition-colors">
                  {app.name}
                </h3>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  <span className="text-[11px] text-emerald-400">Aktif</span>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-shrink-0">
                <span className="hidden sm:flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg bg-amber-400 text-zinc-900 font-semibold">
                  <Play className="w-3 h-3 fill-zinc-900" /> Tonton
                </span>
                <ChevronRight className="w-4 h-4 text-zinc-600 group-hover:text-amber-400 transition-colors" />
              </div>
            </Link>
          ))}
        </section>
      </main>
    </div>
  );
}