DELETE FROM verifications;
DELETE FROM verifier_candidates;
DELETE FROM verifiers;
DELETE FROM alerts WHERE kind='verifier';
DELETE FROM meta WHERE key IN ('verif_run','verif_watch_push');
