-- The app tracks Builder Center badges only. Hide the other built-in templates
-- rather than deleting them, so challenges created from them keep their link.
update public.challenge_templates
set is_public = false
where id in ('tpl-100-days-of-code', 'tpl-aws-cert-prep');
