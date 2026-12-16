-- Preferencia de período operativo por comercio. Los registros conservan sus fechas reales.
alter table public.user_settings
  add column if not exists work_period_mode text not null default 'weekly';

alter table public.user_settings
  drop constraint if exists user_settings_work_period_mode_check;

alter table public.user_settings
  add constraint user_settings_work_period_mode_check
  check (work_period_mode in ('weekly','biweekly','monthly'));

comment on column public.user_settings.work_period_mode is
  'Período operativo compartido por Ventas y Entregas: weekly, biweekly o monthly. No modifica fechas ni registros históricos.';
