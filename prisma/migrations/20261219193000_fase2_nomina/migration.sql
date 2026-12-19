-- Fase 2: lote de nómina de aportes (CSV) sobre el ledger inmutable.
CREATE TABLE `payroll_batches` (
    `id` VARCHAR(191) NOT NULL,
    `period` VARCHAR(191) NOT NULL,
    `accreditation_date` DATETIME(3) NOT NULL,
    `employer_reference` VARCHAR(191) NULL,
    `file_name` VARCHAR(191) NULL,
    `file_hash` VARCHAR(191) NOT NULL,
    `total_member_ves` DECIMAL(18, 4) NOT NULL DEFAULT 0,
    `total_employer_ves` DECIMAL(18, 4) NOT NULL DEFAULT 0,
    `total_voluntary_ves` DECIMAL(18, 4) NOT NULL DEFAULT 0,
    `total_grand_ves` DECIMAL(18, 4) NOT NULL DEFAULT 0,
    `declared_total_ves` DECIMAL(18, 4) NULL,
    `row_count` INTEGER NOT NULL DEFAULT 0,
    `movement_count` INTEGER NOT NULL DEFAULT 0,
    `status` VARCHAR(191) NOT NULL DEFAULT 'CONFIRMED',
    `uploaded_by_id` VARCHAR(191) NULL,
    `confirmed_by_id` VARCHAR(191) NULL,
    `reversed_by_id` VARCHAR(191) NULL,
    `reversal_reason` VARCHAR(191) NULL,
    `confirmed_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `reversed_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `uk_payroll_period_hash`(`period`, `file_hash`),
    INDEX `idx_payroll_period`(`period`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `SavingsLedger` ADD COLUMN `payroll_batch_id` VARCHAR(191) NULL;
CREATE INDEX `idx_ledger_payroll_batch` ON `SavingsLedger`(`payroll_batch_id`);

ALTER TABLE `payroll_batches` ADD CONSTRAINT `payroll_batches_uploaded_by_id_fkey` FOREIGN KEY (`uploaded_by_id`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `payroll_batches` ADD CONSTRAINT `payroll_batches_confirmed_by_id_fkey` FOREIGN KEY (`confirmed_by_id`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `payroll_batches` ADD CONSTRAINT `payroll_batches_reversed_by_id_fkey` FOREIGN KEY (`reversed_by_id`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `SavingsLedger` ADD CONSTRAINT `SavingsLedger_payroll_batch_id_fkey` FOREIGN KEY (`payroll_batch_id`) REFERENCES `payroll_batches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
