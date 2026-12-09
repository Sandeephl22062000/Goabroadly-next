/*
  Warnings:

  - You are about to drop the column `ogImageId` on the `Service` table. All the data in the column will be lost.
  - You are about to drop the column `seoDescription` on the `Service` table. All the data in the column will be lost.
  - You are about to drop the column `seoTitle` on the `Service` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "Service" DROP CONSTRAINT "Service_ogImageId_fkey";

-- AlterTable
ALTER TABLE "Service" DROP COLUMN "ogImageId",
DROP COLUMN "seoDescription",
DROP COLUMN "seoTitle";
