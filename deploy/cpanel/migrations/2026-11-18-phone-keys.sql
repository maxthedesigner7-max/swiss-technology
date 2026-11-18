-- 2026-11-18: Mobile numbers typed with the international prefix (00971 50 …) now match the same
-- customer as +971 50 … and 050 … (src/lib/customers.ts phoneKey). Customers saved before this
-- change kept a key starting with 0 (0971501234567 instead of 501234567), so sign-in with their
-- mobile number, order linking and Track order didn't find them by phone.
-- Recomputes the key the way the app now does, only for numbers that start with 00.
-- Data only, no schema change. Safe to run more than once. Run with psql before or right after
-- the restart; until it runs, those few customers can still sign in with their email.
BEGIN;

-- How many rows will change (for the deploy notes).
SELECT count(*) AS customers_to_fix
FROM "Customer"
WHERE regexp_replace("phone", '\D', '', 'g') LIKE '00%';

UPDATE "Customer"
SET "phoneKey" = regexp_replace(
      regexp_replace(
        regexp_replace(regexp_replace("phone", '\D', '', 'g'), '^00', ''),
        '^971', ''),
      '^0', '')
WHERE regexp_replace("phone", '\D', '', 'g') LIKE '00%';

COMMIT;
