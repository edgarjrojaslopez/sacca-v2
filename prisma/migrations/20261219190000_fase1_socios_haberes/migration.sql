-- Fase 1 SACCA: socios + aportes/haberes con ledger inmutable.
-- No toca tablas legacy (Socio/Aporte/Prestamo). Aplica sobre la BD de Fase 0.

-- Corrección de datos demo heredados: el seed demo viejo guardaba el id del
-- socio en accountId en vez del id de la cuenta de haberes.
UPDATE `SavingsLedger` l
JOIN `SavingsAccount` a ON a.`memberId` = l.`accountId`
LEFT JOIN `SavingsAccount` a2 ON a2.`id` = l.`accountId`
SET l.`accountId` = a.`id`
WHERE a2.`id` IS NULL;

-- Datos del socio
ALTER TABLE `User`
  ADD COLUMN `employer` VARCHAR(191) NULL,
  ADD COLUMN `job_title` VARCHAR(191) NULL,
  ADD COLUMN `beneficiaries` JSON NULL,
  ADD COLUMN `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3);

-- Ledger: autor, reverso enlazado e idempotencia por referencia
ALTER TABLE `SavingsLedger`
  ADD COLUMN `created_by_id` VARCHAR(191) NULL,
  ADD COLUMN `is_reversal` BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN `reversal_of_id` VARCHAR(191) NULL,
  ADD COLUMN `reversal_reason` VARCHAR(191) NULL;

CREATE UNIQUE INDEX `SavingsLedger_reversal_of_id_key` ON `SavingsLedger`(`reversal_of_id`);
CREATE UNIQUE INDEX `uk_ledger_account_reference` ON `SavingsLedger`(`accountId`, `referenceCode`);
CREATE INDEX `idx_ledger_account_date` ON `SavingsLedger`(`accountId`, `transaction_date`);

ALTER TABLE `SavingsAccount`
  ADD CONSTRAINT `SavingsAccount_memberId_fkey`
  FOREIGN KEY (`memberId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `SavingsLedger`
  ADD CONSTRAINT `SavingsLedger_accountId_fkey`
  FOREIGN KEY (`accountId`) REFERENCES `SavingsAccount`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `SavingsLedger`
  ADD CONSTRAINT `SavingsLedger_created_by_id_fkey`
  FOREIGN KEY (`created_by_id`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `SavingsLedger`
  ADD CONSTRAINT `SavingsLedger_reversal_of_id_fkey`
  FOREIGN KEY (`reversal_of_id`) REFERENCES `SavingsLedger`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
