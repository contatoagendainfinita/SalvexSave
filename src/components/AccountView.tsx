import { useState } from 'react';
import type { FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  KeyRound,
  Link2,
  Loader2,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import type { AppLocale } from '../../shared/types.ts';
import { useFirebase } from './FirebaseContext.tsx';
import type { ToastTone } from './ToastHost.tsx';

interface AccountViewProps {
  locale: AppLocale;
  onOpenIntegrations: () => void;
  onToast: (message: string, tone?: ToastTone) => void;
}

const COPY = {
  'pt-BR': {
    title: 'Minha conta',
    subtitle:
      'Entre gratuitamente com Google, e-mail e senha ou link mágico para sincronizar seus tokens (Apify e ScrapeCreators) e seu histórico na nuvem.',
    googleBtn: 'Continuar com Google',
    orDivider: 'ou continue com e-mail',
    tabPassword: 'E-mail e senha',
    tabMagic: 'Link dinâmico',
    modeLogin: 'Entrar',
    modeSignup: 'Criar conta',
    nameLabel: 'Nome',
    namePlaceholder: 'Seu nome',
    emailLabel: 'E-mail',
    emailPlaceholder: 'voce@exemplo.com',
    passwordLabel: 'Senha',
    passwordPlaceholder: 'Mínimo 6 caracteres',
    submitLogin: 'Entrar na conta',
    submitSignup: 'Criar conta grátis',
    forgotBtn: 'Esqueci minha senha',
    magicHint:
      'Enviamos um link único para seu e-mail. Basta clicar para entrar sem precisar digitar senha.',
    magicSubmit: 'Enviar link de acesso',
    magicSent: 'Link enviado! Verifique sua caixa de entrada e spam.',
    resetSent: 'E-mail de redefinição de senha enviado.',
    completeLinkTitle: 'Conclua seu acesso pelo link',
    completeLinkBody: 'Confirme o e-mail usado para receber o link mágico.',
    completeLinkBtn: 'Confirmar acesso',
    connectedLabel: 'Conta conectada',
    syncActive: 'Sincronização em nuvem ativa',
    syncPendingTitle: 'Confirme seu e-mail para ativar a nuvem',
    syncPendingBody:
      'Enviamos um link de confirmação. Enquanto isso, seus tokens continuam salvos neste navegador.',
    resendBtn: 'Reenviar e-mail',
    refreshBtn: 'Já confirmei',
    resendSent: 'E-mail de verificação reenviado!',
    verifiedNow: 'E-mail confirmado! Sincronização ativada.',
    notVerifiedYet: 'Ainda não detectamos a confirmação. Verifique seu e-mail.',
    openIntegrations: 'Gerenciar tokens (Apify / ScrapeCreators)',
    signOut: 'Sair da conta',
    signedInToast: 'Login realizado com sucesso!',
    signedOutToast: 'Você saiu da conta.',
    privacyNote:
      'Seus tokens e histórico ficam isolados apenas na sua conta com regras de segurança do Firebase.',
    providerDisabled:
      'Este método ainda não está ativado no console do Firebase. Ative E-mail/Senha ou Link de e-mail em Authentication > Sign-in method.',
    wrongCreds: 'E-mail ou senha incorretos.',
    emailInUse: 'Este e-mail já está cadastrado. Tente entrar ou recuperar a senha.',
    weakPass: 'A senha precisa ter pelo menos 6 caracteres.',
    invalidEmail: 'Informe um e-mail válido.',
    popupClosed: 'Janela de login fechada antes de concluir.',
    genericError: 'Não foi possível concluir a operação agora. Tente novamente.',
  },
  en: {
    title: 'My account',
    subtitle:
      'Sign in for free with Google, email and password, or a magic link to sync your API tokens (Apify & ScrapeCreators) and history across devices.',
    googleBtn: 'Continue with Google',
    orDivider: 'or continue with email',
    tabPassword: 'Email & password',
    tabMagic: 'Magic link',
    modeLogin: 'Sign in',
    modeSignup: 'Create account',
    nameLabel: 'Name',
    namePlaceholder: 'Your name',
    emailLabel: 'Email',
    emailPlaceholder: 'you@example.com',
    passwordLabel: 'Password',
    passwordPlaceholder: 'At least 6 characters',
    submitLogin: 'Sign in',
    submitSignup: 'Create free account',
    forgotBtn: 'Forgot password',
    magicHint: 'We send a one-time sign-in link to your inbox. No password needed.',
    magicSubmit: 'Send sign-in link',
    magicSent: 'Link sent! Check your inbox and spam folder.',
    resetSent: 'Password reset email sent.',
    completeLinkTitle: 'Finish signing in',
    completeLinkBody: 'Confirm the email address where you received the magic link.',
    completeLinkBtn: 'Complete sign-in',
    connectedLabel: 'Signed in',
    syncActive: 'Cloud sync active',
    syncPendingTitle: 'Verify your email to enable cloud sync',
    syncPendingBody:
      'We sent a verification link. Until then, your tokens stay saved in this browser.',
    resendBtn: 'Resend email',
    refreshBtn: 'I verified',
    resendSent: 'Verification email sent!',
    verifiedNow: 'Email verified! Cloud sync is now active.',
    notVerifiedYet: 'Verification not detected yet. Please check your email.',
    openIntegrations: 'Manage tokens (Apify / ScrapeCreators)',
    signOut: 'Sign out',
    signedInToast: 'Signed in successfully!',
    signedOutToast: 'You signed out.',
    privacyNote: 'Your tokens and history are strictly isolated to your account via Firebase security rules.',
    providerDisabled:
      'This sign-in method is not enabled yet in Firebase Console. Enable Email/Password or Email link under Authentication > Sign-in method.',
    wrongCreds: 'Incorrect email or password.',
    emailInUse: 'This email is already registered. Try signing in instead.',
    weakPass: 'Password must be at least 6 characters.',
    invalidEmail: 'Enter a valid email address.',
    popupClosed: 'Sign-in popup was closed before completing.',
    genericError: 'Could not complete this action right now. Please try again.',
  },
  es: {
    title: 'Mi cuenta',
    subtitle:
      'Inicia sesión gratis con Google, correo y contraseña o enlace mágico para sincronizar tus tokens (Apify y ScrapeCreators) e historial en la nube.',
    googleBtn: 'Continuar con Google',
    orDivider: 'o continúa con correo',
    tabPassword: 'Correo y contraseña',
    tabMagic: 'Enlace mágico',
    modeLogin: 'Entrar',
    modeSignup: 'Crear cuenta',
    nameLabel: 'Nombre',
    namePlaceholder: 'Tu nombre',
    emailLabel: 'Correo',
    emailPlaceholder: 'tu@ejemplo.com',
    passwordLabel: 'Contraseña',
    passwordPlaceholder: 'Mínimo 6 caracteres',
    submitLogin: 'Entrar a la cuenta',
    submitSignup: 'Crear cuenta gratis',
    forgotBtn: 'Olvidé mi contraseña',
    magicHint: 'Enviamos un enlace único a tu correo. Sin necesidad de contraseña.',
    magicSubmit: 'Enviar enlace de acceso',
    magicSent: '¡Enlace enviado! Revisa tu bandeja y spam.',
    resetSent: 'Correo para restablecer contraseña enviado.',
    completeLinkTitle: 'Completa tu acceso',
    completeLinkBody: 'Confirma el correo donde recibiste el enlace mágico.',
    completeLinkBtn: 'Confirmar acceso',
    connectedLabel: 'Cuenta conectada',
    syncActive: 'Sincronización en la nube activa',
    syncPendingTitle: 'Verifica tu correo para activar la nube',
    syncPendingBody:
      'Enviamos un enlace de verificación. Mientras tanto, tus tokens siguen guardados localmente.',
    resendBtn: 'Reenviar correo',
    refreshBtn: 'Ya verifiqué',
    resendSent: '¡Correo de verificación reenviado!',
    verifiedNow: '¡Correo verificado! Sincronización activa.',
    notVerifiedYet: 'Aún no detectamos la verificación. Revisa tu correo.',
    openIntegrations: 'Gestionar tokens (Apify / ScrapeCreators)',
    signOut: 'Cerrar sesión',
    signedInToast: '¡Sesión iniciada!',
    signedOutToast: 'Sesión cerrada.',
    privacyNote: 'Tus tokens e historial quedan aislados en tu cuenta mediante reglas de Firebase.',
    providerDisabled:
      'Este método aún no está activo en Firebase Console. Activa Correo/Contraseña o Enlace de correo en Authentication > Sign-in method.',
    wrongCreds: 'Correo o contraseña incorrectos.',
    emailInUse: 'Este correo ya está registrado. Intenta iniciar sesión.',
    weakPass: 'La contraseña debe tener al menos 6 caracteres.',
    invalidEmail: 'Ingresa un correo válido.',
    popupClosed: 'Se cerró la ventana de acceso antes de terminar.',
    genericError: 'No se pudo completar la operación. Inténtalo de nuevo.',
  },
} as const;

function mapAuthError(err: unknown, copy: (typeof COPY)[AppLocale]): string {
  const code =
    err && typeof err === 'object' && 'code' in err ? String((err as { code?: unknown }).code) : '';
  if (code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation') {
    return copy.providerDisabled;
  }
  if (
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found' ||
    code === 'auth/invalid-credential'
  ) {
    return copy.wrongCreds;
  }
  if (code === 'auth/email-already-in-use') return copy.emailInUse;
  if (code === 'auth/weak-password') return copy.weakPass;
  if (code === 'auth/invalid-email') return copy.invalidEmail;
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return copy.popupClosed;
  }
  return copy.genericError;
}

export function AccountView({ locale, onOpenIntegrations, onToast }: AccountViewProps) {
  const copy = COPY[locale];
  const {
    user,
    authReady,
    emailVerified,
    pendingEmailLinkPrompt,
    completeEmailLinkSignIn,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    sendMagicLink,
    sendResetPassword,
    resendVerificationEmail,
    refreshAuthUser,
    signOutUser,
  } = useFirebase();

  const [authTab, setAuthTab] = useState<'password' | 'magic'>('password');
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [linkEmail, setLinkEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  async function handleGoogle() {
    setErrorMsg(null);
    setInfoMsg(null);
    setBusy(true);
    try {
      await signInWithGoogle();
      onToast(copy.signedInToast, 'success');
    } catch (err) {
      setErrorMsg(mapAuthError(err, copy));
    } finally {
      setBusy(false);
    }
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email.trim()) {
      setErrorMsg(copy.invalidEmail);
      return;
    }
    setBusy(true);
    try {
      if (mode === 'login') {
        await signInWithEmail(email, password);
      } else {
        await signUpWithEmail(email, password, name);
      }
      setPassword('');
      onToast(copy.signedInToast, 'success');
    } catch (err) {
      setErrorMsg(mapAuthError(err, copy));
    } finally {
      setBusy(false);
    }
  }

  async function handleMagicSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email.trim()) {
      setErrorMsg(copy.invalidEmail);
      return;
    }
    setBusy(true);
    try {
      await sendMagicLink(email);
      setInfoMsg(copy.magicSent);
      onToast(copy.magicSent, 'success');
    } catch (err) {
      setErrorMsg(mapAuthError(err, copy));
    } finally {
      setBusy(false);
    }
  }

  async function handleResetPassword() {
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email.trim()) {
      setErrorMsg(copy.invalidEmail);
      return;
    }
    setBusy(true);
    try {
      await sendResetPassword(email);
      setInfoMsg(copy.resetSent);
      onToast(copy.resetSent, 'info');
    } catch (err) {
      setErrorMsg(mapAuthError(err, copy));
    } finally {
      setBusy(false);
    }
  }

  async function handleCompleteLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);
    setBusy(true);
    try {
      await completeEmailLinkSignIn(linkEmail);
      onToast(copy.signedInToast, 'success');
    } catch (err) {
      setErrorMsg(mapAuthError(err, copy));
    } finally {
      setBusy(false);
    }
  }

  async function handleResend() {
    setBusy(true);
    setErrorMsg(null);
    try {
      await resendVerificationEmail();
      setInfoMsg(copy.resendSent);
      onToast(copy.resendSent, 'success');
    } catch (err) {
      setErrorMsg(mapAuthError(err, copy));
    } finally {
      setBusy(false);
    }
  }

  async function handleRefreshVerified() {
    setBusy(true);
    setErrorMsg(null);
    try {
      const ok = await refreshAuthUser();
      if (ok) {
        setInfoMsg(copy.verifiedNow);
        onToast(copy.verifiedNow, 'success');
      } else {
        setInfoMsg(copy.notVerifiedYet);
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    setBusy(true);
    try {
      await signOutUser();
      onToast(copy.signedOutToast, 'info');
    } finally {
      setBusy(false);
    }
  }

  if (!authReady) {
    return (
      <section className="bg-white dark:bg-[#13151B] border border-[#E4E6EC] dark:border-[#242834] rounded-2xl p-10 flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin brand-accent-text" />
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111216] dark:text-white flex items-center gap-2.5">
          <UserCheck className="w-6 h-6 brand-accent-text shrink-0" />
          {copy.title}
        </h1>
        <p className="text-sm sm:text-[15px] text-[#5C6472] dark:text-[#9CA3B2] max-w-[65ch] leading-relaxed">
          {copy.subtitle}
        </p>
      </div>

      {pendingEmailLinkPrompt && !user && (
        <form
          onSubmit={handleCompleteLink}
          className="bg-white dark:bg-[#13151B] border border-[#E1306C]/40 rounded-2xl p-5 sm:p-6 space-y-4"
        >
          <div className="space-y-1">
            <h2 className="font-display text-base font-semibold text-[#111216] dark:text-white">
              {copy.completeLinkTitle}
            </h2>
            <p className="text-xs text-[#5C6472] dark:text-[#9CA3B2]">{copy.completeLinkBody}</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="email"
              required
              value={linkEmail}
              onChange={(e) => setLinkEmail(e.target.value)}
              placeholder={copy.emailPlaceholder}
              className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#F6F6F8] dark:bg-[#191C24] border border-[#D4D7DF] dark:border-[#2A2E3B] text-sm text-[#111216] dark:text-white focus:outline-none focus:border-[#E1306C]"
            />
            <button
              type="submit"
              disabled={busy}
              className="min-h-[44px] px-5 rounded-xl brand-gradient text-white text-sm font-semibold hover:brightness-95 transition-all cursor-pointer disabled:opacity-60"
            >
              {copy.completeLinkBtn}
            </button>
          </div>
        </form>
      )}

      {user ? (
        <div className="space-y-5">
          <div className="bg-white dark:bg-[#13151B] border border-[#E4E6EC] dark:border-[#242834] rounded-2xl p-5 sm:p-7 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                {user.photoURL && user.photoURL.startsWith('https://') ? (
                  <img
                    src={user.photoURL}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 rounded-full object-cover border border-[#E4E6EC] dark:border-[#2A2E3B] shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full brand-gradient text-white flex items-center justify-center font-display text-xl font-bold shrink-0">
                    {(user.displayName || user.email || 'U').slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 space-y-0.5">
                  <p className="font-display text-lg font-bold text-[#111216] dark:text-white truncate">
                    {user.displayName || user.email?.split('@')[0]}
                  </p>
                  <p className="text-sm text-[#5C6472] dark:text-[#9CA3B2] truncate">{user.email}</p>
                  <p
                    className={`text-xs font-semibold inline-flex items-center gap-1.5 ${
                      emailVerified
                        ? 'text-[#16A34A] dark:text-[#4ADE80]'
                        : 'text-[#B45309] dark:text-[#FBBF24]'
                    }`}
                  >
                    {emailVerified ? (
                      <>
                        <Cloud className="w-3.5 h-3.5" />
                        {copy.syncActive}
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-3.5 h-3.5" />
                        {copy.syncPendingTitle}
                      </>
                    )}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={() => void handleLogout()}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-[#D4D7DF] dark:border-[#2F3443] hover:border-[#B42318] hover:text-[#B42318] dark:hover:text-[#FCA5A5] text-xs font-semibold text-[#4B5363] dark:text-[#D3D7E0] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                <LogOut className="w-4 h-4" />
                {copy.signOut}
              </button>
            </div>

            {!emailVerified && (
              <div className="bg-[#FFFBEB] dark:bg-[#2A2210] border border-[#FDE68A] dark:border-[#5C4818] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-[#92400E] dark:text-[#FCD34D] leading-relaxed">
                  {copy.syncPendingBody}
                </p>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleResend()}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-white dark:bg-[#1A1D26] border border-[#FCD34D] dark:border-[#785A1D] text-xs font-semibold text-[#92400E] dark:text-[#FCD34D] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    {copy.resendBtn}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleRefreshVerified()}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#92400E] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    {copy.refreshBtn}
                  </button>
                </div>
              </div>
            )}

            {errorMsg && (
              <p
                role="alert"
                className="text-xs text-[#B42318] dark:text-[#FCA5A5] bg-[#FEF3F2] dark:bg-[#2A1517] border border-[#FECDCA] dark:border-[#5E2326] rounded-lg px-3.5 py-2.5"
              >
                {errorMsg}
              </p>
            )}
            {infoMsg && (
              <p
                role="status"
                className="text-xs text-[#16A34A] dark:text-[#4ADE80] inline-flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {infoMsg}
              </p>
            )}

            <div className="pt-4 border-t border-[#ECEEF3] dark:border-[#232733] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-[#6B7280] dark:text-[#8E96A6] inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 brand-accent-text shrink-0" />
                {copy.privacyNote}
              </p>
              <button
                type="button"
                onClick={onOpenIntegrations}
                className="min-h-[42px] px-4 py-2 rounded-xl brand-gradient text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:brightness-95 transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                <KeyRound className="w-3.5 h-3.5" />
                {copy.openIntegrations}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-[#13151B] border border-[#E4E6EC] dark:border-[#242834] rounded-2xl p-5 sm:p-7 max-w-xl space-y-5">
          {/* Google Sign-In */}
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleGoogle()}
            className="w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-white dark:bg-[#191C24] border border-[#D4D7DF] dark:border-[#2F3443] hover:border-[#E1306C] text-sm font-semibold text-[#111216] dark:text-white inline-flex items-center justify-center gap-3 transition-colors cursor-pointer disabled:opacity-60"
          >
            {busy ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <svg className="w-4.5 h-4.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.88-3c-1.07.72-2.45 1.15-4.05 1.15-3.12 0-5.76-2.11-6.7-4.94H1.29v3.1A12 12 0 0 0 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.3 14.31A7.2 7.2 0 0 1 4.92 12c0-.8.14-1.58.38-2.31v-3.1H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.41l4.01-3.1z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.59l4.01 3.1C6.24 6.86 8.88 4.75 12 4.75z"
                />
              </svg>
            )}
            {copy.googleBtn}
          </button>

          <div className="flex items-center gap-3 text-xs text-[#6B7280] dark:text-[#8E96A6]">
            <span className="h-px flex-1 bg-[#ECEEF3] dark:bg-[#232733]" />
            <span>{copy.orDivider}</span>
            <span className="h-px flex-1 bg-[#ECEEF3] dark:bg-[#232733]" />
          </div>

          {/* Method Tabs */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#F1F2F6] dark:bg-[#191C24] rounded-xl border border-[#E4E6EC] dark:border-[#242834]">
            <button
              type="button"
              onClick={() => {
                setAuthTab('password');
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                authTab === 'password'
                  ? 'bg-white dark:bg-[#262B37] text-[#111216] dark:text-white shadow-xs'
                  : 'text-[#5C6472] dark:text-[#9CA3B2]'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              {copy.tabPassword}
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('magic');
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                authTab === 'magic'
                  ? 'bg-white dark:bg-[#262B37] text-[#111216] dark:text-white shadow-xs'
                  : 'text-[#5C6472] dark:text-[#9CA3B2]'
              }`}
            >
              <Link2 className="w-3.5 h-3.5" />
              {copy.tabMagic}
            </button>
          </div>

          {authTab === 'password' ? (
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div className="flex gap-4 text-xs font-semibold border-b border-[#ECEEF3] dark:border-[#232733] pb-2">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setErrorMsg(null);
                  }}
                  className={`cursor-pointer ${
                    mode === 'login' ? 'brand-accent-text' : 'text-[#6B7280] dark:text-[#8E96A6]'
                  }`}
                >
                  {copy.modeLogin}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setErrorMsg(null);
                  }}
                  className={`cursor-pointer ${
                    mode === 'signup' ? 'brand-accent-text' : 'text-[#6B7280] dark:text-[#8E96A6]'
                  }`}
                >
                  {copy.modeSignup}
                </button>
              </div>

              {mode === 'signup' && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#343A46] dark:text-[#D3D7E0]">
                    {copy.nameLabel}
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={copy.namePlaceholder}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F6F6F8] dark:bg-[#191C24] border border-[#D4D7DF] dark:border-[#2A2E3B] text-sm text-[#111216] dark:text-white focus:outline-none focus:border-[#E1306C]"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#343A46] dark:text-[#D3D7E0]">
                  {copy.emailLabel}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={copy.emailPlaceholder}
                  autoComplete="email"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F6F6F8] dark:bg-[#191C24] border border-[#D4D7DF] dark:border-[#2A2E3B] text-sm text-[#111216] dark:text-white focus:outline-none focus:border-[#E1306C]"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#343A46] dark:text-[#D3D7E0]">
                    {copy.passwordLabel}
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => void handleResetPassword()}
                      className="text-xs brand-accent-text hover:opacity-80 cursor-pointer"
                    >
                      {copy.forgotBtn}
                    </button>
                  )}
                </div>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={copy.passwordPlaceholder}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F6F6F8] dark:bg-[#191C24] border border-[#D4D7DF] dark:border-[#2A2E3B] text-sm text-[#111216] dark:text-white focus:outline-none focus:border-[#E1306C]"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-[46px] px-5 py-2.5 rounded-xl brand-gradient text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:brightness-95 transition-all cursor-pointer disabled:opacity-60"
              >
                {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                {mode === 'login' ? copy.submitLogin : copy.submitSignup}
              </button>
            </form>
          ) : (
            <form onSubmit={handleMagicSubmit} className="space-y-4">
              <p className="text-xs text-[#5C6472] dark:text-[#9CA3B2] leading-relaxed">
                {copy.magicHint}
              </p>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#343A46] dark:text-[#D3D7E0]">
                  {copy.emailLabel}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={copy.emailPlaceholder}
                  autoComplete="email"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F6F6F8] dark:bg-[#191C24] border border-[#D4D7DF] dark:border-[#2A2E3B] text-sm text-[#111216] dark:text-white focus:outline-none focus:border-[#E1306C]"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-[46px] px-5 py-2.5 rounded-xl brand-gradient text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:brightness-95 transition-all cursor-pointer disabled:opacity-60"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Link2 className="w-4 h-4" />}
                {copy.magicSubmit}
              </button>
            </form>
          )}

          {errorMsg && (
            <p
              role="alert"
              className="text-xs text-[#B42318] dark:text-[#FCA5A5] bg-[#FEF3F2] dark:bg-[#2A1517] border border-[#FECDCA] dark:border-[#5E2326] rounded-lg px-3.5 py-2.5 leading-relaxed"
            >
              {errorMsg}
            </p>
          )}
          {infoMsg && (
            <p
              role="status"
              className="text-xs text-[#16A34A] dark:text-[#4ADE80] inline-flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              {infoMsg}
            </p>
          )}

          <p className="text-xs text-[#6B7280] dark:text-[#8E96A6] inline-flex items-start gap-1.5 pt-2 border-t border-[#ECEEF3] dark:border-[#232733]">
            <ShieldCheck className="w-4 h-4 brand-accent-text shrink-0 mt-0.5" />
            <span>{copy.privacyNote}</span>
          </p>
        </div>
      )}
    </section>
  );
}
