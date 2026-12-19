-- Fase 3 SACCA: préstamos (solicitud, aprobación, desembolso, cuotas en VES,
-- pagos/abonos inmutables con reverso, abono por nómina).
-- No toca tablas legacy. Compatible con los préstamos demo existentes:
-- sus cuotas USD quedan como referencia y no bloquean haberes (no tienen
-- asiento de garantía en el ledger).

-- Estados nuevos
ALTER TABLE `Loan`
  MODIFY `status` ENUM('PENDING', 'APPROVED', 'REJECTED', 'ACTIVE', 'PAID', 'DEFAULTED', 'CANCELLED') NOT NULL DEFAULT 'PENDING';
ALTER TABLE `LoanInstallment`
  MODIFY `status` ENUM('PENDING', 'PARTIAL', 'PAID', 'OVERDUE') NOT NULL DEFAULT 'PENDING';

-- Limpieza previa a FKs: préstamos sin socio o sin tipo no son operables;
-- approvedBy que no sea un usuario interno se anula (no se inventa autor).
DELETE i FROM `LoanInstallment` i
JOIN `Loan` l ON l.`id` = i.`loanId`
LEFT JOIN `User` u ON u.`id` = l.`memberId`
LEFT JOIN `LoanType` t ON t.`id` = l.`loanTypeId`
WHERE u.`id` IS NULL OR t.`id` IS NULL;
DELETE l FROM `Loan` l
LEFT JOIN `User` u ON u.`id` = l.`memberId`
LEFT JOIN `LoanType` t ON t.`id` = l.`loanTypeId`
WHERE u.`id` IS NULL OR t.`id` IS NULL;
UPDATE `Loan` l
LEFT JOIN `User` u ON u.`id` = l.`approvedBy`
SET l.`approvedBy` = NULL
WHERE l.`approvedBy` IS NOT NULL AND u.`id` IS NULL;
DELETE i FROM `LoanInstallment` i
LEFT JOIN `Loan` l ON l.`id` = i.`loanId`
WHERE l.`id` IS NULL;

-- Loan: flujo completo y saldos resumen
ALTER TABLE `Loan`
  ADD COLUMN `reference_code` VARCHAR(191) NULL,
  ADD COLUMN `purpose` VARCHAR(191) NULL,
  ADD COLUMN `requested_by_id` VARCHAR(191) NULL,
  ADD COLUMN `requested_at` DATETIME(3) NULL,
  ADD COLUMN `approved_at` DATETIME(3) NULL,
  ADD COLUMN `rejected_by_id` VARCHAR(191) NULL,
  ADD COLUMN `rejection_reason` VARCHAR(191) NULL,
  ADD COLUMN `disbursed_by_id` VARCHAR(191) NULL,
  ADD COLUMN `disbursement_reference` VARCHAR(191) NULL,
  ADD COLUMN `seniority_exception_reason` VARCHAR(191) NULL,
  ADD COLUMN `payment_ves` DECIMAL(18, 4) NULL,
  ADD COLUMN `outstanding_principal_ves` DECIMAL(18, 4) NOT NULL DEFAULT 0,
  ADD COLUMN `outstanding_total_ves` DECIMAL(18, 4) NOT NULL DEFAULT 0,
  ADD COLUMN `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  ADD COLUMN `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3);

CREATE UNIQUE INDEX `Loan_reference_code_key` ON `Loan`(`reference_code`);
CREATE UNIQUE INDEX `Loan_disbursement_reference_key` ON `Loan`(`disbursement_reference`);
CREATE INDEX `idx_loan_member_status` ON `Loan`(`memberId`, `status`);
CREATE INDEX `idx_loan_status` ON `Loan`(`status`);

-- Cuotas en VES
ALTER TABLE `LoanInstallment`
  ADD COLUMN `principal_due_ves` DECIMAL(18, 4) NULL,
  ADD COLUMN `interest_due_ves` DECIMAL(18, 4) NULL,
  ADD COLUMN `total_due_ves` DECIMAL(18, 4) NULL,
  ADD COLUMN `paid_principal_ves` DECIMAL(18, 4) NOT NULL DEFAULT 0,
  ADD COLUMN `paid_interest_ves` DECIMAL(18, 4) NOT NULL DEFAULT 0,
  ADD COLUMN `paid_at` DATETIME(3) NULL;

CREATE UNIQUE INDEX `uk_installment_loan_number` ON `LoanInstallment`(`loanId`, `installmentNumber`);
CREATE INDEX `idx_installment_loan_due` ON `LoanInstallment`(`loanId`, `due_date`);

-- Pagos/abonos inmutables
CREATE TABLE `loan_payments` (
    `id` VARCHAR(191) NOT NULL,
    `loan_id` VARCHAR(191) NOT NULL,
    `amount_ves` DECIMAL(18, 4) NOT NULL,
    `principal_ves` DECIMAL(18, 4) NOT NULL DEFAULT 0,
    `interest_ves` DECIMAL(18, 4) NOT NULL DEFAULT 0,
    `reference_code` VARCHAR(191) NOT NULL,
    `payment_date` DATETIME(3) NOT NULL,
    `source` VARCHAR(191) NOT NULL DEFAULT 'MANUAL',
    `payroll_batch_id` VARCHAR(191) NULL,
    `allocations` JSON NULL,
    `created_by_id` VARCHAR(191) NULL,
    `is_reversal` BOOLEAN NOT NULL DEFAULT false,
    `reversal_of_id` VARCHAR(191) NULL,
    `reversal_reason` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `loan_payments_reference_code_key`(`reference_code`),
    UNIQUE INDEX `loan_payments_reversal_of_id_key`(`reversal_of_id`),
    INDEX `idx_loan_payment_loan_date`(`loan_id`, `payment_date`),
    INDEX `idx_loan_payment_payroll_batch`(`payroll_batch_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Nómina: total de abonos a préstamo del lote
ALTER TABLE `payroll_batches`
  ADD COLUMN `total_loan_payment_ves` DECIMAL(18, 4) NOT NULL DEFAULT 0;

-- Configuración de capacidad de descuento (defaults specs.md: 40% / 10%)
ALTER TABLE `ConfiguracionSistema`
  ADD COLUMN `capacidad_descuento_porcentaje` DECIMAL(5, 2) NOT NULL DEFAULT 40,
  ADD COLUMN `aporte_obligatorio_porcentaje` DECIMAL(5, 2) NOT NULL DEFAULT 10;

-- FKs
ALTER TABLE `Loan`
  ADD CONSTRAINT `Loan_memberId_fkey` FOREIGN KEY (`memberId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `Loan_loanTypeId_fkey` FOREIGN KEY (`loanTypeId`) REFERENCES `LoanType`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `Loan_requested_by_id_fkey` FOREIGN KEY (`requested_by_id`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `Loan_approvedBy_fkey` FOREIGN KEY (`approvedBy`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `Loan_disbursed_by_id_fkey` FOREIGN KEY (`disbursed_by_id`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `LoanInstallment`
  ADD CONSTRAINT `LoanInstallment_loanId_fkey` FOREIGN KEY (`loanId`) REFERENCES `Loan`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `loan_payments`
  ADD CONSTRAINT `loan_payments_loan_id_fkey` FOREIGN KEY (`loan_id`) REFERENCES `Loan`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `loan_payments_payroll_batch_id_fkey` FOREIGN KEY (`payroll_batch_id`) REFERENCES `payroll_batches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `loan_payments_created_by_id_fkey` FOREIGN KEY (`created_by_id`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `loan_payments_reversal_of_id_fkey` FOREIGN KEY (`reversal_of_id`) REFERENCES `loan_payments`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
