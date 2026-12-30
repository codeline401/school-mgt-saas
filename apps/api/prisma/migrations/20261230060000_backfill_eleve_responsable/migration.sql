-- Renseigne Eleve.responsableId à partir des affiliations existantes (même école).
-- Les valeurs déjà définies sont conservées ; l'affiliation la plus ancienne l'emporte.
UPDATE "Eleve" e
SET "responsableId" = (
    SELECT re."responsableId"
    FROM "ResponsableEleve" re
    JOIN "Parent" p ON p."id" = re."responsableId"
    WHERE re."eleveId" = e."id" AND p."schoolId" = e."schoolId"
    ORDER BY re."createdAt", re."id"
    LIMIT 1
)
WHERE e."responsableId" IS NULL
  AND EXISTS (
    SELECT 1
    FROM "ResponsableEleve" re
    JOIN "Parent" p ON p."id" = re."responsableId"
    WHERE re."eleveId" = e."id" AND p."schoolId" = e."schoolId"
  );
