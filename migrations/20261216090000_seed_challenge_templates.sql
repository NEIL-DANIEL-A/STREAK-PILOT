-- user_challenges.template_id references challenge_templates, so the built-in
-- templates must exist in every environment, not only where seed.sql was run.
insert into public.challenge_templates (
  id, name, description, category, source_url, version, verification_status, last_verified_at, is_public
) values
  ('tpl-aws-builder-student-rewards', 'AWS Builder Center Student Rewards',
   'All 21 Builder Center badges with the 7, 14 and 21 badge rewards.',
   'Community & Cloud', 'https://builder.aws.com/faq#badges', '2026.12',
   'requires_user_verification', '2026-12-16', true),
  ('tpl-100-days-of-code', '100 Days of Code',
   'Code for at least 1 hour every day for 100 consecutive days.',
   'Coding Challenge', 'https://www.100daysofcode.com/', '1.0', 'verified', '2026-12-15', true),
  ('tpl-aws-cert-prep', 'AWS Certification 30-Day Sprint',
   'Structured daily study and weekly practice exam cadence for AWS certification.',
   'Certification', 'https://aws.amazon.com/certification/', '1.0', 'verified', '2026-12-15', true)
on conflict (id) do update set
  name = excluded.name,
  description = excluded.description,
  source_url = excluded.source_url,
  version = excluded.version,
  verification_status = excluded.verification_status,
  last_verified_at = excluded.last_verified_at;
