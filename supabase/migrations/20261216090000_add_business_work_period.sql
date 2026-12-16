-- Preferencia de período operativo por comercio. Los registros conservan sus fechas reales.
alter table public.user_settings
  add column if not exists work_period_mode text not null default 'weekly',
  add column if not exists pending_work_period_mode text null,
  add column if not exists work_period_mode_effective_on date null;

alter table public.user_settings
  drop constraint if exists user_settings_work_period_mode_check;

alter table public.user_settings
  add constraint user_settings_work_period_mode_check
  check (work_period_mode in ('weekly','biweekly','monthly'));

alter table public.user_settings
  drop constraint if exists user_settings_pending_work_period_mode_check;

alter table public.user_settings
  add constraint user_settings_pending_work_period_mode_check
  check (pending_work_period_mode is null or pending_work_period_mode in ('weekly','biweekly','monthly'));

alter table public.user_settings
  drop constraint if exists user_settings_pending_work_period_schedule_check;

alter table public.user_settings
  add constraint user_settings_pending_work_period_schedule_check
  check (
    (pending_work_period_mode is null and work_period_mode_effective_on is null)
    or (pending_work_period_mode is not null and work_period_mode_effective_on is not null)
  );

comment on column public.user_settings.work_period_mode is
  'Período operativo activo compartido por Ventas y Entregas: weekly, biweekly o monthly. No modifica fechas ni registros históricos.';
comment on column public.user_settings.pending_work_period_mode is
  'Próximo período operativo elegido por el comercio. Se activa en su siguiente límite de período.';
comment on column public.user_settings.work_period_mode_effective_on is
  'Fecha local en que se activa pending_work_period_mode.';

comment on column public.sales.semana_asignada is
  'Fecha de inicio del período operativo asignado manualmente. NULL significa derivar el período de fecha. No reemplaza la fecha real de venta.';
