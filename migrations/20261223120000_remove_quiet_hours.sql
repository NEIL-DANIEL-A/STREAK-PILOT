-- Quiet hours were removed from the app; nothing reads or writes these any more.
alter table public.reminder_preferences drop column quiet_hours;

alter table public.notification_logs drop constraint notification_logs_delivery_status_check;
alter table public.notification_logs add constraint notification_logs_delivery_status_check
  check (delivery_status in ('pending', 'sent', 'failed'));
