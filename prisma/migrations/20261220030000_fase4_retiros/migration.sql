-- Fase 4 SACCA: retiros de haberes parcial y total (liquidación).
-- No toca tablas legacy. Nombres auditados contra los @map del schema:
-- User, SavingsLedger y ConfiguracionSistema no tienen @@map (nombre del
-- modelo); loan_payments y withdrawals sí. Todas las columnas nuevas van
-- con su nombre real en BD (snake_case según @map).

-- Configuración de retiros (defaults aprobados: tope 100% del disponible,
-- frecuencia 6 meses, antigüedad mínima 6 meses).
ALTER TABLE `ConfiguracionSistema`
  ADD COLUMN `retiro_parcial_tope_porcentaje` DECIMAL(5, 2) NOT NULL DEFAULT 100,
  ADD COLUMN `retiro_frecuencia_meses` INTEGER NOT NULL DEFAULT 6,
  ADD COLUMN `retiro_antiguedad_meses` INTEGER NOT NULL DEFAULT 6;

-- Retiros
CREATE TABLE `withdrawals` (
    `id` VARCHAR(191) NOT NULL,
    `member_id` VARCHAR(191) NOT NULL,
    `type` VARCHAR(191) NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'PENDING',
    `amount_ves` DECIMAL(18, 4) NOT NULL,
    `haberes_total_ves` DECIMAL(18, 4) NULL,
    `debt_ves` DECIMAL(18, 4) NULL,
    `reason` VARCHAR(191) NULL,
    `requested_by_id` VARCHAR(191) NULL,
    `requested_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `approved_by_id` VARCHAR(191) NULL,
    `approved_at` DATETIME(3) NULL,
    `rejected_by_id` VARCHAR(191) NULL,
    `rejection_reason` VARCHAR(191) NULL,
    `cancelled_by_id` VARCHAR(191) NULL,
    `cancelled_at` DATETIME(3) NULL,
    `payment_reference` VARCHAR(191) NULL,
    `payment_method` VARCHAR(191) NULL,
    `bank_reference` VARCHAR(191) NULL,
    `paid_by_id` VARCHAR(191) NULL,
    `paid_at` DATETIME(3) NULL,
    `bucket_allocations` JSON NULL,
    `loan_crossings` JSON NULL,
    `reversed_by_id` VARCHAR(191) NULL,
    `reversed_at` DATETIME(3) NULL,
    `reversal_reason` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `withdrawals_payment_reference_key`(`payment_reference`),
    INDEX `idx_withdrawal_member_status`(`member_id`, `status`),
    INDEX `idx_withdrawal_status`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Ledger: retiro origen y cubeta descontada por asiento.
ALTER TABLE `SavingsLedger`
  ADD COLUMN `withdrawal_id` VARCHAR(191) NULL,
  ADD COLUMN `haberes_bucket` VARCHAR(191) NULL;
CREATE INDEX `idx_ledger_withdrawal` ON `SavingsLedger`(`withdrawal_id`);

-- Pagos de préstamo: cruce originado por liquidación total.
ALTER TABLE `loan_payments`
  ADD COLUMN `withdrawal_id` VARCHAR(191) NULL;
CREATE INDEX `idx_loan_payment_withdrawal` ON `loan_payments`(`withdrawal_id`);

-- FKs
ALTER TABLE `withdrawals`
  ADD CONSTRAINT `withdrawals_member_id_fkey` FOREIGN KEY (`member_id`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `withdrawals_requested_by_id_fkey` FOREIGN KEY (`requested_by_id`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `withdrawals_approved_by_id_fkey` FOREIGN KEY (`approved_by_id`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `withdrawals_paid_by_id_fkey` FOREIGN KEY (`paid_by_id`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `withdrawals_reversed_by_id_fkey` FOREIGN KEY (`reversed_by_id`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `SavingsLedger`
  ADD CONSTRAINT `SavingsLedger_withdrawal_id_fkey` FOREIGN KEY (`withdrawal_id`) REFERENCES `withdrawals`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `loan_payments`
  ADD CONSTRAINT `loan_payments_withdrawal_id_fkey` FOREIGN KEY (`withdrawal_id`) REFERENCES `withdrawals`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
