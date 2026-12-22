-- Run once in the Neon SQL Editor: Social and Training are portfolios, not teams. Safe to run twice.
UPDATE people SET portfolios = CASE WHEN portfolios = '' THEN 'Social' ELSE portfolios || ', Social' END WHERE teams LIKE '%Social%' AND portfolios NOT LIKE '%Social%';
UPDATE people SET portfolios = CASE WHEN portfolios = '' THEN 'Training' ELSE portfolios || ', Training' END WHERE teams LIKE '%Training%' AND portfolios NOT LIKE '%Training%';
UPDATE people SET teams = regexp_replace(regexp_replace(teams, '(^|, )(Social|Training)(?=(, |$))', '', 'g'), '^, ', '');
DELETE FROM options WHERE kind = 'team' AND value IN ('Social', 'Training');
