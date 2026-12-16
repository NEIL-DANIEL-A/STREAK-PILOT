-- The two "checkmark" badges are Poll Participant and Poll Regular. Update the
-- rules already saved for users; earned badges stay earned.
update public.achievements set
  title = 'Poll Participant',
  description = 'Vote in a featured poll on Builder Center.',
  required_activity = 'poll_vote',
  rule_configuration = rule_configuration || '{"verificationStatus": "verified"}'::jsonb
where rule_configuration->>'badgeId' = 'check-single';

update public.achievements set
  title = 'Poll Regular',
  description = 'Vote in a featured poll at least once a week for 4 weeks in a row.',
  rule_type = 'CONSECUTIVE_WEEKLY',
  frequency = 'weekly',
  required_activity = 'poll_vote',
  target_value = 4,
  rule_configuration = rule_configuration || '{"requiredConsecutivePeriods": 4, "reminderConfig": {"enabled": true, "advanceHours": 24}, "verificationStatus": "verified"}'::jsonb
where rule_configuration->>'badgeId' = 'check-double';
