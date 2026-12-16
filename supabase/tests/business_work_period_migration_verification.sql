do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='user_settings' and column_name='work_period_mode'
  ) then
    raise exception 'work_period_mode column is missing';
  end if;
  if not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='user_settings' and column_name='pending_work_period_mode'
  ) then
    raise exception 'pending_work_period_mode column is missing';
  end if;
  if not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='user_settings' and column_name='work_period_mode_effective_on'
  ) then
    raise exception 'work_period_mode_effective_on column is missing';
  end if;
  if not exists (
    select 1 from pg_constraint
    where conrelid='public.user_settings'::regclass
      and conname='user_settings_work_period_mode_check'
  ) then
    raise exception 'work_period_mode validation constraint is missing';
  end if;
end $$;

select 'Business work period migration: OK' as result;
