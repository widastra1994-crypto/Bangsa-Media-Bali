-- =====================================================================
-- Notifikasi push ke HP (Web Push / PWA) untuk tim & klien.
--  * acc_push_config        : kunci VAPID (dibuat otomatis oleh edge function
--                             push-dispatch, hanya bisa dibaca service role).
--  * acc_push_subscriptions : perangkat yang mengaktifkan notifikasi.
--  * acc_push_queue         : antrean notifikasi; trigger mengisi antrean lalu
--                             "membangunkan" push-dispatch lewat pg_net.
-- =====================================================================

create table if not exists public.acc_push_config (
  id int primary key default 1 check (id = 1),
  public_key text not null,
  private_key text not null,
  subject text not null default 'mailto:hello@bangsamediabali.com',
  created_at timestamptz not null default now()
);
alter table public.acc_push_config enable row level security;
revoke all on public.acc_push_config from anon, authenticated;

create table if not exists public.acc_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now(),
  last_success_at timestamptz
);
create index if not exists acc_push_subscriptions_user_idx on public.acc_push_subscriptions(user_id);
alter table public.acc_push_subscriptions enable row level security;
drop policy if exists push_subs_own_select on public.acc_push_subscriptions;
create policy push_subs_own_select on public.acc_push_subscriptions for select to authenticated using (user_id = auth.uid());
drop policy if exists push_subs_own_delete on public.acc_push_subscriptions;
create policy push_subs_own_delete on public.acc_push_subscriptions for delete to authenticated using (user_id = auth.uid());

create table if not exists public.acc_push_queue (
  id bigserial primary key,
  audience text not null check (audience in ('team', 'client', 'user')),
  client_id uuid,
  user_id uuid,
  tab text,
  title text not null,
  body text,
  url text,
  tag text,
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  sent_count int,
  error text
);
create index if not exists acc_push_queue_pending_idx on public.acc_push_queue(id) where sent_at is null;
alter table public.acc_push_queue enable row level security;
revoke all on public.acc_push_queue from anon, authenticated;

-- ---------------------------------------------------------------------
-- RPC perangkat
-- ---------------------------------------------------------------------
create or replace function public.push_subscribe(p_endpoint text, p_p256dh text, p_auth text, p_user_agent text default null)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Harus login untuk mengaktifkan notifikasi';
  end if;
  if coalesce(p_endpoint, '') !~ '^https://' or coalesce(p_p256dh, '') = '' or coalesce(p_auth, '') = '' then
    raise exception 'Data langganan notifikasi tidak valid';
  end if;
  insert into acc_push_subscriptions (user_id, endpoint, p256dh, auth, user_agent)
  values (auth.uid(), p_endpoint, p_p256dh, p_auth, left(p_user_agent, 300))
  on conflict (endpoint) do update
    set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, user_agent = excluded.user_agent;
end;
$$;

create or replace function public.push_unsubscribe(p_endpoint text)
returns void
language sql security definer set search_path = public
as $$
  delete from acc_push_subscriptions where endpoint = p_endpoint and user_id = auth.uid();
$$;

-- ---------------------------------------------------------------------
-- Antrean
-- ---------------------------------------------------------------------
create or replace function public.push_enqueue(
  p_audience text, p_client_id uuid, p_user_id uuid, p_tab text,
  p_title text, p_body text, p_url text, p_tag text
) returns void
language plpgsql security definer set search_path = public
as $$
begin
  -- Tidak ada perangkat terdaftar untuk penerima ini -> tidak perlu antre.
  if p_audience = 'client' and not exists (
       select 1 from acc_push_subscriptions s join acc_clients c on c.client_user_id = s.user_id where c.id = p_client_id) then
    return;
  end if;
  if p_audience = 'user' and not exists (select 1 from acc_push_subscriptions where user_id = p_user_id) then
    return;
  end if;
  insert into acc_push_queue (audience, client_id, user_id, tab, title, body, url, tag)
  values (p_audience, p_client_id, p_user_id, p_tab, left(p_title, 120), left(p_body, 300), p_url, p_tag);
  -- Bangunkan pengirim (dijalankan pg_net setelah transaksi commit).
  begin
    perform net.http_post(
      url := 'https://ekzkxgpksqoyopzvaxsx.supabase.co/functions/v1/push-dispatch',
      body := '{}'::jsonb,
      headers := jsonb_build_object('Content-Type', 'application/json')
    );
  exception when others then
    null; -- antrean tetap diproses oleh cron cadangan
  end;
end;
$$;
revoke execute on function public.push_enqueue(text, uuid, uuid, text, text, text, text, text) from public, anon, authenticated;

-- Peran tim yang boleh menerima notifikasi untuk sebuah menu (mengikuti menuConfig).
create or replace function public.push_team_roles(p_tab text)
returns text[]
language sql immutable
as $$
  select case
    when p_tab in ('acc-contracts', 'acc-vendor-bills', 'acc-subscriptions', 'acc-bank', 'acc-payroll', 'acc-payroll-settings', 'acc-users')
      then array['owner', 'admin']
    when p_tab in ('acc-invoices', 'acc-quotations', 'acc-transaction', 'acc-expenses', 'acc-commissions', 'acc-time-logs')
      then array['owner', 'admin', 'staff']
    else array['owner', 'admin', 'staff', 'viewer']
  end;
$$;

-- Diambil oleh edge function: tandai terkirim + daftar perangkat penerima.
create or replace function public.push_claim(p_limit int default 25)
returns table (id bigint, title text, body text, url text, tag text, subs jsonb)
language sql security definer set search_path = public
as $$
  with c as (
    update acc_push_queue q set sent_at = now()
    where q.id in (
      select x.id from acc_push_queue x where x.sent_at is null order by x.id limit p_limit for update skip locked
    )
    returning q.*
  )
  select c.id, c.title, c.body, c.url, c.tag,
    coalesce((
      select jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth))
      from acc_push_subscriptions s
      where (c.audience = 'user' and s.user_id = c.user_id)
         or (c.audience = 'client' and s.user_id in (select cl.client_user_id from acc_clients cl where cl.id = c.client_id and cl.client_user_id is not null))
         or (c.audience = 'team' and exists (
              select 1 from profiles p
              where p.id = s.user_id
                and p.role = any (push_team_roles(c.tab))
                and (p.role = 'owner' or p.menu_access is null or c.tab is null or c.tab = any (p.menu_access))))
    ), '[]'::jsonb)
  from c
  order by c.id;
$$;
revoke execute on function public.push_claim(int) from public, anon, authenticated;
grant execute on function public.push_claim(int) to service_role;

-- Tombol "Kirim tes" di aplikasi.
create or replace function public.push_test()
returns boolean
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Harus login';
  end if;
  if not exists (select 1 from acc_push_subscriptions where user_id = auth.uid()) then
    return false;
  end if;
  perform push_enqueue('user', null, auth.uid(), null, 'Notifikasi aktif',
    'Notifikasi Bangsa Media Bali sudah aktif di perangkat ini.', null, 'push-test');
  return true;
end;
$$;

grant execute on function public.push_subscribe(text, text, text, text) to authenticated;
grant execute on function public.push_unsubscribe(text) to authenticated;
grant execute on function public.push_test() to authenticated;

-- ---------------------------------------------------------------------
-- Trigger pemicu notifikasi
-- ---------------------------------------------------------------------

-- Tim: semua notifikasi lonceng (perpanjangan aset, penawaran disetujui/revisi/ditandatangani, dll).
create or replace function public.push_on_admin_notification()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  perform push_enqueue('team', new.client_id, null, new.tab, new.title, new.body,
    '/admin' || case when new.tab is not null then '#' || new.tab else '' end, 'notif-' || new.id);
  return new;
end;
$$;
drop trigger if exists trg_push_admin_notification on public.acc_admin_notifications;
create trigger trg_push_admin_notification after insert on public.acc_admin_notifications
  for each row execute function public.push_on_admin_notification();

-- Tim: lead konsultasi baru dari website.
create or replace function public.push_on_lead()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  perform push_enqueue('team', null, null, 'analytics', 'Lead konsultasi baru',
    concat_ws(' · ', new.name, nullif(new.business_name, ''), nullif(array_to_string(new.services, ', '), '')),
    '/admin#analytics', 'lead-' || new.id);
  return new;
end;
$$;
drop trigger if exists trg_push_lead on public.consultation_leads;
create trigger trg_push_lead after insert on public.consultation_leads
  for each row execute function public.push_on_lead();

-- Tim & klien: pembayaran masuk.
create or replace function public.push_on_payment()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  v_inv record;
begin
  select i.invoice_number, i.client_id, i.public_token, c.company_name
    into v_inv
  from acc_invoices i left join acc_clients c on c.id = i.client_id
  where i.id = new.invoice_id;
  if not found then
    return new;
  end if;
  perform push_enqueue('team', v_inv.client_id, null, 'acc-invoices',
    'Pembayaran masuk ' || rupiah(new.amount_paid),
    concat_ws(' · ', v_inv.invoice_number, v_inv.company_name), '/admin#acc-invoices', 'pay-' || new.id);
  perform push_enqueue('client', v_inv.client_id, null, null,
    'Pembayaran Anda diterima',
    rupiah(new.amount_paid) || ' untuk invoice ' || v_inv.invoice_number || '. Terima kasih!',
    case when v_inv.public_token is not null then '/invoice/' || v_inv.public_token else '/portal' end, 'pay-' || new.id);
  return new;
end;
$$;
drop trigger if exists trg_push_payment on public.acc_payments;
create trigger trg_push_payment after insert on public.acc_payments
  for each row execute function public.push_on_payment();

-- Klien: invoice baru terbit; klien & tim: invoice jatuh tempo.
create or replace function public.push_on_invoice()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  v_company text;
  v_url text := case when new.public_token is not null then '/invoice/' || new.public_token else '/portal' end;
begin
  if new.status not in ('draft', 'cancelled', 'paid')
     and (tg_op = 'INSERT' or old.status = 'draft') then
    perform push_enqueue('client', new.client_id, null, null,
      'Invoice baru ' || new.invoice_number,
      'Total ' || rupiah(new.total_amount) || coalesce(', jatuh tempo ' || to_char(new.due_date, 'DD-MM-YYYY'), '') || '.',
      v_url, 'inv-' || new.id);
  elsif tg_op = 'UPDATE' and new.status = 'overdue' and old.status is distinct from 'overdue' then
    select company_name into v_company from acc_clients where id = new.client_id;
    perform push_enqueue('client', new.client_id, null, null,
      'Pengingat: invoice ' || new.invoice_number || ' jatuh tempo',
      'Sisa tagihan ' || rupiah(new.total_amount - coalesce(new.pph23_amount, 0) - coalesce(new.paid_amount, 0)) || '. Abaikan bila sudah membayar.',
      v_url, 'inv-due-' || new.id);
    perform push_enqueue('team', new.client_id, null, 'acc-invoices',
      'Invoice jatuh tempo: ' || new.invoice_number,
      concat_ws(' · ', v_company, rupiah(new.total_amount - coalesce(new.pph23_amount, 0) - coalesce(new.paid_amount, 0))),
      '/admin#acc-invoices', 'inv-due-' || new.id);
  end if;
  return new;
end;
$$;
drop trigger if exists trg_push_invoice on public.acc_invoices;
create trigger trg_push_invoice after insert or update on public.acc_invoices
  for each row execute function public.push_on_invoice();

-- Klien: penawaran baru dikirim.
create or replace function public.push_on_quotation()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if new.status = 'sent' and (tg_op = 'INSERT' or old.status = 'draft') then
    perform push_enqueue('client', new.client_id, null, null,
      'Penawaran baru dari Bangsa Media Bali',
      coalesce(nullif(new.doc_title, ''), new.title) || ' (' || new.quote_number || ')',
      '/penawaran/' || new.public_token, 'quote-' || new.id);
  end if;
  return new;
end;
$$;
drop trigger if exists trg_push_quotation on public.acc_quotations;
create trigger trg_push_quotation after insert or update on public.acc_quotations
  for each row execute function public.push_on_quotation();

-- Klien: kontrak menunggu tanda tangan.
create or replace function public.push_on_contract()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if new.status = 'sent' and (tg_op = 'INSERT' or old.status is distinct from 'sent') then
    perform push_enqueue('client', new.client_id, null, null,
      'Kontrak menunggu tanda tangan', new.title, '/portal', 'contract-' || new.id);
  end if;
  return new;
end;
$$;
drop trigger if exists trg_push_contract on public.acc_contracts;
create trigger trg_push_contract after insert or update on public.acc_contracts
  for each row execute function public.push_on_contract();

revoke execute on function public.push_on_admin_notification(), public.push_on_lead(), public.push_on_payment(),
  public.push_on_invoice(), public.push_on_quotation(), public.push_on_contract() from public, anon, authenticated;

-- Cadangan: proses antrean yang tertinggal & bersihkan riwayat lama.
select cron.unschedule('push-dispatch-retry') where exists (select 1 from cron.job where jobname = 'push-dispatch-retry');
select cron.schedule('push-dispatch-retry', '*/10 * * * *', $cron$
  delete from public.acc_push_queue where created_at < now() - interval '30 days';
  select net.http_post(
    url := 'https://ekzkxgpksqoyopzvaxsx.supabase.co/functions/v1/push-dispatch',
    body := '{}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json')
  ) where exists (select 1 from public.acc_push_queue where sent_at is null);
$cron$);
