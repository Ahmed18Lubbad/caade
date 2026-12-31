alter table public.messages
  add column if not exists subject text not null default '';

alter table public.messages
  drop constraint if exists messages_subject_length;

alter table public.messages
  add constraint messages_subject_length
  check (char_length(btrim(subject)) <= 160);
