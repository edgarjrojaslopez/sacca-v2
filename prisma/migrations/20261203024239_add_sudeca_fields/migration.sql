/*
  Migration to add SUDECA accounting code fields to CuentaContable
  Handles existing 1206 rows by parsing the existing `codigo` field
*/

-- Step 1: Add columns as nullable with temporary defaults
ALTER TABLE `cuentacontable` ADD COLUMN `codContable` VARCHAR(9) NULL DEFAULT '000000000',
    ADD COLUMN `codPrimerAuxiliar` VARCHAR(3) NULL DEFAULT '000',
    ADD COLUMN `codContableAuxiliar` VARCHAR(8) NULL DEFAULT NULL;

-- Step 2: Populate new fields from existing `codigo` field
-- The existing codigo format is like: 111.01.01.01 (12 digits in 4 groups of 3)
-- We split into:
--   codContable (9 digits): first 3 groups concatenated (111010101)
--   codPrimerAuxiliar (3 digits): 4th group (001)
--   codContableAuxiliar (8 digits): NULL initially (for member cedula)
UPDATE `cuentacontable`
SET
  `codContable` = CONCAT(
    LPAD(SUBSTRING_INDEX(`codigo`, '.', 1), 3, '0'),
    LPAD(SUBSTRING_INDEX(SUBSTRING_INDEX(`codigo`, '.', 2), '.', -1), 3, '0'),
    LPAD(SUBSTRING_INDEX(SUBSTRING_INDEX(`codigo`, '.', 3), '.', -1), 3, '0')
  ),
  `codPrimerAuxiliar` = LPAD(SUBSTRING_INDEX(`codigo`, '.', -1), 3, '0'),
  `codContableAuxiliar` = NULL
WHERE `codigo` IS NOT NULL AND `codigo` != '';

-- Step 3: Make columns NOT NULL (they now have values)
ALTER TABLE `cuentacontable` MODIFY COLUMN `codContable` VARCHAR(9) NOT NULL,
    MODIFY COLUMN `codPrimerAuxiliar` VARCHAR(3) NOT NULL;

-- Step 4: Create index
CREATE INDEX `CuentaContable_codContable_codPrimerAuxiliar_codContableAuxi_idx` ON `CuentaContable`(`codContable`, `codPrimerAuxiliar`, `codContableAuxiliar`);

-- Step 5: Create bancos table (from original migration)
CREATE TABLE `bancos` (
    `id` VARCHAR(191) NOT NULL,
    `codigo` VARCHAR(4) NOT NULL,
    `nombre` VARCHAR(100) NOT NULL,
    `rif` VARCHAR(20) NULL,
    `tipo` VARCHAR(50) NULL,
    `activo` BOOLEAN NOT NULL DEFAULT true,
    `cuenta_contable_id` VARCHAR(191) NULL,
    `saldo_actual_ves` DECIMAL(18, 2) NOT NULL DEFAULT 0,
    `saldo_actual_usd` DECIMAL(18, 2) NULL DEFAULT 0,
    `ultima_actualizacion` DATETIME(3) NULL,
    `creadoPor` VARCHAR(191) NULL,
    `creado_en` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actualizadoPor` VARCHAR(191) NULL,
    `actualizado_en` DATETIME(3) NULL,

    UNIQUE INDEX `bancos_codigo_key`(`codigo`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `bancos` ADD CONSTRAINT `bancos_cuenta_contable_id_fkey` FOREIGN KEY (`cuenta_contable_id`) REFERENCES `CuentaContable`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;