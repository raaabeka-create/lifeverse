alter table public.lives
  add column if not exists age_group text,
  add column if not exists birth_profile jsonb;

comment on column public.lives.age_group is 'Selected LIFEVERSE starting age group.';
comment on column public.lives.birth_profile is 'Permanent five-die birth roll results for Early Childhood lives.';
