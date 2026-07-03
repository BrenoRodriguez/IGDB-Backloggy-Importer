/*
  Warnings:

  - You are about to drop the `CollectionSnapshot` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `CompanySnapshot` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `FranchiseSnapshot` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `GameLocalizationSnapshot` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `GameRelationSnapshot` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `GameSnapshot` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `_FranchiseSnapshotToGameSnapshot` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "CompanyGameRelation" DROP CONSTRAINT "CompanyGameRelation_companyId_fkey";

-- DropForeignKey
ALTER TABLE "CompanyGameRelation" DROP CONSTRAINT "CompanyGameRelation_gameId_fkey";

-- DropForeignKey
ALTER TABLE "CompanySnapshot" DROP CONSTRAINT "CompanySnapshot_parentId_fkey";

-- DropForeignKey
ALTER TABLE "GameLocalizationSnapshot" DROP CONSTRAINT "GameLocalizationSnapshot_gameId_fkey";

-- DropForeignKey
ALTER TABLE "GameRelationSnapshot" DROP CONSTRAINT "GameRelationSnapshot_baseGameId_fkey";

-- DropForeignKey
ALTER TABLE "GameRelationSnapshot" DROP CONSTRAINT "GameRelationSnapshot_relatedGameId_fkey";

-- DropForeignKey
ALTER TABLE "GameSnapshot" DROP CONSTRAINT "GameSnapshot_collectionId_fkey";

-- DropForeignKey
ALTER TABLE "_FranchiseSnapshotToGameSnapshot" DROP CONSTRAINT "_FranchiseSnapshotToGameSnapshot_A_fkey";

-- DropForeignKey
ALTER TABLE "_FranchiseSnapshotToGameSnapshot" DROP CONSTRAINT "_FranchiseSnapshotToGameSnapshot_B_fkey";

-- DropTable
DROP TABLE "CollectionSnapshot";

-- DropTable
DROP TABLE "CompanySnapshot";

-- DropTable
DROP TABLE "FranchiseSnapshot";

-- DropTable
DROP TABLE "GameLocalizationSnapshot";

-- DropTable
DROP TABLE "GameRelationSnapshot";

-- DropTable
DROP TABLE "GameSnapshot";

-- DropTable
DROP TABLE "_FranchiseSnapshotToGameSnapshot";

-- CreateTable
CREATE TABLE "Franchise" (
    "id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Franchise_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Collection" (
    "id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,

    CONSTRAINT "Collection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Company" (
    "id" INTEGER NOT NULL,
    "parentId" INTEGER,
    "country" TEXT,
    "description" TEXT,
    "name" TEXT NOT NULL,
    "foundingDate" TIMESTAMP(3),
    "url" TEXT,
    "status" TEXT,
    "logoUrl" TEXT,

    CONSTRAINT "Company_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GameLocalization" (
    "id" INTEGER NOT NULL,
    "gameId" INTEGER NOT NULL,
    "type" "LocalizationType" NOT NULL,
    "language" TEXT NOT NULL,

    CONSTRAINT "GameLocalization_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Game" (
    "id" INTEGER NOT NULL,
    "collectionId" INTEGER,
    "name" TEXT NOT NULL,
    "igdbUrl" TEXT NOT NULL,
    "cover" TEXT,
    "storyline" TEXT,
    "summary" TEXT,
    "themes" TEXT[],
    "genres" TEXT[],
    "releaseDate" TIMESTAMP(3),
    "gameEngine" TEXT,
    "gameModes" TEXT[],
    "gameStatus" TEXT NOT NULL,
    "gameType" TEXT NOT NULL,
    "platforms" TEXT[],

    CONSTRAINT "Game_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GameRelation" (
    "id" SERIAL NOT NULL,
    "baseGameId" INTEGER NOT NULL,
    "relatedGameId" INTEGER NOT NULL,
    "type" "GameRelationType" NOT NULL,

    CONSTRAINT "GameRelation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_FranchiseToGame" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL,

    CONSTRAINT "_FranchiseToGame_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "_FranchiseToGame_B_index" ON "_FranchiseToGame"("B");

-- AddForeignKey
ALTER TABLE "Company" ADD CONSTRAINT "Company_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyGameRelation" ADD CONSTRAINT "CompanyGameRelation_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyGameRelation" ADD CONSTRAINT "CompanyGameRelation_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GameLocalization" ADD CONSTRAINT "GameLocalization_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Game" ADD CONSTRAINT "Game_collectionId_fkey" FOREIGN KEY ("collectionId") REFERENCES "Collection"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GameRelation" ADD CONSTRAINT "GameRelation_baseGameId_fkey" FOREIGN KEY ("baseGameId") REFERENCES "Game"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GameRelation" ADD CONSTRAINT "GameRelation_relatedGameId_fkey" FOREIGN KEY ("relatedGameId") REFERENCES "Game"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_FranchiseToGame" ADD CONSTRAINT "_FranchiseToGame_A_fkey" FOREIGN KEY ("A") REFERENCES "Franchise"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_FranchiseToGame" ADD CONSTRAINT "_FranchiseToGame_B_fkey" FOREIGN KEY ("B") REFERENCES "Game"("id") ON DELETE CASCADE ON UPDATE CASCADE;
