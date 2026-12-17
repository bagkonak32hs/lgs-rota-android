-- Google Play Subscriptions & In-App Account Deletion Requests
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  platform text NOT NULL DEFAULT 'google_play' CHECK (platform IN ('google_play')),
  product_id text NOT NULL,
  base_plan_id text NOT NULL,
  edition text NOT NULL CHECK (edition IN ('pro', 'premium')),
  status text NOT NULL CHECK (status IN ('active', 'in_grace', 'on_hold', 'paused', 'canceled', 'expired', 'refunded')),
  current_period_end timestamptz NOT NULL,
  auto_renew boolean NOT NULL DEFAULT true,
  original_transaction_id text NOT NULL,
  purchase_token text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS subscriptions_user_platform_uidx
  ON public.subscriptions (user_id, platform);

CREATE INDEX IF NOT EXISTS subscriptions_purchase_token_idx
  ON public.subscriptions (purchase_token);

ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

-- Kullanıcı yalnızca kendi abonelik satırını okuyabilir; yazma yalnızca service_role (Edge Functions)
DROP POLICY IF EXISTS "Users can read own subscriptions" ON public.subscriptions;
CREATE POLICY "Users can read own subscriptions"
  ON public.subscriptions
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Hesap silme talepleri (Play Console veri güvenliği & uygulama içi silme zorunluluğu)
CREATE TABLE IF NOT EXISTS public.account_deletion_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  reason text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.account_deletion_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can insert own deletion requests" ON public.account_deletion_requests;
CREATE POLICY "Users can insert own deletion requests"
  ON public.account_deletion_requests
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can read own deletion requests" ON public.account_deletion_requests;
CREATE POLICY "Users can read own deletion requests"
  ON public.account_deletion_requests
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);
