/*
  Warnings:

  - You are about to drop the column `expiresAt` on the `ApiToken` table. All the data in the column will be lost.
  - You are about to drop the column `foundingDate` on the `Company` table. All the data in the column will be lost.
  - You are about to drop the column `logoUrl` on the `Company` table. All the data in the column will be lost.
  - You are about to drop the column `companyId` on the `CompanyGameRelation` table. All the data in the column will be lost.
  - You are about to drop the column `gameId` on the `CompanyGameRelation` table. All the data in the column will be lost.
  - You are about to drop the column `collectionId` on the `Game` table. All the data in the column will be lost.
  - You are about to drop the column `gameModes` on the `Game` table. All the data in the column will be lost.
  - You are about to drop the column `gameStatus` on the `Game` table. All the data in the column will be lost.
  - You are about to drop the column `gameType` on the `Game` table. All the data in the column will be lost.
  - You are about to drop the column `igdbUrl` on the `Game` table. All the data in the column will be lost.
  - You are about to drop the column `releaseDate` on the `Game` table. All the data in the column will be lost.
  - You are about to drop the column `gameId` on the `GameLocalization` table. All the data in the column will be lost.
  - You are about to drop the column `baseGameId` on the `GameRelation` table. All the data in the column will be lost.
  - You are about to drop the column `relatedGameId` on the `GameRelation` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[company_id,game_id,type]` on the table `CompanyGameRelation` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `expires_at` to the `ApiToken` table without a default value. This is not possible if the table is not empty.
  - Added the required column `company_id` to the `CompanyGameRelation` table without a default value. This is not possible if the table is not empty.
  - Added the required column `game_id` to the `CompanyGameRelation` table without a default value. This is not possible if the table is not empty.
  - Added the required column `game_status` to the `Game` table without a default value. This is not possible if the table is not empty.
  - Added the required column `game_type` to the `Game` table without a default value. This is not possible if the table is not empty.
  - Added the required column `igdb_url` to the `Game` table without a default value. This is not possible if the table is not empty.
  - Added the required column `game_id` to the `GameLocalization` table without a default value. This is not possible if the table is not empty.
  - Added the required column `base_game_id` to the `GameRelation` table without a default value. This is not possible if the table is not empty.
  - Added the required column `related_game_id` to the `GameRelation` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "CompanyGameRelation" DROP CONSTRAINT "CompanyGameRelation_companyId_fkey";

-- DropForeignKey
ALTER TABLE "CompanyGameRelation" DROP CONSTRAINT "CompanyGameRelation_gameId_fkey";

-- DropForeignKey
ALTER TABLE "Game" DROP CONSTRAINT "Game_collectionId_fkey";

-- DropForeignKey
ALTER TABLE "GameLocalization" DROP CONSTRAINT "GameLocalization_gameId_fkey";

-- DropForeignKey
ALTER TABLE "GameRelation" DROP CONSTRAINT "GameRelation_baseGameId_fkey";

-- DropForeignKey
ALTER TABLE "GameRelation" DROP CONSTRAINT "GameRelation_relatedGameId_fkey";

-- DropIndex
DROP INDEX "CompanyGameRelation_companyId_gameId_type_key";

-- AlterTable
ALTER TABLE "ApiToken" DROP COLUMN "expiresAt",
ADD COLUMN     "expires_at" TIMESTAMP(3) NOT NULL;

-- AlterTable
ALTER TABLE "Company" DROP COLUMN "foundingDate",
DROP COLUMN "logoUrl",
ADD COLUMN     "founding_date" TIMESTAMP(3),
ADD COLUMN     "logo_url" TEXT;

-- AlterTable
ALTER TABLE "CompanyGameRelation" DROP COLUMN "companyId",
DROP COLUMN "gameId",
ADD COLUMN     "company_id" INTEGER NOT NULL,
ADD COLUMN     "game_id" INTEGER NOT NULL;

-- AlterTable
ALTER TABLE "Game" DROP COLUMN "collectionId",
DROP COLUMN "gameModes",
DROP COLUMN "gameStatus",
DROP COLUMN "gameType",
DROP COLUMN "igdbUrl",
DROP COLUMN "releaseDate",
ADD COLUMN     "collection_id" INTEGER,
ADD COLUMN     "game_modes" TEXT[],
ADD COLUMN     "game_status" TEXT NOT NULL,
ADD COLUMN     "game_type" TEXT NOT NULL,
ADD COLUMN     "igdb_url" TEXT NOT NULL,
ADD COLUMN     "release_date" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "GameLocalization" DROP COLUMN "gameId",
ADD COLUMN     "game_id" INTEGER NOT NULL;

-- AlterTable
ALTER TABLE "GameRelation" DROP COLUMN "baseGameId",
DROP COLUMN "relatedGameId",
ADD COLUMN     "base_game_id" INTEGER NOT NULL,
ADD COLUMN     "related_game_id" INTEGER NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "CompanyGameRelation_company_id_game_id_type_key" ON "CompanyGameRelation"("company_id", "game_id", "type");

-- AddForeignKey
ALTER TABLE "CompanyGameRelation" ADD CONSTRAINT "CompanyGameRelation_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyGameRelation" ADD CONSTRAINT "CompanyGameRelation_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "Game"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GameLocalization" ADD CONSTRAINT "GameLocalization_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "Game"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Game" ADD CONSTRAINT "Game_collection_id_fkey" FOREIGN KEY ("collection_id") REFERENCES "Collection"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GameRelation" ADD CONSTRAINT "GameRelation_base_game_id_fkey" FOREIGN KEY ("base_game_id") REFERENCES "Game"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GameRelation" ADD CONSTRAINT "GameRelation_related_game_id_fkey" FOREIGN KEY ("related_game_id") REFERENCES "Game"("id") ON DELETE CASCADE ON UPDATE CASCADE;
