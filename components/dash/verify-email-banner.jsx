'use client';

import { useState } from 'react';
import { MailWarning, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { api, updateUser } from '@/lib/api';
import { useI18n } from '@/lib/i18n/context';

export default function VerifyEmailBanner({ user, onVerified }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  if (!user || user.emailVerified) return null;

  function startCooldown() {
    setResendCooldown(60);
    const interval = setInterval(() => {
      setResendCooldown((s) => {
        if (s <= 1) { clearInterval(interval); return 0; }
        return s - 1;
      });
    }, 1000);
  }

  async function submit() {
    if (code.length !== 6) return;
    setSubmitting(true);
    try {
      const { user: updated } = await api('/auth/verify-email', { method: 'POST', body: { code } });
      updateUser(updated);
      onVerified?.(updated);
      toast.success(t('verifyEmail.successToast'));
      setOpen(false);
      setCode('');
    } catch (e) { toast.error(e.message); } finally { setSubmitting(false); }
  }

  async function resend() {
    if (resendCooldown > 0) return;
    try {
      await api('/auth/resend-verification', { method: 'POST' });
      toast.success(t('verifyEmail.resendSuccessToast'));
      startCooldown();
    } catch (e) { toast.error(e.message); }
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
        <div className="flex items-center gap-2"><MailWarning className="h-4 w-4 shrink-0" /> {t('verifyEmail.bannerText')}</div>
        <Button size="sm" variant="outline" className="border-amber-500/40 hover:bg-amber-500/20" onClick={() => setOpen(true)}>{t('verifyEmail.verifyButton')}</Button>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{t('verifyEmail.dialogTitle')}</DialogTitle>
            <DialogDescription>{t('verifyEmail.dialogSubtitle', { email: user.email })}</DialogDescription>
          </DialogHeader>
          <div className="flex justify-center py-2">
            <InputOTP maxLength={6} value={code} onChange={setCode}>
              <InputOTPGroup>
                {[0, 1, 2, 3, 4, 5].map((i) => <InputOTPSlot key={i} index={i} />)}
              </InputOTPGroup>
            </InputOTP>
          </div>
          <DialogFooter className="flex-col gap-2 sm:flex-col">
            <Button className="w-full" disabled={code.length !== 6 || submitting} onClick={submit}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : t('verifyEmail.submit')}
            </Button>
            <Button variant="ghost" className="w-full" disabled={resendCooldown > 0} onClick={resend}>
              {resendCooldown > 0 ? t('verifyEmail.resendIn', { seconds: resendCooldown }) : t('verifyEmail.resend')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
