-- Permite fijar Prendas en cualquiera de los cuatro accesos personalizables.
-- Mantiene el botón + central fuera de los slots y evita accesos duplicados.
alter table public.user_settings
  drop constraint if exists user_settings_navigation_slots_valid;

alter table public.user_settings
  add constraint user_settings_navigation_slots_valid
  check (
    case
      when jsonb_typeof(navigation_slots) = 'array'
      then jsonb_array_length(navigation_slots) = 4
        and navigation_slots <@ '["dashboard","sales","deliveries","notes","catalog","ranking"]'::jsonb
        and (navigation_slots->>0) <> (navigation_slots->>1)
        and (navigation_slots->>0) <> (navigation_slots->>2)
        and (navigation_slots->>0) <> (navigation_slots->>3)
        and (navigation_slots->>1) <> (navigation_slots->>2)
        and (navigation_slots->>1) <> (navigation_slots->>3)
        and (navigation_slots->>2) <> (navigation_slots->>3)
      else false
    end
  );
