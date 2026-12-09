alter table public.lives
  add column if not exists simulation_state jsonb not null default '{}'::jsonb;

comment on column public.lives.simulation_state is
  'Complete LIFEVERSE simulation snapshot, including needs, skills, finances, relationships, actions and pending events.';
