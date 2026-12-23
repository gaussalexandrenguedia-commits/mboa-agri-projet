import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  CloudSun,
  Eye,
  FileImage,
  Flower2,
  History,
  Leaf,
  LoaderCircle,
  LogIn,
  LogOut,
  Menu,
  Moon,
  MoreHorizontal,
  Search,
  ShieldCheck,
  Sprout,
  Sun,
  Upload,
  UserRound,
  X,
} from 'lucide-react'

type AlertItem = {
  id: number
  pathology_id: number
  commune_id: number
  scan_count: number
  alert_level: string
  created_at: string
}

type Commune = { id: number; code: string; name: string; is_active: boolean }
type ScanItem = {
  id: number
  plant_name: string
  disease_name: string
  confidence: number
  timestamp: number
  sync_status?: string
}
type Diagnosis = {
  plant_name: string
  disease_name: string
  confidence: number
  symptoms?: string | null
  treatment_local?: string | null
  treatment_chemical?: string | null
  severity_detected?: string | null
  severity_default?: string | null
  information_source?: string
  validation_status?: string
  image_url?: string | null
}
type Health = { status: string; service?: string }
type Page = 'dashboard' | 'diagnosis' | 'alerts' | 'history' | 'profile'
type AuthMode = 'login' | 'register'

const TOKEN_KEY = 'mboa_agri_web_token'
const API = '' // Same-origin Vercel rewrites proxy requests to FastAPI; no browser CORS secrets.
async function request<T>(path: string, init: RequestInit = {}, token?: string | null): Promise<T> {
  const headers = new Headers(init.headers)
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  const response = await fetch(`${API}${path}`, { ...init, headers })
  if (!response.ok) {
    let message = `Erreur ${response.status}`
    try {
      const body = await response.json()
      message = typeof body.detail === 'string' ? body.detail : message
    } catch { /* Keep the HTTP status as fallback. */ }
    throw new Error(message)
  }
  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}

function levelKind(level: string): 'urgent' | 'watch' | 'healthy' {
  const value = level.toLowerCase()
  if (['high', 'alerte', 'urgent', 'rouge', 'critique'].some((word) => value.includes(word))) return 'urgent'
  if (['medium', 'attention', 'orange'].some((word) => value.includes(word))) return 'watch'
  return 'healthy'
}

function levelLabel(level: string) {
  const kind = levelKind(level)
  if (kind === 'urgent') return 'Urgent'
  if (kind === 'watch') return 'À surveiller'
  return level.toLowerCase() === 'low' || level.toLowerCase() === 'info' ? 'Information' : level || 'Information'
}

function formatDate(date: string | number) {
  const parsed = typeof date === 'number' ? new Date(date) : new Date(date)
  if (Number.isNaN(parsed.getTime())) return 'Récemment'
  return new Intl.DateTimeFormat('fr-CM', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(parsed)
}

function App() {
  const [page, setPage] = useState<Page>('dashboard')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [isDark, setIsDark] = useState(() => localStorage.getItem('mboa_agri_web_theme') === 'dark')
  const [health, setHealth] = useState<Health | null>(null)
  const [healthError, setHealthError] = useState('')
  const [alerts, setAlerts] = useState<AlertItem[]>([])
  const [communes, setCommunes] = useState<Commune[]>([])
  const [scans, setScans] = useState<ScanItem[]>([])
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY))
  const [authOpen, setAuthOpen] = useState(false)
  const [authMode, setAuthMode] = useState<AuthMode>('login')
  const [authError, setAuthError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('')

  const refresh = useCallback(async () => {
    setLoading(true)
    setHealthError('')
    const [healthResult, alertResult, communeResult] = await Promise.allSettled([
      request<Health>('/health'),
      request<AlertItem[]>('/api/alerts'),
      request<{ items: Commune[]; pages: number }>('/api/communes?page=1&page_size=100&is_active=true'),
    ])
    if (healthResult.status === 'fulfilled') setHealth(healthResult.value)
    else setHealthError(healthResult.reason instanceof Error ? healthResult.reason.message : 'API indisponible')
    if (alertResult.status === 'fulfilled') setAlerts(alertResult.value)
    if (communeResult.status === 'fulfilled') {
      const all = [...communeResult.value.items]
      for (let current = 2; current <= communeResult.value.pages; current += 1) {
        try {
          const next = await request<{ items: Commune[] }>(`/api/communes?page=${current}&page_size=100&is_active=true`)
          all.push(...next.items)
        } catch { break }
      }
      setCommunes(all)
    }
    if (token) {
      try { setScans(await request<ScanItem[]>('/api/scans?limit=50', {}, token)) }
      catch { setScans([]) }
    } else setScans([])
    setLoading(false)
  }, [token])

  useEffect(() => { void refresh() }, [refresh])
  useEffect(() => {
    if (!notice) return
    const timeout = window.setTimeout(() => setNotice(''), 4200)
    return () => window.clearTimeout(timeout)
  }, [notice])
  useEffect(() => {
    document.documentElement.dataset.theme = isDark ? 'dark' : 'light'
    localStorage.setItem('mboa_agri_web_theme', isDark ? 'dark' : 'light')
  }, [isDark])

  const filteredScans = useMemo(() => scans.filter((scan) =>
    `${scan.plant_name} ${scan.disease_name}`.toLowerCase().includes(filter.toLowerCase())), [scans, filter])

  const navigate = (next: Page) => {
    setPage(next)
    setMobileNavOpen(false)
  }

  const signOut = () => {
    localStorage.removeItem(TOKEN_KEY)
    setToken(null)
    setScans([])
    setNotice('Vous êtes déconnecté.')
  }

  const pageTitle: Record<Page, string> = {
    dashboard: 'Vue d’ensemble',
    diagnosis: 'Diagnostic des cultures',
    alerts: 'Alertes territoriales',
    history: 'Historique des scans',
    profile: 'Mon espace',
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNavOpen ? 'sidebar-open' : ''}`}>
        <a className="brand" href="#dashboard" onClick={(event) => { event.preventDefault(); navigate('dashboard') }}>
          <span className="brand-mark"><Sprout size={23} strokeWidth={2.6} /></span>
          <span className="brand-copy"><strong>mboa<span>agri</span></strong><small>LE COMPAGNON DES CULTURES</small></span>
        </a>

        <div className="sidebar-label">MENU PRINCIPAL</div>
        <nav className="side-nav" aria-label="Navigation principale">
          <NavButton active={page === 'dashboard'} icon={<Activity size={18} />} label="Vue d’ensemble" onClick={() => navigate('dashboard')} />
          <NavButton active={page === 'diagnosis'} icon={<ScanIcon />} label="Nouveau diagnostic" onClick={() => navigate('diagnosis')} accent />
          <NavButton active={page === 'alerts'} icon={<Bell size={18} />} label="Alertes de zone" onClick={() => navigate('alerts')} count={alerts.length || undefined} />
          <NavButton active={page === 'history'} icon={<History size={18} />} label="Historique" onClick={() => navigate('history')} />
          <NavButton active={page === 'profile'} icon={<UserRound size={18} />} label="Mon espace" onClick={() => navigate('profile')} />
        </nav>

        <div className="sidebar-spacer" />
        <div className="field-note">
          <div className="field-note-icon"><CloudSun size={19} /></div>
          <strong>Au champ, avec vous.</strong>
          <p>Des informations agricoles utiles, adaptées à votre commune.</p>
          <button className="field-note-link" onClick={() => setNotice('Les conseils agricoles sont disponibles dans le tutorat de l’application mobile.')}>En savoir plus <ArrowRight size={14} /></button>
        </div>
        <div className="sidebar-bottom">
          <span className={`connection-dot ${health?.status ? 'online' : ''}`} />
          <span>{health?.status ? 'Services connectés' : healthError ? 'API à vérifier' : 'Connexion en cours…'}</span>
          <button className="icon-button sidebar-theme" aria-label="Changer le thème" onClick={() => setIsDark((value) => !value)}>{isDark ? <Sun size={16} /> : <Moon size={16} />}</button>
        </div>
      </aside>

      {mobileNavOpen && <button className="nav-scrim" aria-label="Fermer le menu" onClick={() => setMobileNavOpen(false)} />}

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button mobile-menu" aria-label="Ouvrir le menu" onClick={() => setMobileNavOpen(true)}><Menu size={21} /></button>
            <div><span className="eyebrow">ESPACE AGRICULTEUR</span><h1>{pageTitle[page]}</h1></div>
          </div>
          <div className="topbar-actions">
            <label className="search-box"><Search size={17} /><input aria-label="Rechercher dans mes scans" placeholder="Rechercher un scan…" value={filter} onChange={(event) => setFilter(event.target.value)} /></label>
            <button className="icon-button theme-switch" aria-label="Basculer le thème" onClick={() => setIsDark((value) => !value)}>{isDark ? <Sun size={18} /> : <Moon size={18} />}</button>
            {token ? (
              <button className="user-chip" onClick={() => navigate('profile')}><span className="user-avatar"><UserRound size={16} /></span><span className="user-chip-copy"><strong>Mon compte</strong><small>Connecté</small></span><ChevronDown size={15} /></button>
            ) : <button className="button button-small button-outline" onClick={() => { setAuthMode('login'); setAuthOpen(true) }}><LogIn size={16} /> Connexion</button>}
          </div>
        </header>

        <div className="content-wrap">
          {healthError && <div className="notice notice-warning"><AlertTriangle size={17} /><span>Le serveur ne répond pas : {healthError}. Certaines données peuvent ne pas être à jour.</span><button onClick={() => void refresh()}>Réessayer</button></div>}
          {page === 'dashboard' && <Dashboard
            alerts={alerts}
            scans={scans}
            communes={communes}
            health={health}
            loading={loading}
            token={token}
            onNavigate={navigate}
            onLogin={() => { setAuthMode('login'); setAuthOpen(true) }}
          />}
          {page === 'diagnosis' && <DiagnosisPage token={token} communes={communes} onLogin={() => { setAuthMode('login'); setAuthOpen(true) }} onNotice={setNotice} />}
          {page === 'alerts' && <AlertsPage alerts={alerts} loading={loading} communes={communes} onRefresh={() => void refresh()} />}
          {page === 'history' && <HistoryPage scans={filteredScans} token={token} filter={filter} onFilter={setFilter} onLogin={() => { setAuthMode('login'); setAuthOpen(true) }} />}
          {page === 'profile' && <ProfilePage token={token} communes={communes} onLogin={() => { setAuthMode('login'); setAuthOpen(true) }} onNotice={setNotice} onSignOut={signOut} />}
        </div>
        <footer className="app-footer"><span>© 2026 Mboa Agri</span><span><ShieldCheck size={14} /> Vos données restent protégées</span><button onClick={() => setNotice('Pour toute question, contactez l’équipe Mboa Agri.')}>Aide & assistance <CircleHelp size={14} /></button></footer>
      </main>

      {authOpen && <AuthModal mode={authMode} onMode={setAuthMode} onClose={() => { setAuthOpen(false); setAuthError('') }} onError={setAuthError} onSuccess={(newToken) => {
        localStorage.setItem(TOKEN_KEY, newToken)
        setToken(newToken)
        setAuthOpen(false)
        setAuthError('')
        setNotice('Bienvenue sur Mboa Agri !')
      }} error={authError} />}
      {notice && <div className="toast" role="status"><Check size={17} />{notice}<button aria-label="Fermer" onClick={() => setNotice('')}><X size={16} /></button></div>}
    </div>
  )
}

function ScanIcon() { return <FileImage size={18} /> }

function NavButton({ active, icon, label, onClick, count, accent = false }: { active: boolean; icon: React.ReactNode; label: string; onClick: () => void; count?: number; accent?: boolean }) {
  return <button className={`nav-button ${active ? 'active' : ''} ${accent ? 'nav-accent' : ''}`} onClick={onClick}>{icon}<span>{label}</span>{count ? <small>{count}</small> : null}</button>
}

function Dashboard({ alerts, scans, communes, health, loading, token, onNavigate, onLogin }: {
  alerts: AlertItem[]; scans: ScanItem[]; communes: Commune[]; health: Health | null; loading: boolean; token: string | null; onNavigate: (page: Page) => void; onLogin: () => void
}) {
  const recentAlerts = [...alerts].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).slice(0, 4)
  const recentScans = [...scans].sort((a, b) => b.timestamp - a.timestamp).slice(0, 4)
  return <>
    <section className="welcome-banner">
      <div className="welcome-content">
        <span className="welcome-kicker"><span className="welcome-spark">✦</span> VOTRE ESPACE AGRICOLE</span>
        <h2>La santé de vos cultures,<br /><em>en un seul endroit.</em></h2>
        <p>Suivez vos diagnostics, repérez les alertes et prenez de meilleures décisions au champ.</p>
        <div className="welcome-actions"><button className="button button-light" onClick={() => onNavigate('diagnosis')}><FileImage size={17} /> Analyser une plante <ArrowRight size={16} /></button><span className="trust-note"><ShieldCheck size={15} /> Conseils assistés par IA</span></div>
      </div>
      <div className="welcome-art" aria-hidden="true"><div className="sun-disc" /><div className="field-field field-back" /><div className="field-field field-front" /><div className="leaf-illustration leaf-a"><Leaf size={104} /></div><div className="leaf-illustration leaf-b"><Leaf size={76} /></div><span className="art-dot dot-one" /><span className="art-dot dot-two" /></div>
      <div className="banner-bottom-line"><span className={`status-dot ${health?.status ? 'is-online' : ''}`} />{health?.status ? 'Services opérationnels' : 'Vérification du serveur'}<span className="banner-separator">·</span>{communes.length ? `${communes.length} communes référencées` : 'Réseau de communes'}</div>
    </section>

    <div className="section-heading"><div><span className="eyebrow">VOTRE ACTIVITÉ</span><h2>Un aperçu de votre terrain</h2></div><button className="text-action" onClick={() => onNavigate('history')}>Voir l’historique <ArrowRight size={15} /></button></div>
    <section className="stats-grid">
      <StatCard label="Scans réalisés" value={token ? scans.length.toString() : '—'} note={token ? 'sur votre compte' : 'Connectez-vous pour consulter'} icon={<Leaf size={20} />} tone="green" trend="Historique" onClick={() => onNavigate('history')} />
      <StatCard label="Alertes urgentes" value={loading ? '…' : urgentCountText(alerts)} note="dans les communes suivies" icon={<AlertTriangle size={20} />} tone="red" trend="Voir les alertes" onClick={() => onNavigate('alerts')} />
      <StatCard label="À surveiller" value={loading ? '…' : String(alerts.filter((item) => levelKind(item.alert_level) === 'watch').length)} note="signaux de vigilance" icon={<Eye size={20} />} tone="amber" trend="Suivi local" onClick={() => onNavigate('alerts')} />
      <StatCard label="Communes actives" value={loading ? '…' : String(communes.length)} note="dans le répertoire partagé" icon={<Flower2 size={20} />} tone="blue" trend="Données API" onClick={() => onNavigate('profile')} />
    </section>

    <section className="dashboard-grid">
      <div className="panel alerts-panel">
        <div className="panel-heading"><div><span className="eyebrow">VEILLE PHYTOSANITAIRE</span><h3>Alertes récentes</h3></div><button className="round-link" aria-label="Toutes les alertes" onClick={() => onNavigate('alerts')}><ArrowRight size={17} /></button></div>
        {loading ? <LoadingRow /> : recentAlerts.length ? <div className="alert-list">{recentAlerts.map((alert) => <AlertRow key={alert.id} alert={alert} commune={communes.find((item) => item.id === alert.commune_id)?.name} />)}</div> : <EmptyState icon={<ShieldCheck size={22} />} title="Aucune alerte active" description="Les nouvelles alertes de votre territoire apparaîtront ici." />}
        <button className="panel-link" onClick={() => onNavigate('alerts')}>Consulter toutes les alertes <ArrowRight size={15} /></button>
      </div>
      <div className="panel quick-panel">
        <div className="panel-heading"><div><span className="eyebrow">ACCÈS RAPIDE</span><h3>Que souhaitez-vous faire ?</h3></div><MoreHorizontal size={20} className="muted-icon" /></div>
        <button className="quick-action primary-action" onClick={() => onNavigate('diagnosis')}><span className="quick-icon"><FileImage size={19} /></span><span><strong>Faire un diagnostic</strong><small>Photo d’une feuille ou d’un plant</small></span><ChevronRight size={17} /></button>
        <button className="quick-action" onClick={() => token ? onNavigate('history') : onLogin()}><span className="quick-icon quick-icon-gold"><History size={19} /></span><span><strong>{token ? 'Consulter mon historique' : 'Me connecter'}</strong><small>{token ? 'Retrouver mes derniers scans' : 'Pour sauvegarder vos diagnostics'}</small></span><ChevronRight size={17} /></button>
        <button className="quick-action" onClick={() => onNavigate('alerts')}><span className="quick-icon quick-icon-blue"><Bell size={19} /></span><span><strong>Voir les alertes de zone</strong><small>Informations publiques par commune</small></span><ChevronRight size={17} /></button>
        <div className="quick-footnote"><ShieldCheck size={14} /> La couleur du diagnostic ne remplace pas un avis agronomique.</div>
      </div>
    </section>

    <section className="panel history-panel">
      <div className="panel-heading"><div><span className="eyebrow">DERNIERS RÉSULTATS</span><h3>Activité récente</h3></div><button className="text-action" onClick={() => onNavigate('history')}>Tout voir <ArrowRight size={15} /></button></div>
      {!token ? <div className="history-locked"><div className="locked-icon"><UserRound size={19} /></div><div><strong>Connectez-vous pour voir vos scans</strong><p>Vos diagnostics synchronisés s’afficheront dans votre historique privé.</p></div><button className="button button-outline button-small" onClick={onLogin}>Connexion <ArrowRight size={14} /></button></div>
        : loading ? <LoadingRow /> : recentScans.length ? <div className="scan-table"><div className="scan-table-head"><span>Culture</span><span>Résultat</span><span>Confiance</span><span>Date</span><span /></div>{recentScans.map((scan) => <ScanRow key={scan.id} scan={scan} />)}</div>
          : <EmptyState icon={<History size={21} />} title="Votre historique est encore vide" description="Après votre premier diagnostic, le résultat apparaîtra ici." />}
    </section>
  </>
}

function urgentCountText(alerts: AlertItem[]) {
  return String(alerts.filter((item) => levelKind(item.alert_level) === 'urgent').length)
}

function StatCard({ label, value, note, icon, tone, trend, onClick }: { label: string; value: string; note: string; icon: React.ReactNode; tone: string; trend: string; onClick: () => void }) {
  return <button className={`stat-card tone-${tone}`} onClick={onClick}><div className="stat-top"><span>{label}</span><span className="stat-icon">{icon}</span></div><div className="stat-value">{value}</div><div className="stat-bottom"><small>{note}</small><span>{trend}<ArrowUpRight size={13} /></span></div></button>
}

function AlertsPage({ alerts, loading, communes, onRefresh }: { alerts: AlertItem[]; loading: boolean; communes: Commune[]; onRefresh: () => void }) {
  const [selectedLevel, setSelectedLevel] = useState('all')
  const visibleAlerts = alerts.filter((alert) => selectedLevel === 'all' || levelKind(alert.alert_level) === selectedLevel)
  return <>
    <div className="page-intro"><div><span className="eyebrow">INFORMATIONS PUBLIQUES</span><h2>La vigilance à l’échelle locale</h2><p>Consultez les alertes phytosanitaires enregistrées pour les communes suivies par Mboa Agri.</p></div><button className="button button-outline" onClick={onRefresh}><Activity size={16} /> Actualiser</button></div>
    <div className="safety-callout"><ShieldCheck size={19} /><p><strong>À utiliser comme signal de vigilance.</strong> Une alerte est un indicateur communautaire et ne remplace pas le diagnostic d’un spécialiste agricole.</p></div>
    <div className="filter-row"><span>{alerts.length} alerte{alerts.length > 1 ? 's' : ''}</span><div className="filter-pills">{[['all', 'Toutes'], ['urgent', 'Urgentes'], ['watch', 'À surveiller']].map(([key, label]) => <button key={key} className={selectedLevel === key ? 'filter-pill selected' : 'filter-pill'} onClick={() => setSelectedLevel(key)}>{label}</button>)}</div></div>
    {loading ? <div className="panel"><LoadingRow /></div> : visibleAlerts.length ? <div className="alert-cards">{visibleAlerts.map((alert) => <AlertCard key={alert.id} alert={alert} commune={communes.find((item) => item.id === alert.commune_id)?.name} />)}</div> : <div className="panel"><EmptyState icon={<ShieldCheck size={22} />} title="Pas d’alerte à afficher" description="Aucune alerte ne correspond à ce filtre pour le moment." /></div>}
  </>
}

function AlertRow({ alert, commune }: { alert: AlertItem; commune?: string }) {
  const kind = levelKind(alert.alert_level)
  return <div className="alert-row"><span className={`alert-indicator ${kind}`}><AlertTriangle size={16} /></span><span className="alert-copy"><strong>{levelLabel(alert.alert_level)} · Pathologie #{alert.pathology_id}</strong><small>{commune || `Commune #${alert.commune_id}`} · {formatDate(alert.created_at)}</small></span><span className="cases-pill">{alert.scan_count} cas</span></div>
}

function AlertCard({ alert, commune }: { alert: AlertItem; commune?: string }) {
  const kind = levelKind(alert.alert_level)
  return <article className={`alert-card alert-${kind}`}><div className="alert-card-top"><span className={`status-tag ${kind}`}><span />{levelLabel(alert.alert_level)}</span><span className="alert-date">{formatDate(alert.created_at)}</span></div><h3>Pathologie référencée #{alert.pathology_id}</h3><p>{commune || `Commune #${alert.commune_id}`} · signalée par {alert.scan_count} scan{alert.scan_count > 1 ? 's' : ''}</p><div className="alert-card-footer"><span><Activity size={15} /> Veille communale</span><span>Source : Mboa Agri</span></div></article>
}

function DiagnosisPage({ token, communes, onLogin, onNotice }: { token: string | null; communes: Commune[]; onLogin: () => void; onNotice: (message: string) => void }) {
  const [plant, setPlant] = useState('')
  const [symptoms, setSymptoms] = useState('')
  const [communeCode, setCommuneCode] = useState('')
  const [image, setImage] = useState<File | null>(null)
  const [preview, setPreview] = useState('')
  const [diagnosis, setDiagnosis] = useState<Diagnosis | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!image) { setPreview(''); return }
    const objectUrl = URL.createObjectURL(image)
    setPreview(objectUrl)
    return () => URL.revokeObjectURL(objectUrl)
  }, [image])

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!token) { onLogin(); return }
    if (!image || !plant.trim()) { setError('Choisissez une photo et indiquez la culture à analyser.'); return }
    if (image.size > 10 * 1024 * 1024) { setError('La photo doit faire moins de 10 Mo.'); return }
    setBusy(true); setError(''); setDiagnosis(null)
    const form = new FormData()
    form.append('image', image)
    form.append('plant_name', plant.trim())
    form.append('symptoms', symptoms.trim())
    if (communeCode) form.append('commune_code', communeCode)
    try {
      setDiagnosis(await request<Diagnosis>('/api/scans/diagnose', { method: 'POST', body: form }, token))
      onNotice('Diagnostic reçu du serveur.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Le diagnostic a échoué. Réessayez plus tard.')
    } finally { setBusy(false) }
  }

  return <>
    <div className="page-intro"><div><span className="eyebrow">ANALYSE ASSISTÉE</span><h2>Un regard de plus sur vos cultures</h2><p>Ajoutez une photo nette de la plante et quelques détails pour demander un diagnostic au serveur.</p></div><span className="privacy-chip"><ShieldCheck size={15} /> Photo privée</span></div>
    {!token && <div className="notice notice-info"><UserRound size={17} /><span>Connectez-vous pour envoyer une photo et enregistrer le diagnostic.</span><button onClick={onLogin}>Se connecter</button></div>}
    <div className="diagnosis-layout">
      <form className="panel diagnosis-form" onSubmit={submit}>
        <div className="panel-heading"><div><span className="eyebrow">NOUVELLE DEMANDE</span><h3>Informations de la plante</h3></div><span className="step-number">01</span></div>
        <label className="field-label">Culture <span>*</span><input required maxLength={100} value={plant} onChange={(event) => setPlant(event.target.value)} placeholder="Ex. Maïs, cacao, manioc…" /></label>
        <label className="field-label">Commune <small>facultatif</small><select value={communeCode} onChange={(event) => setCommuneCode(event.target.value)}><option value="">Ne pas préciser</option>{communes.map((commune) => <option key={commune.code} value={commune.code}>{commune.name}</option>)}</select></label>
        <label className="field-label">Symptômes observés <small>facultatif</small><textarea rows={4} maxLength={1200} value={symptoms} onChange={(event) => setSymptoms(event.target.value)} placeholder="Depuis quand ? Quelles parties de la plante sont touchées ?" /></label>
        <div className="upload-heading"><span className="field-label">Photo de la plante <span>*</span></span><small>JPG, PNG ou WEBP · max. 10 Mo</small></div>
        <input ref={inputRef} className="visually-hidden" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setImage(event.target.files?.[0] || null)} />
        {preview ? <div className="photo-preview"><img src={preview} alt="Aperçu de la plante sélectionnée" /><button type="button" className="remove-photo" aria-label="Retirer la photo" onClick={() => { setImage(null); if (inputRef.current) inputRef.current.value = '' }}><X size={16} /></button><span>{image?.name}</span></div> : <button type="button" className="upload-area" onClick={() => inputRef.current?.click()}><span className="upload-icon"><Upload size={19} /></span><strong>Déposez une photo ici</strong><small>ou parcourez les fichiers de votre appareil</small><span className="button button-outline button-small">Choisir une photo</span></button>}
        {error && <p className="inline-error" role="alert">{error}</p>}
        <button className="button button-primary submit-diagnosis" disabled={busy} type="submit">{busy ? <><LoaderCircle className="spin" size={17} /> Analyse en cours…</> : <><Activity size={17} /> Lancer le diagnostic <ArrowRight size={16} /></>}</button>
        <p className="form-disclaimer"><ShieldCheck size={14} /> La photo est transmise au backend sécurisé pour analyse; le résultat IA reste indicatif.</p>
      </form>
      <div className="diagnosis-side">
        {diagnosis ? <DiagnosisResult result={diagnosis} /> : <div className="panel diagnosis-placeholder"><div className="result-illustration"><div className="result-ring ring-a" /><div className="result-ring ring-b" /><Leaf size={42} /></div><span className="eyebrow">VOTRE RÉSULTAT</span><h3>Le diagnostic apparaîtra ici</h3><p>Un bon éclairage et une photo nette des feuilles facilitent l’analyse.</p><div className="tips-list"><div><Check size={15} /> Cadrez les feuilles touchées</div><div><Check size={15} /> Évitez l’ombre et le flou</div><div><Check size={15} /> Ajoutez vos symptômes</div></div></div>}
        <div className="panel color-guide"><span className="eyebrow">LIRE LES NIVEAUX</span><h3>Code couleur</h3><div className="severity-line"><span className="severity-swatch healthy" /><strong>Vert</strong><span>Plante saine</span></div><div className="severity-line"><span className="severity-swatch watch" /><strong>Orange</strong><span>À surveiller</span></div><div className="severity-line"><span className="severity-swatch urgent" /><strong>Rouge</strong><span>Intervention urgente</span></div></div>
      </div>
    </div>
  </>
}

function DiagnosisResult({ result }: { result: Diagnosis }) {
  const kind = levelKind(result.severity_detected || result.severity_default || 'attention')
  return <div className={`panel result-card result-${kind}`}><div className="result-header"><span className="result-icon"><Leaf size={21} /></span><span><span className="eyebrow">RÉSULTAT DU DIAGNOSTIC</span><h3>{result.plant_name}</h3></span><span className={`status-tag ${kind}`}><span />{levelLabel(result.severity_detected || 'À surveiller')}</span></div><div className="result-disease"><small>Résultat probable</small><strong>{result.disease_name}</strong><span className="confidence">Niveau de confiance <b>{result.confidence}%</b></span><div className="confidence-track"><span style={{ width: `${Math.max(0, Math.min(100, result.confidence))}%` }} /></div></div>{result.symptoms && <InfoBlock title="Signes relevés" text={result.symptoms} />}{result.treatment_local && <InfoBlock title="Piste de traitement local" text={result.treatment_local} />}{result.treatment_chemical && <InfoBlock title="Traitement complémentaire" text={result.treatment_chemical} />}{result.image_url && <a className="panel-link" href={result.image_url} target="_blank" rel="noreferrer">Voir la photo analysée <ArrowRight size={15} /></a>}<p className="result-disclaimer">Information indicative · Source {result.information_source || 'IA'} · {result.validation_status || 'À confirmer'}</p></div>
}

function InfoBlock({ title, text }: { title: string; text: string }) { return <div className="info-block"><strong>{title}</strong><p>{text}</p></div> }

function HistoryPage({ scans, token, filter, onFilter, onLogin }: { scans: ScanItem[]; token: string | null; filter: string; onFilter: (value: string) => void; onLogin: () => void }) {
  return <>
    <div className="page-intro"><div><span className="eyebrow">SUIVI PERSONNEL</span><h2>Vos observations au fil des saisons</h2><p>Retrouvez les scans synchronisés à votre compte. Les données restent aussi disponibles dans l’application mobile.</p></div><label className="search-box history-search"><Search size={17} /><input placeholder="Culture, maladie…" value={filter} onChange={(event) => onFilter(event.target.value)} /></label></div>
    {!token ? <div className="panel"><EmptyState icon={<UserRound size={22} />} title="Connectez-vous pour consulter votre historique" description="Vos scans personnels sont privés et nécessitent un compte." action={<button className="button button-primary button-small" onClick={onLogin}>Se connecter</button>} /></div>
      : scans.length ? <div className="panel scan-history-panel"><div className="scan-table"><div className="scan-table-head"><span>Culture</span><span>Résultat</span><span>Confiance</span><span>Date</span><span /></div>{scans.map((scan) => <ScanRow key={scan.id} scan={scan} />)}</div></div>
        : <div className="panel"><EmptyState icon={<History size={21} />} title="Aucun scan trouvé" description="Les résultats synchronisés à votre compte apparaîtront ici." /></div>}
  </>
}

function ScanRow({ scan }: { scan: ScanItem }) {
  const kind = levelKind(scan.disease_name)
  return <div className="scan-row"><span className="crop-symbol"><Sprout size={17} /></span><strong>{scan.plant_name}</strong><span className="scan-disease"><span className={`mini-dot ${kind}`} />{scan.disease_name}</span><span className="scan-confidence">{scan.confidence}%</span><span className="scan-date">{formatDate(scan.timestamp)}</span><ArrowRight size={15} className="scan-arrow" /></div>
}

function ProfilePage({ token, communes, onLogin, onNotice, onSignOut }: { token: string | null; communes: Commune[]; onLogin: () => void; onNotice: (message: string) => void; onSignOut: () => void }) {
  const [username, setUsername] = useState('')
  const [commune, setCommune] = useState('')
  const [cultures, setCultures] = useState('')
  const [language, setLanguage] = useState('fr')
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    if (!token) return
    try {
      const saved = JSON.parse(localStorage.getItem('mboa_agri_web_profile') || '{}') as Record<string, unknown>
      if (typeof saved.username === 'string') setUsername(saved.username)
      if (typeof saved.commune === 'string') setCommune(saved.commune)
      if (typeof saved.cultures === 'string') setCultures(saved.cultures)
      if (typeof saved.langue === 'string') setLanguage(saved.langue)
      if (typeof saved.consentement_alertes === 'boolean') setConsent(saved.consentement_alertes)
    } catch { /* Ignore an invalid local profile snapshot. */ }
  }, [token])
  const save = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!token) return
    setBusy(true); setError('')
    try {
      const payload = { username, commune, cultures, langue: language, consentement_alertes: consent }
      await request('/api/profiles', { method: 'POST', body: JSON.stringify(payload) }, token)
      localStorage.setItem('mboa_agri_web_profile', JSON.stringify(payload))
      onNotice('Votre profil a été enregistré.')
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Enregistrement impossible.') }
    finally { setBusy(false) }
  }
  if (!token) return <div className="panel"><EmptyState icon={<UserRound size={22} />} title="Votre espace personnel" description="Connectez-vous pour gérer votre profil et vos préférences d’alertes." action={<button className="button button-primary button-small" onClick={onLogin}>Se connecter</button>} /></div>
  return <div className="profile-layout"><form className="panel profile-form" onSubmit={save}><div className="panel-heading"><div><span className="eyebrow">PROFIL AGRICULTEUR</span><h3>Vos informations de terrain</h3></div><span className="profile-avatar"><UserRound size={23} /></span></div><label className="field-label">Nom affiché<input value={username} minLength={2} maxLength={120} onChange={(event) => setUsername(event.target.value)} required /></label><label className="field-label">Commune<select value={commune} onChange={(event) => setCommune(event.target.value)}><option value="">Choisir une commune</option>{communes.map((item) => <option key={item.code} value={item.name}>{item.name}</option>)}</select></label><label className="field-label">Cultures pratiquées<input value={cultures} maxLength={500} onChange={(event) => setCultures(event.target.value)} placeholder="Maïs, cacao, manioc…" /></label><label className="field-label">Langue de préférence<select value={language} onChange={(event) => setLanguage(event.target.value)}><option value="fr">Français</option><option value="en">English</option></select></label><label className="consent-check"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} /><span>J’accepte de recevoir les alertes phytosanitaires de ma commune.</span></label>{error && <p className="inline-error">{error}</p>}<div className="profile-actions"><button className="button button-primary" type="submit" disabled={busy}>{busy ? <LoaderCircle className="spin" size={17} /> : <Check size={16} />} Enregistrer mon profil</button><button className="button button-outline" type="button" onClick={onSignOut}><LogOut size={16} /> Déconnexion</button></div></form><div className="panel profile-side"><div className="profile-safe-icon"><ShieldCheck size={22} /></div><h3>Votre espace, vos choix</h3><p>Les alertes restent consultables publiquement. Votre consentement sert à enregistrer vos préférences de réception.</p><span className="profile-detail"><span>Compte</span><strong>Connecté</strong></span><span className="profile-detail"><span>Répertoire local</span><strong>{communes.length} communes</strong></span></div></div>
}

function AuthModal({ mode, onMode, onClose, onError, onSuccess, error }: { mode: AuthMode; onMode: (mode: AuthMode) => void; onClose: () => void; onError: (message: string) => void; onSuccess: (token: string) => void; error: string }) {
  const [username, setUsername] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); onError(''); setBusy(true)
    try {
      if (mode === 'register') await request('/auth/register', { method: 'POST', body: JSON.stringify({ username, phone_number: phone, password }) })
      const result = await request<{ access_token: string }>('/auth/login', { method: 'POST', body: JSON.stringify({ phone_number: phone, password }) })
      onSuccess(result.access_token)
    } catch (reason) { onError(reason instanceof Error ? reason.message : 'Connexion impossible.') }
    finally { setBusy(false) }
  }
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><div className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-heading"><button className="modal-close icon-button" onClick={onClose} aria-label="Fermer"><X size={19} /></button><span className="auth-mark"><Sprout size={23} /></span><span className="eyebrow">BON RETOUR AU CHAMP</span><h2 id="auth-heading">{mode === 'login' ? 'Connectez-vous' : 'Créer votre compte'}</h2><p>Accédez à vos diagnostics et à votre suivi agricole.</p><form onSubmit={submit}>{mode === 'register' && <label className="field-label">Nom d’utilisateur<input value={username} onChange={(event) => setUsername(event.target.value)} minLength={2} maxLength={120} required placeholder="Votre nom" /></label>}<label className="field-label">Téléphone<input type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} minLength={8} maxLength={20} required placeholder="6XX XXX XXX" /></label><label className="field-label">Mot de passe<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} maxLength={128} required placeholder="8 caractères minimum" /></label>{error && <p className="inline-error" role="alert">{error}</p>}<button className="button button-primary auth-submit" disabled={busy}>{busy ? <LoaderCircle className="spin" size={17} /> : <LogIn size={17} />}{mode === 'login' ? 'Se connecter' : 'Créer mon compte'}</button></form><p className="auth-toggle">{mode === 'login' ? 'Nouveau sur Mboa Agri ?' : 'Vous avez déjà un compte ?'} <button onClick={() => { onError(''); onMode(mode === 'login' ? 'register' : 'login') }}>{mode === 'login' ? 'Créer un compte' : 'Connexion'}</button></p><span className="auth-foot"><ShieldCheck size={14} /> Connexion sécurisée par Mboa Agri</span></div></div>
}

function EmptyState({ icon, title, description, action }: { icon: React.ReactNode; title: string; description: string; action?: React.ReactNode }) { return <div className="empty-state"><span className="empty-icon">{icon}</span><strong>{title}</strong><p>{description}</p>{action}</div> }
function LoadingRow() { return <div className="loading-row"><LoaderCircle size={17} className="spin" /> Chargement des informations…</div> }

export default App
