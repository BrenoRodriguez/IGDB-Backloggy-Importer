/*
  Warnings:

  - You are about to drop the column `collection_id` on the `Game` table. All the data in the column will be lost.
  - You are about to drop the column `gameEngine` on the `Game` table. All the data in the column will be lost.
  - You are about to drop the column `game_modes` on the `Game` table. All the data in the column will be lost.
  - You are about to drop the column `game_status` on the `Game` table. All the data in the column will be lost.
  - You are about to drop the column `game_type` on the `Game` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "GameType" AS ENUM ('MAIN_GAME', 'DLC', 'EXPANSION', 'BUNDLE', 'STANDALONE_EXPANSION', 'MOD', 'EPISODE', 'SEASON', 'REMAKE', 'REMASTER', 'EXPANDED_GAME', 'PORT', 'FORK', 'PACK_ADDON', 'UPDATE');

-- CreateEnum
CREATE TYPE "GameStatus" AS ENUM ('RELEASED', 'ALPHA', 'BETA', 'EARLY_ACCESS', 'OFFLINE', 'CANCELLED', 'RUMORED', 'DELISTED');

-- CreateEnum
CREATE TYPE "GameModes" AS ENUM ('MULTIPLAYER', 'SINGLE_PLAYER', 'COOPERATIVE', 'SPLIT_SCREEN', 'MMO', 'BATTLE_ROYALE');

-- DropForeignKey
ALTER TABLE "Game" DROP CONSTRAINT "Game_collection_id_fkey";

-- AlterTable
ALTER TABLE "Game" DROP COLUMN "collection_id",
DROP COLUMN "gameEngine",
DROP COLUMN "game_modes",
DROP COLUMN "game_status",
DROP COLUMN "game_type",
ADD COLUMN     "engine" TEXT,
ADD COLUMN     "modes" "GameModes"[],
ADD COLUMN     "status" "GameStatus",
ADD COLUMN     "type" "GameType";

-- CreateTable
CREATE TABLE "_gameCollection" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL,

    CONSTRAINT "_gameCollection_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "_gameCollection_B_index" ON "_gameCollection"("B");

-- AddForeignKey
ALTER TABLE "_gameCollection" ADD CONSTRAINT "_gameCollection_A_fkey" FOREIGN KEY ("A") REFERENCES "Collection"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_gameCollection" ADD CONSTRAINT "_gameCollection_B_fkey" FOREIGN KEY ("B") REFERENCES "Game"("id") ON DELETE CASCADE ON UPDATE CASCADE;
