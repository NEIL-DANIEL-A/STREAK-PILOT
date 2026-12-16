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
)
on conflict (id) do nothing;
