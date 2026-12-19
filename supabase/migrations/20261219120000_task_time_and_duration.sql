-- Optional time of day and length for tasks, used by the Today timeline.
-- Both columns are nullable: existing tasks stay as "no time".
alter table public.tasks
  add column scheduled_time time without time zone,
  add column duration_minutes integer
    constraint tasks_duration_minutes_range check (duration_minutes between 1 and 1440);

comment on column public.tasks.scheduled_time is 'Local time of day. Null means the task has no time.';
comment on column public.tasks.duration_minutes is 'Planned length in minutes. Null means unknown.';
