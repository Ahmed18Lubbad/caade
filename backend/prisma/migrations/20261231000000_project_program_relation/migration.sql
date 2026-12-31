ALTER TABLE "Project" ADD COLUMN "programId" TEXT;

CREATE INDEX "Project_programId_idx" ON "Project"("programId");

ALTER TABLE "Project"
ADD CONSTRAINT "Project_programId_fkey"
FOREIGN KEY ("programId") REFERENCES "Program"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
