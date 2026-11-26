import { useEffect, useState } from 'react';
import {
  BarChart2,
  Building2,
  Database,
  Package,
  ShieldAlert,
  Terminal,
} from 'lucide-react';
import { subscribeSqlActivity } from './api/client';
import type { SqlActivityEntry } from './types/api';
import { SqlLogDrawer } from './components/SqlLogDrawer';
import { CatalogPage } from './pages/CatalogPage';
import { SectionsPage } from './pages/SectionsPage';
import { FunctionsPage } from './pages/FunctionsPage';
import { ExceptionsAuditPage } from './pages/ExceptionsAuditPage';

type TabKey = 'catalog' | 'sections' | 'functions' | 'exceptions';

const TABS: { key: TabKey; label: string; icon: typeof Package }[] = [
  { key: 'catalog', label: 'Каталог', icon: Package },
  { key: 'sections', label: 'Відділи', icon: Building2 },
  { key: 'functions', label: 'Аналітика', icon: BarChart2 },
  { key: 'exceptions', label: 'Помилки та аудит', icon: ShieldAlert },
];

export function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('catalog');
  const [activityLog, setActivityLog] = useState<SqlActivityEntry[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    return subscribeSqlActivity((entry) => {
      setActivityLog((prev) => [entry, ...prev].slice(0, 30));
    });
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50/80 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
              <Database className="h-4 w-4" />
            </div>
            <div className="leading-tight">
              <span className="text-sm font-bold tracking-tight text-slate-900">TechStore</span>
              <span className="block text-[11px] text-slate-400">TechStoreDB</span>
            </div>
          </div>

          <nav className="flex items-center gap-1 overflow-x-auto rounded-xl bg-slate-100/90 p-1">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
                    active
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${active ? 'text-indigo-600' : 'text-slate-400'}`} />
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
          >
            <Terminal className="h-3.5 w-3.5 text-indigo-600" />
            <span className="hidden sm:inline">SQL-лог</span>
            {activityLog.length > 0 && (
              <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                {activityLog.length}
              </span>
            )}
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-6">
        {activeTab === 'catalog' && <CatalogPage />}
        {activeTab === 'sections' && <SectionsPage />}
        {activeTab === 'functions' && <FunctionsPage />}
        {activeTab === 'exceptions' && <ExceptionsAuditPage />}
      </main>

      <SqlLogDrawer
        open={drawerOpen}
        entries={activityLog}
        onClose={() => setDrawerOpen(false)}
        onClear={() => setActivityLog([])}
      />
    </div>
  );
}

export default App;
