'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sparkles, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { api, getToken, getUser, updateUser, logout } from '@/lib/api';
import { useI18n } from '@/lib/i18n/context';

export default function VerifyEmailPage() {
  const router = useRouter();
  const { t } = useI18n();
  const [user, setUser] = useState(null);
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (!getToken()) { router.replace('/login'); return; }
    setUser(getUser());
    api('/auth/me').then(({ user }) => {
      if (user.emailVerified) { router.replace(['SUPER_ADMIN', 'ADMIN'].includes(user.role) ? '/admin' : '/dashboard'); return; }
      setUser(user); updateUser(user);
    }).catch((e) => { if (e.status === 401) logout(); });
  }, [router]);

  function startCooldown() {
    setResendCooldown(60);
    const interval = setInterval(() => {
      setResendCooldown((s) => {
        if (s <= 1) { clearInterval(interval); return 0; }
        return s - 1;
      });
    }, 1000);
  }

  async function submit(e) {
    e.preventDefault();
    if (code.length !== 6) return;
    setSubmitting(true);
    try {
      const { user: updated } = await api('/auth/verify-email', { method: 'POST', body: { code } });
      updateUser(updated);
      toast.success(t('verifyEmail.successToast'));
      router.push('/dashboard');
    } catch (err) { toast.error(err.message); } finally { setSubmitting(false); }
  }

  async function resend() {
    if (resendCooldown > 0) return;
    try {
      await api('/auth/resend-verification', { method: 'POST' });
      toast.success(t('verifyEmail.resendSuccessToast'));
      startCooldown();
    } catch (err) { toast.error(err.message); }
  }

  if (!user) return <div className="min-h-screen grid place-items-center text-muted-foreground"><Sparkles className="h-6 w-6 animate-pulse" /></div>;

  return (
    <div className="min-h-screen grid place-items-center p-6">
      <div className="w-full max-w-sm text-center">
        <div className="mb-8 flex items-center justify-center gap-2 font-bold text-lg"><Sparkles className="h-6 w-6 text-primary" /> AI Hiring Path</div>
        <h1 className="text-2xl font-bold">{t('verifyEmail.dialogTitle')}</h1>
        <p className="text-muted-foreground text-sm mt-2">{t('verifyEmail.dialogSubtitle', { email: user.email })}</p>
        <form onSubmit={submit} className="mt-8 space-y-4">
          <div className="flex justify-center">
            <InputOTP maxLength={6} value={code} onChange={setCode}>
              <InputOTPGroup>
                {[0, 1, 2, 3, 4, 5].map((i) => <InputOTPSlot key={i} index={i} />)}
              </InputOTPGroup>
            </InputOTP>
          </div>
          <Button type="submit" className="w-full" disabled={code.length !== 6 || submitting}>
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : t('verifyEmail.submit')}
          </Button>
          <Button type="button" variant="ghost" className="w-full" disabled={resendCooldown > 0} onClick={resend}>
            {resendCooldown > 0 ? t('verifyEmail.resendIn', { seconds: resendCooldown }) : t('verifyEmail.resend')}
          </Button>
        </form>
        <button onClick={logout} className="mt-6 text-sm text-muted-foreground hover:text-foreground underline">{t('verifyEmail.useAnotherAccount')}</button>
      </div>
    </div>
  );
}
