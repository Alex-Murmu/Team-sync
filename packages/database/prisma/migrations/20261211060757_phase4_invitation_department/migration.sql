-- AlterTable
ALTER TABLE "invitations" ADD COLUMN     "department_id" UUID;

-- CreateIndex
CREATE INDEX "invitations_department_id_idx" ON "invitations"("department_id");

-- AddForeignKey
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE SET NULL ON UPDATE CASCADE;
