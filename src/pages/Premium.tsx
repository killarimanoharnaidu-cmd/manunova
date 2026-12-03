import { useEffect, useState } from 'react';
import { api, errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { Badge, Button, Card, EmptyState, Spinner } from '../components/ui';
import { useToast } from '../components/Toast';

type PlanOption = { id: string; name: string; price: number; priceLabel: string; features: string[] };
type SubscriptionData = {
  plans: PlanOption[];
  current: { plan: string; status: string; provider?: string; expiresAt?: string | null };
  premium: boolean;
  paymentsConfigured: boolean;
};

export default function Premium() {
  const { refresh } = useAuth();
  const toast = useToast();
  const [data, setData] = useState<SubscriptionData | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    api<SubscriptionData>('/subscription')
      .then(setData)
      .catch((err) => setError(errorMessage(err)));
  }, []);

  async function choose(plan: string) {
    setBusy(plan);
    setNotice(null);
    try {
      const result = await api<{ message?: string; status: string }>('/subscription', { body: { plan } });
      setNotice(result.message ?? 'Plan request recorded.');
      const refreshed = await api<SubscriptionData>('/subscription');
      setData(refreshed);
      await refresh();
      if (plan === 'free') toast.success('Switched to the free plan');
      else toast.success('Plan request recorded');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  if (error) return <EmptyState icon="✨" title="Could not load plans" body={error} />;
  if (!data) {
    return (
      <div className="flex items-center justify-center py-20 text-sm font-semibold text-slate-500">
        <Spinner /> Loading plans…
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-xl font-extrabold">Plans</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">Start free. Upgrade whenever you want more speaking time with NOVA.</p>
      </div>

      <Card className="flex items-center justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Current plan</p>
          <p className="font-display text-base font-extrabold capitalize">{data.current.plan}</p>
        </div>
        <Badge tone={data.premium ? 'mint' : 'default'}>{data.premium ? 'Premium active' : data.current.status}</Badge>
      </Card>

      {!data.paymentsConfigured && (
        <Card className="border-amber-200 bg-amber-50/70 dark:border-amber-500/30 dark:bg-amber-500/10">
          <p className="text-xs font-bold text-amber-800 dark:text-amber-200">Payments are not connected yet</p>
          <p className="mt-1 text-[11px] text-amber-700 dark:text-amber-200/80">
            Choosing a plan records a request that an admin can activate. To take real payments, configure
            <span className="font-semibold"> STRIPE_SECRET_KEY</span> and <span className="font-semibold">STRIPE_PRICE_ID</span> in Settings → Environment variables.
          </p>
        </Card>
      )}

      {notice && (
        <Card className="border-brand-200 dark:border-brand-500/30">
          <p className="text-[11px] font-semibold text-brand-700 dark:text-brand-200">{notice}</p>
        </Card>
      )}

      <div className="grid gap-2.5 sm:grid-cols-3">
        {data.plans.map((plan) => {
          const active = data.current.plan === plan.id;
          const highlight = plan.id === 'premium';
          return (
            <Card key={plan.id} className={highlight ? 'border-brand-400 ring-2 ring-brand-400/30' : ''}>
              <div className="flex items-center justify-between">
                <p className="font-display text-sm font-extrabold">{plan.name}</p>
                {highlight && <Badge tone="brand">Popular</Badge>}
              </div>
              <p className="mt-1 font-display text-lg font-extrabold">{plan.priceLabel}</p>
              <ul className="mt-2 space-y-1">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                    <span className="text-mint-600 dark:text-mint-400">✓</span>
                    {feature}
                  </li>
                ))}
              </ul>
              <Button
                className="mt-3"
                full
                variant={active ? 'secondary' : highlight ? 'primary' : 'ghost'}
                disabled={active || busy === plan.id}
                onClick={() => choose(plan.id)}
              >
                {busy === plan.id ? <Spinner /> : active ? 'Current plan' : plan.id === 'free' ? 'Downgrade' : 'Choose plan'}
              </Button>
            </Card>
          );
        })}
      </div>

      <Card>
        <p className="font-display text-sm font-bold">What you keep on Free</p>
        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
          Free accounts keep all lessons up to Elementary, the daily word, and a capped number of AI conversations per day.
          Premium lifts the conversation cap and unlocks advanced feedback and full courses.
        </p>
      </Card>
    </div>
  );
}
