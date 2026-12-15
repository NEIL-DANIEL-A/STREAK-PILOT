-- Seed public challenge templates
insert into public.challenge_templates (
  id, name, description, category, source_url, version, verification_status, last_verified_at, is_public
) values (
  'tpl-aws-builder-student-rewards',
  'AWS Builder Center Student Rewards',
  'Configurable tracker for AWS Builder Center student community activities, daily engagement streaks, weekly polls, and reading milestones. Verify exact badge criteria on AWS Builder Center.',
  'Community & Cloud',
  'https://community.aws/',
  '2026.1-configurable',
  'requires_user_verification',
  '2026-12-15',
  true
), (
  'tpl-100-days-of-code',
  '100 Days of Code',
  'Code for at least 1 hour every day for 100 consecutive days in your local timezone.',
  'Coding Challenge',
  'https://www.100daysofcode.com/',
  '1.0',
  'verified',
  '2026-12-15',
  true
), (
  'tpl-aws-cert-prep',
  'AWS Certification 30-Day Sprint',
  'Structured daily study and weekly practice exam cadence for AWS certification.',
  'Certification',
  'https://aws.amazon.com/certification/',
  '1.0',
  'verified',
  '2026-12-15',
  true
)
on conflict (id) do nothing;
