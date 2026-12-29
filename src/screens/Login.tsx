import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  ChevronDown,
  ChevronUp,
  GraduationCap,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useStore } from '../store';
import { Btn, Card, Field, Logo, cx } from '../ui';
import type { Role } from '../types';

const DEMO_ACCOUNTS: {
  role: Role;
  label: string;
  name: string;
  email: string;
  pass: string;
  desc: string;
  icon: typeof GraduationCap;
}[] = [
  {
    role: 'öğrenci',
    label: 'Öğrenci',
    name: 'Yağmur Pehlivan',
    email: 'yagmur.pehlivan@bseu.edu.tr',
    pass: 'Kampus2026!',
    desc: 'Etkinlikler, kulüpler, sohbet, ödüller ve Çözüm Merkezi',
    icon: GraduationCap,
  },
  {
    role: 'kulüp',
    label: 'Kulüp Yöneticisi',
    name: 'Burak Demir',
    email: 'kulup.yonetici@bseu.edu.tr',
    pass: 'Kampus2026!',
    desc: 'Kulüp yönetimi, etkinlik açma ve yeni kulüp açma talebi',
    icon: Users,
  },
  {
    role: 'danışman',
    label: 'Danışman Kulüp Hocası',
    name: 'Dr. Öğr. Üyesi Ahmet Yılmaz',
    email: 'danisman.hoca@bseu.edu.tr',
    pass: 'Kampus2026!',
    desc: 'Yeni kulüp açma taleplerini inceleme ve onaylama',
    icon: UserCheck,
  },
  {
    role: 'üniversite',
    label: 'Üniversite Yöneticisi',
    name: 'Prof. Dr. Mehmet Kaya',
    email: 'universite.yonetici@bseu.edu.tr',
    pass: 'Kampus2026!',
    desc: 'İçerik/sponsorluk onayı, kulüp doğrulama ve tüm talepler',
    icon: Building2,
  },
  {
    role: 'personel',
    label: 'Yetkili Personel',
    name: 'Selin Aydın',
    email: 'personel@bseu.edu.tr',
    pass: 'Kampus2026!',
    desc: 'Bilgi İşlem Daire Başkanlığı birim taleplerini yanıtlama',
    icon: ShieldCheck,
  },
];

export default function Login() {
  const { login, registerStudent, say } = useStore();
  const nav = useNavigate();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('yagmur.pehlivan@bseu.edu.tr');
  const [password, setPassword] = useState('Kampus2026!');
  const [showAccounts, setShowAccounts] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  // Kayıt formu (Öğrenci)
  const [reg, setReg] = useState({
    name: '',
    email: '',
    password: '',
    faculty: 'İktisadi ve İdari Bilimler Fakültesi',
    department: 'Yönetim Bilişim Sistemleri',
    grade: '1. sınıf',
    studentNo: '',
  });

  const handleLogin = async (e?: React.FormEvent, overrideEmail?: string, overridePass?: string) => {
    e?.preventDefault();
    setErr('');
    setBusy(true);
    const em = (overrideEmail ?? email).trim();
    const pw = overridePass ?? password;
    const res = await login(em, pw);
    setBusy(false);
    if (!res.ok) {
      setErr(res.error || 'Giriş yapılamadı.');
      return;
    }
    say('Hoş geldiniz!');
    if (res.role && res.role !== 'öğrenci') {
      nav('/yonetim');
    } else {
      nav('/');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    const res = await registerStudent(reg);
    setBusy(false);
    if (!res.ok) {
      setErr(res.error || 'Kayıt oluşturulamadı.');
      return;
    }
    say('Öğrenci hesabınız oluşturuldu!');
    nav('/');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-navy-800 via-navy-700 to-turq-700 px-4 py-8 text-navy-900">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex flex-col items-center text-center text-white">
          <div className="rounded-2xl bg-white/10 p-3 backdrop-blur">
            <Logo light />
          </div>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
            BŞEÜ Kampüs+ Hesap Girişi
          </h1>
          <p className="mt-1 max-w-xl text-xs text-white/75 sm:text-sm">
            Öğrenci, Kulüp Yöneticisi, Danışman Kulüp Hocası, Üniversite Yöneticisi ve Yetkili Personel hesaplarıyla güvenli giriş yapın.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-12">
          {/* Sol: Giriş / Kayıt Kartı */}
          <Card className="md:col-span-7 !rounded-3xl !p-6 shadow-2xl">
            <div className="mb-5 flex gap-2 rounded-2xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErr('');
                }}
                className={cx(
                  'flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-bold transition',
                  mode === 'login' ? 'bg-white text-navy-800 shadow-sm' : 'text-navy-400'
                )}
              >
                <KeyRound size={15} /> Giriş Yap
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setErr('');
                }}
                className={cx(
                  'flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-bold transition',
                  mode === 'register' ? 'bg-white text-navy-800 shadow-sm' : 'text-navy-400'
                )}
              >
                <UserPlus size={15} /> Öğrenci Kaydı
              </button>
            </div>

            {err && (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
                {err}
              </div>
            )}

            {mode === 'login' ? (
              <form onSubmit={(e) => handleLogin(e)}>
                <Field label="Kurumsal E-posta">
                  <div className="relative">
                    <Mail size={16} className="absolute left-3 top-3 text-navy-300" />
                    <input
                      type="email"
                      required
                      className="field !pl-9"
                      placeholder="ad.soyad@bseu.edu.tr"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                </Field>
                <Field label="Şifre">
                  <div className="relative">
                    <Lock size={16} className="absolute left-3 top-3 text-navy-300" />
                    <input
                      type="password"
                      required
                      className="field !pl-9"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>
                </Field>
                <Btn full type="submit" disabled={busy} className="mt-2 !py-3">
                  {busy ? 'Giriş yapılıyor...' : 'Hesaba Giriş Yap'}
                </Btn>
              </form>
            ) : (
              <form onSubmit={handleRegister}>
                <div className="grid gap-x-3 sm:grid-cols-2">
                  <Field label="Ad Soyad *">
                    <input
                      required
                      className="field"
                      placeholder="Örn. Zeynep Arslan"
                      value={reg.name}
                      onChange={(e) => setReg({ ...reg, name: e.target.value })}
                    />
                  </Field>
                  <Field label="Öğrenci No">
                    <input
                      className="field"
                      placeholder="Örn. 250410012"
                      value={reg.studentNo}
                      onChange={(e) => setReg({ ...reg, studentNo: e.target.value })}
                    />
                  </Field>
                </div>
                <Field label="Üniversite E-posta *">
                  <input
                    type="email"
                    required
                    className="field"
                    placeholder="zeynep.arslan@bseu.edu.tr"
                    value={reg.email}
                    onChange={(e) => setReg({ ...reg, email: e.target.value })}
                  />
                </Field>
                <div className="grid gap-x-3 sm:grid-cols-2">
                  <Field label="Fakülte">
                    <input
                      className="field"
                      value={reg.faculty}
                      onChange={(e) => setReg({ ...reg, faculty: e.target.value })}
                    />
                  </Field>
                  <Field label="Bölüm">
                    <input
                      className="field"
                      value={reg.department}
                      onChange={(e) => setReg({ ...reg, department: e.target.value })}
                    />
                  </Field>
                </div>
                <div className="grid gap-x-3 sm:grid-cols-2">
                  <Field label="Sınıf">
                    <select
                      className="field"
                      value={reg.grade}
                      onChange={(e) => setReg({ ...reg, grade: e.target.value })}
                    >
                      {['Hazırlık', '1. sınıf', '2. sınıf', '3. sınıf', '4. sınıf', 'Yüksek Lisans'].map((g) => (
                        <option key={g}>{g}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Şifre (en az 6 karakter) *">
                    <input
                      type="password"
                      required
                      minLength={6}
                      className="field"
                      placeholder="••••••"
                      value={reg.password}
                      onChange={(e) => setReg({ ...reg, password: e.target.value })}
                    />
                  </Field>
                </div>
                <Btn full type="submit" disabled={busy} className="mt-1 !py-3">
                  {busy ? 'Hesap oluşturuluyor...' : 'Öğrenci Hesabı Oluştur'}
                </Btn>
              </form>
            )}
          </Card>

          {/* Sağ: Rol Hesapları (Tek Tıkla Doldur & Giriş) */}
          <Card className="md:col-span-5 !rounded-3xl !p-5 shadow-2xl">
            <button
              type="button"
              onClick={() => setShowAccounts((v) => !v)}
              className="flex w-full items-center justify-between text-left"
            >
              <div>
                <h2 className="text-sm font-extrabold text-navy-800">Rol Bazlı Kullanıcı Hesapları</h2>
                <p className="text-[11px] text-navy-400">Tüm hesaplar için şifre: <b>Kampus2026!</b></p>
              </div>
              {showAccounts ? <ChevronUp size={18} className="text-navy-400" /> : <ChevronDown size={18} className="text-navy-400" />}
            </button>

            {showAccounts && (
              <div className="mt-3 space-y-2">
                {DEMO_ACCOUNTS.map((acc) => {
                  const Icon = acc.icon;
                  const active = mode === 'login' && email === acc.email;
                  return (
                    <div
                      key={acc.email}
                      className={cx(
                        'rounded-2xl border p-3 transition',
                        active ? 'border-turq-500 bg-turq-50/50' : 'border-slate-200 bg-slate-50/60 hover:bg-white'
                      )}
                    >
                      <div className="flex items-start gap-2.5">
                        <div className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-navy-700 text-white">
                          <Icon size={15} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-extrabold text-navy-800">{acc.label}</span>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                setMode('login');
                                setEmail(acc.email);
                                setPassword(acc.pass);
                                void handleLogin(undefined, acc.email, acc.pass);
                              }}
                              className="rounded-lg bg-navy-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-navy-800"
                            >
                              Giriş yap
                            </button>
                          </div>
                          <div className="truncate text-[11px] font-semibold text-navy-600">{acc.name}</div>
                          <div className="truncate font-mono text-[10px] text-navy-400">{acc.email}</div>
                          <div className="mt-0.5 text-[10px] text-navy-400">{acc.desc}</div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
