/*
  Warnings:

  - A unique constraint covering the columns `[Usuario,Modulo]` on the table `permisologia` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[memberId]` on the table `SavingsAccount` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX `permisologia_Usuario_Modulo_key` ON `permisologia`(`Usuario`, `Modulo`);

-- CreateIndex
CREATE UNIQUE INDEX `SavingsAccount_memberId_key` ON `SavingsAccount`(`memberId`);
