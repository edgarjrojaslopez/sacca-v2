-- CreateTable
CREATE TABLE `User` (
    `id` VARCHAR(191) NOT NULL,
    `nationalId` VARCHAR(191) NULL,
    `employeeCode` VARCHAR(191) NULL,
    `fullName` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `passwordHash` VARCHAR(191) NULL,
    `phone` VARCHAR(191) NULL,
    `hire_date` DATETIME(3) NULL,
    `membership_date` DATETIME(3) NULL,
    `status` ENUM('ACTIVE', 'SUSPENDED', 'RETIRED', 'DECEASED') NOT NULL DEFAULT 'ACTIVE',
    `internalRole` VARCHAR(191) NULL,
    `bankAccount` VARCHAR(191) NULL,
    `monthlySalaryVes` DECIMAL(18, 4) NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `User_nationalId_key`(`nationalId`),
    UNIQUE INDEX `User_employeeCode_key`(`employeeCode`),
    UNIQUE INDEX `User_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ExchangeRate` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `currencyPair` VARCHAR(191) NOT NULL DEFAULT 'USD/VES',
    `rate` DECIMAL(18, 6) NOT NULL DEFAULT 0,
    `effective_date` DATETIME(3) NOT NULL,
    `source` VARCHAR(191) NOT NULL DEFAULT 'BCV_OFICIAL',
    `createdBy` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SavingsAccount` (
    `id` VARCHAR(191) NOT NULL,
    `memberId` VARCHAR(191) NOT NULL,
    `memberContributionVes` DECIMAL(18, 4) NOT NULL DEFAULT 0,
    `employerContributionVes` DECIMAL(18, 4) NOT NULL DEFAULT 0,
    `voluntarySavingsVes` DECIMAL(18, 4) NOT NULL DEFAULT 0,
    `dividendsVes` DECIMAL(18, 4) NOT NULL DEFAULT 0,
    `blockedAmountVes` DECIMAL(18, 4) NOT NULL DEFAULT 0,
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SavingsLedger` (
    `id` VARCHAR(191) NOT NULL,
    `accountId` VARCHAR(191) NOT NULL,
    `transactionType` ENUM('MEMBER_CONTRIBUTION', 'EMPLOYER_CONTRIBUTION', 'VOLUNTARY_DEPOSIT', 'PARTIAL_WITHDRAWAL', 'TOTAL_WITHDRAWAL', 'LOAN_GUARANTEE_LOCK', 'LOAN_GUARANTEE_RELEASE', 'DIVIDEND_CREDIT') NOT NULL,
    `amountVes` DECIMAL(18, 4) NOT NULL DEFAULT 0,
    `exchangeRateApplied` DECIMAL(18, 6) NULL DEFAULT 0,
    `amountUsdRef` DECIMAL(18, 4) NULL DEFAULT 0,
    `referenceCode` VARCHAR(191) NULL,
    `description` VARCHAR(191) NULL,
    `transaction_date` DATETIME(3) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `LoanType` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `maxInstallments` INTEGER NOT NULL,
    `annualInterestRate` DECIMAL(5, 2) NOT NULL DEFAULT 0,
    `maxHaberesPercentage` DECIMAL(5, 2) NOT NULL DEFAULT 0,
    `isIndexedToUsd` BOOLEAN NOT NULL DEFAULT false,
    `requiresGuarantors` BOOLEAN NOT NULL DEFAULT false,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Loan` (
    `id` VARCHAR(191) NOT NULL,
    `memberId` VARCHAR(191) NOT NULL,
    `loanTypeId` VARCHAR(191) NOT NULL,
    `principalVes` DECIMAL(18, 4) NOT NULL DEFAULT 0,
    `principalUsd` DECIMAL(18, 4) NULL DEFAULT 0,
    `disbursementRate` DECIMAL(18, 6) NULL DEFAULT 0,
    `interestRate` DECIMAL(5, 2) NOT NULL DEFAULT 0,
    `termCount` INTEGER NOT NULL,
    `frequency` VARCHAR(191) NOT NULL DEFAULT 'BIWEEKLY',
    `status` ENUM('PENDING', 'APPROVED', 'REJECTED', 'ACTIVE', 'PAID', 'DEFAULTED') NOT NULL DEFAULT 'PENDING',
    `approvedBy` VARCHAR(191) NULL,
    `disbursed_at` DATETIME(3) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `LoanInstallment` (
    `id` VARCHAR(191) NOT NULL,
    `loanId` VARCHAR(191) NOT NULL,
    `installmentNumber` INTEGER NOT NULL,
    `due_date` DATETIME(3) NOT NULL,
    `principalDueUsd` DECIMAL(18, 4) NULL DEFAULT 0,
    `interestDueUsd` DECIMAL(18, 4) NULL DEFAULT 0,
    `totalDueUsd` DECIMAL(18, 4) NULL DEFAULT 0,
    `paidAmountVes` DECIMAL(18, 4) NULL DEFAULT 0,
    `paidRate` DECIMAL(18, 6) NULL DEFAULT 0,
    `status` ENUM('PENDING', 'PAID', 'OVERDUE') NOT NULL DEFAULT 'PENDING',

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AuditLog` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NULL,
    `action` VARCHAR(191) NOT NULL,
    `entityName` VARCHAR(191) NULL,
    `entityId` VARCHAR(191) NULL,
    `oldValues` JSON NULL,
    `newValues` JSON NULL,
    `ipAddress` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Proveedor` (
    `id` VARCHAR(191) NOT NULL,
    `rif` VARCHAR(191) NOT NULL,
    `nombre` VARCHAR(191) NOT NULL,
    `contacto` VARCHAR(191) NULL,
    `telefono` VARCHAR(191) NULL,
    `email` VARCHAR(191) NULL,
    `direccion` VARCHAR(191) NULL,
    `status` ENUM('ACTIVO', 'INACTIVO', 'SUSPENDIDO') NOT NULL DEFAULT 'ACTIVO',
    `tipoPersona` ENUM('NATURAL_RESIDENTE', 'NATURAL_NO_RESIDENTE', 'JURIDICA_DOMICILIADA', 'JURIDICA_NO_DOMICILIADA') NOT NULL DEFAULT 'JURIDICA_DOMICILIADA',
    `condicionIva` ENUM('ORDINARIO', 'FORMAL', 'NO_SUJETO') NOT NULL DEFAULT 'ORDINARIO',
    `retencion_iva` DECIMAL(18, 4) NULL,
    `agente_retencion` BOOLEAN NOT NULL DEFAULT false,
    `sujeto_retencion_isler` BOOLEAN NOT NULL DEFAULT false,
    `codigo_actividad` VARCHAR(191) NULL,
    `codigo_municipal` VARCHAR(191) NULL,
    `moneda_operacion` ENUM('VES', 'USD', 'MULTIMONEDA') NOT NULL DEFAULT 'VES',
    `banco` VARCHAR(191) NULL,
    `numero_cuenta` VARCHAR(191) NULL,
    `tipo_cuenta` ENUM('CORRIENTE', 'AHORRO') NOT NULL DEFAULT 'CORRIENTE',
    `titular_cuenta` VARCHAR(191) NULL,
    `documento_titular` VARCHAR(191) NULL,
    `pago_movil_banco` VARCHAR(191) NULL,
    `pago_movil_telefono` VARCHAR(191) NULL,
    `pago_movil_documento` VARCHAR(191) NULL,
    `cuenta_custodia` VARCHAR(191) NULL,
    `zelle` VARCHAR(191) NULL,
    `wire_internacional` VARCHAR(191) NULL,
    `billetera_digital` VARCHAR(191) NULL,
    `cuenta_contable_id` VARCHAR(191) NULL,
    `dias_credito` INTEGER NOT NULL DEFAULT 0,
    `fecha_vencimiento_rif` DATETIME(3) NULL,
    `fecha_registro` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `creadoPor` VARCHAR(191) NULL,
    `actualizadoPor` VARCHAR(191) NULL,
    `actualizado_en` DATETIME(3) NULL,

    UNIQUE INDEX `Proveedor_rif_key`(`rif`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `FacturaProveedor` (
    `id` VARCHAR(191) NOT NULL,
    `proveedor_id` VARCHAR(191) NOT NULL,
    `tipo_documento` ENUM('FACTURA', 'NOTA_CREDITO', 'NOTA_DEBITO') NOT NULL DEFAULT 'FACTURA',
    `numero_factura` VARCHAR(191) NOT NULL,
    `fecha` DATETIME(3) NOT NULL,
    `fecha_vencimiento` DATETIME(3) NOT NULL,
    `monto_ves` DECIMAL(18, 4) NOT NULL,
    `monto_usd` DECIMAL(18, 4) NULL,
    `tasa_aplicada` DECIMAL(18, 6) NULL,
    `estado` ENUM('PENDIENTE', 'PARCIAL', 'PAGADA', 'ANULADA', 'VENCIDA') NOT NULL DEFAULT 'PENDIENTE',
    `descripcion` VARCHAR(191) NULL,
    `referencia` VARCHAR(191) NULL,
    `creadoPor` VARCHAR(191) NULL,
    `creado_en` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CuentaPorPagar` (
    `id` VARCHAR(191) NOT NULL,
    `factura_id` VARCHAR(191) NOT NULL,
    `monto_pendiente` DECIMAL(18, 4) NOT NULL,
    `monto_pagado` DECIMAL(18, 4) NOT NULL DEFAULT 0,
    `fecha_pago_programado` DATETIME(3) NULL,
    `estado` VARCHAR(191) NOT NULL DEFAULT 'PENDIENTE',
    `creado_en` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actualizado_en` DATETIME(3) NULL,

    UNIQUE INDEX `CuentaPorPagar_factura_id_key`(`factura_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PagoProveedor` (
    `id` VARCHAR(191) NOT NULL,
    `cuenta_por_pagar_id` VARCHAR(191) NOT NULL,
    `monto` DECIMAL(18, 4) NOT NULL,
    `fecha` DATETIME(3) NOT NULL,
    `tipo_comprobante` ENUM('TRANSFERENCIA', 'PAGO_MOVIL', 'ZELLE', 'EFECTIVO', 'CHEQUE') NOT NULL,
    `referencia` VARCHAR(191) NULL,
    `comprobante` VARCHAR(191) NULL,
    `creadoPor` VARCHAR(191) NULL,
    `creado_en` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CuentaContable` (
    `id` VARCHAR(191) NOT NULL,
    `codigo` VARCHAR(191) NOT NULL,
    `nombre` VARCHAR(191) NOT NULL,
    `descripcion` VARCHAR(191) NULL,
    `clase` ENUM('ACTIVOS', 'PASIVOS', 'PATRIMONIO', 'INGRESOS', 'GASTOS', 'IMPUESTOS', 'CUENTAORDEN') NOT NULL,
    `naturaleza` ENUM('DEUDORA', 'ACREDORA') NOT NULL,
    `nivel` INTEGER NOT NULL,
    `cuentaPadre` VARCHAR(191) NULL,
    `activo` BOOLEAN NOT NULL DEFAULT true,
    `creadoPor` VARCHAR(191) NULL,
    `creado_en` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actualizadoPor` VARCHAR(191) NULL,
    `actualizado_en` DATETIME(3) NULL,

    UNIQUE INDEX `CuentaContable_codigo_key`(`codigo`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ComprobanteContable` (
    `id` VARCHAR(191) NOT NULL,
    `numero` VARCHAR(191) NOT NULL,
    `fecha` DATETIME(3) NOT NULL,
    `tipo` ENUM('INGRESO', 'EGRESO', 'AJUSTE', 'APERTURA', 'CIERRE', 'TRASLADO') NOT NULL,
    `estado` ENUM('BORRADOR', 'CONTABILIZADO', 'ANULADO') NOT NULL DEFAULT 'BORRADOR',
    `monto_total_ves` DECIMAL(18, 4) NOT NULL DEFAULT 0,
    `monto_total_usd` DECIMAL(18, 4) NULL,
    `descripcion` VARCHAR(191) NULL,
    `referencia` VARCHAR(191) NULL,
    `creadoPor` VARCHAR(191) NULL,
    `creado_en` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `contabilizado_en` DATETIME(3) NULL,
    `contabilizadoPor` VARCHAR(191) NULL,

    UNIQUE INDEX `ComprobanteContable_numero_key`(`numero`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AsientoContable` (
    `id` VARCHAR(191) NOT NULL,
    `comprobante_id` VARCHAR(191) NOT NULL,
    `cuenta_contable_id` VARCHAR(191) NOT NULL,
    `debito_ves` DECIMAL(18, 4) NOT NULL DEFAULT 0,
    `credito_ves` DECIMAL(18, 4) NOT NULL DEFAULT 0,
    `debito_usd` DECIMAL(18, 4) NULL,
    `credito_usd` DECIMAL(18, 4) NULL,
    `concepto` VARCHAR(191) NULL,
    `referencia` VARCHAR(191) NULL,
    `orden` INTEGER NOT NULL DEFAULT 0,
    `creadoPor` VARCHAR(191) NULL,
    `creado_en` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ConfiguracionSistema` (
    `id` VARCHAR(191) NOT NULL,
    `nombreCaja` VARCHAR(191) NOT NULL DEFAULT 'Caja de Ahorros SACCA',
    `rifCaja` VARCHAR(191) NULL,
    `direccion` VARCHAR(191) NULL,
    `telefono` VARCHAR(191) NULL,
    `email` VARCHAR(191) NULL,
    `porcentaje_max_prestamo` DECIMAL(5, 2) NOT NULL DEFAULT 80,
    `plazo_meses_minimo` INTEGER NOT NULL DEFAULT 6,
    `tasa_interes_default` DECIMAL(5, 2) NOT NULL DEFAULT 12,
    `monedaBase` VARCHAR(191) NOT NULL DEFAULT 'VES',
    `requiereGarantia` BOOLEAN NOT NULL DEFAULT true,
    `activo` BOOLEAN NOT NULL DEFAULT true,
    `creadoPor` VARCHAR(191) NULL,
    `creado_en` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actualizadoPor` VARCHAR(191) NULL,
    `actualizado_en` DATETIME(3) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `NumeracionDocumento` (
    `id` VARCHAR(191) NOT NULL,
    `tipo_documento` ENUM('COMPROBANTE_CONTABLE', 'FACTURA_PROVEEDOR', 'RECIBO_PAGO', 'ESTADO_CUENTA', 'SOLICITUD_PRESTAMO', 'RETIRO_HABERES') NOT NULL,
    `prefijo` VARCHAR(191) NOT NULL DEFAULT '',
    `numero_actual` INTEGER NOT NULL DEFAULT 0,
    `longitud` INTEGER NOT NULL DEFAULT 6,
    `activo` BOOLEAN NOT NULL DEFAULT true,
    `creadoPor` VARCHAR(191) NULL,
    `creado_en` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actualizadoPor` VARCHAR(191) NULL,
    `actualizado_en` DATETIME(3) NULL,

    UNIQUE INDEX `NumeracionDocumento_tipo_documento_key`(`tipo_documento`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `LogMantenimientoBD` (
    `id` VARCHAR(191) NOT NULL,
    `tipo_operacion` ENUM('REPARACION_INTEGRIDAD', 'REINDEXACION', 'LIMPIEZA_LOGS', 'BACKUP', 'RESTAURACION', 'MIGRACION') NOT NULL,
    `descripcion` VARCHAR(191) NOT NULL,
    `detalle` JSON NULL,
    `estado` VARCHAR(191) NOT NULL DEFAULT 'EXITOSO',
    `ejecutadoPor` VARCHAR(191) NULL,
    `ejecutado_en` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `duracion_segundos` INTEGER NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `catestados` (
    `CodEstado` INTEGER NOT NULL DEFAULT 0,
    `NomEstado` VARCHAR(30) NULL,

    PRIMARY KEY (`CodEstado`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `catcapitanias` (
    `CodCapitania` INTEGER NOT NULL DEFAULT 0,
    `NomCapitania` VARCHAR(100) NULL,

    PRIMARY KEY (`CodCapitania`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `catcargos` (
    `CodCargo` INTEGER NOT NULL DEFAULT 0,
    `Denominacion` VARCHAR(100) NULL,

    PRIMARY KEY (`CodCargo`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tiponomina` (
    `CodigoTN` INTEGER NOT NULL DEFAULT 0,
    `Descripcion` VARCHAR(40) NULL,
    `Frecuencia` VARCHAR(1) NULL,

    PRIMARY KEY (`CodigoTN`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tipoprestamo` (
    `ClavePrestamo` INTEGER NOT NULL DEFAULT 0,
    `ClaveNomina` VARCHAR(5) NULL,
    `Descripcion` VARCHAR(40) NULL,
    `CuentaIngreso` VARCHAR(9) NULL,
    `CuentaContable` VARCHAR(9) NULL,
    `CuentaInteresDiferido` VARCHAR(9) NULL,
    `MinimasS` INTEGER NULL,
    `MaximasS` INTEGER NULL,
    `MinimasQ` INTEGER NULL,
    `MaximasQ` INTEGER NULL,
    `MinimosM` INTEGER NULL,
    `MaximosM` INTEGER NULL,
    `InteresAnual` DECIMAL(10, 4) NULL DEFAULT 0.0000,
    `AfectaDisponibilidad` VARCHAR(1) NULL,
    `ModoCalculo` VARCHAR(1) NULL,
    `InteresAnticipado` VARCHAR(1) NULL,
    `ReintegraInteres` VARCHAR(1) NULL,
    `SumaCapInt` VARCHAR(1) NULL,
    `Fiador` VARCHAR(1) NULL,

    INDEX `idx_clave_nomina`(`ClaveNomina`),
    PRIMARY KEY (`ClavePrestamo`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tiporetiro` (
    `CodigoTipoRetiro` VARCHAR(2) NOT NULL,
    `Descripcion` VARCHAR(25) NULL,

    PRIMARY KEY (`CodigoTipoRetiro`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `motivoretiro` (
    `CodigoMotivo` VARCHAR(2) NOT NULL,
    `Descripcion` VARCHAR(50) NULL,

    PRIMARY KEY (`CodigoMotivo`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tipoinstrumento` (
    `CodTipoInstrumento` VARCHAR(3) NOT NULL,
    `Descripcion` VARCHAR(20) NULL,

    PRIMARY KEY (`CodTipoInstrumento`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `catbancos` (
    `CodigoBanco` VARCHAR(3) NOT NULL,
    `NumeroCuenta` VARCHAR(20) NULL,
    `Nombre` VARCHAR(30) NULL,
    `CodContable` VARCHAR(9) NOT NULL,
    `TipoCuenta` VARCHAR(2) NULL,
    `FechaUltCon` DATETIME(3) NULL,
    `SaldoI` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `SaldoA` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `AuxiliarContable` VARCHAR(3) NULL,

    PRIMARY KEY (`CodigoBanco`, `CodContable`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `catproveedores` (
    `CodProveedor` VARCHAR(3) NOT NULL DEFAULT '0',
    `NomProveedor` VARCHAR(50) NOT NULL,
    `TelProveedor` VARCHAR(50) NULL,
    `Fax` VARCHAR(15) NULL,
    `Email` VARCHAR(30) NULL,
    `Web` VARCHAR(20) NULL,
    `Direccion` TEXT NULL,
    `Contacto` VARCHAR(40) NULL,
    `TelContacto` VARCHAR(30) NULL,
    `RIF` VARCHAR(15) NULL,
    `CodContable` VARCHAR(20) NULL,
    `Proveedor` VARCHAR(1) NULL,
    `NroCuentaATrasnferir` VARCHAR(20) NULL,

    PRIMARY KEY (`CodProveedor`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `catjuntas` (
    `NroJunta` INTEGER NOT NULL DEFAULT 0,
    `FechaJunta` DATETIME(3) NULL,
    `Observacion` VARCHAR(100) NULL,
    `Estatus` VARCHAR(1) NULL,
    `Origen` VARCHAR(1) NULL,
    `Pcname` VARCHAR(20) NULL,
    `Usuario` VARCHAR(4) NULL,
    `FechaRegistro` DATETIME(3) NULL,

    PRIMARY KEY (`NroJunta`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `contadores` (
    `Id` INTEGER NOT NULL AUTO_INCREMENT,
    `NroComprobante` INTEGER NULL,
    `NroSolicitudP` INTEGER NULL,
    `NroFianza` INTEGER NULL,
    `Retiros` INTEGER NULL DEFAULT 0,
    `Bancos` INTEGER NULL DEFAULT 0,
    `FecUltimoCierreEmp` DATETIME(3) NULL,
    `FecUltimoCierreObr` DATETIME(3) NULL,
    `NroReintegro` INTEGER NULL DEFAULT 0,
    `Exposiciones` INTEGER NULL DEFAULT 0,
    `DesxMontepio` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `EdoCtaxEmail` VARCHAR(1) NULL,
    `MasdeunRetiro` VARCHAR(1) NULL,
    `DatosActuales` INTEGER NULL DEFAULT 0,
    `FechaEdoCuenta` DATETIME(3) NULL,
    `NumTransferencia` INTEGER NULL DEFAULT 0,
    `NroSolicitudChequeTransferencia` INTEGER NULL DEFAULT 0,
    `PorPrestamos` INTEGER NULL DEFAULT 0,
    `PorRetiros` INTEGER NULL DEFAULT 0,
    `Junta` INTEGER NULL DEFAULT 0,
    `FechaEdoCuentaCAPRES` DATETIME(3) NULL,

    PRIMARY KEY (`Id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `socios` (
    `CodSocio` INTEGER NOT NULL DEFAULT 0,
    `NombreCompleto` VARCHAR(60) NULL,
    `Estatus` VARCHAR(1) NULL,
    `NroCtaBanco` VARCHAR(20) NULL,
    `Frecuencia` VARCHAR(1) NULL,
    `CodigoTN` INTEGER NULL DEFAULT 0,
    `FechaIngreso` DATETIME(3) NULL,
    `PorAporteS` DECIMAL(10, 4) NULL DEFAULT 0.0000,
    `PorAporteP` DECIMAL(10, 4) NULL DEFAULT 0.0000,
    `SaldoInicial` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `SaldoActual` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `FecUltimoPrestamo` DATETIME(3) NULL,
    `Estado` INTEGER NULL DEFAULT 0,
    `Organismo` INTEGER NULL DEFAULT 0,
    `Telefonos` VARCHAR(50) NULL,
    `CodInterno` BIGINT NULL DEFAULT 0,
    `FechaUltRecPago` DATETIME(3) NULL,
    `MtoUltRecPago` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `FechaEgreso` DATETIME(3) NULL,
    `FechaRegistro` DATETIME(3) NULL,
    `UltimaModificacion` DATETIME(3) NULL,
    `Email` VARCHAR(50) NULL,
    `CodCargo` INTEGER NULL DEFAULT 0,
    `Usuario` VARCHAR(4) NULL,
    `Pcname` VARCHAR(20) NULL,

    INDEX `idx_cod_interno`(`CodInterno`),
    INDEX `idx_estatus`(`Estatus`),
    PRIMARY KEY (`CodSocio`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `beneficiarios` (
    `IdBeneficiario` INTEGER NOT NULL AUTO_INCREMENT,
    `CodSocio` INTEGER NOT NULL DEFAULT 0,
    `CedulaBeneficiario` INTEGER NULL DEFAULT 0,
    `NombreBeneficiario` VARCHAR(80) NULL,
    `Parentesco` VARCHAR(1) NULL,
    `PorMonto` DECIMAL(10, 4) NULL DEFAULT 0.0000,
    `Monto` DECIMAL(18, 2) NULL DEFAULT 0.00,

    INDEX `idx_cod_socio`(`CodSocio`),
    PRIMARY KEY (`IdBeneficiario`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `alertas` (
    `IdRegistro` INTEGER NOT NULL AUTO_INCREMENT,
    `CodSocio` INTEGER NULL DEFAULT 0,
    `Mensaje` VARCHAR(250) NULL,
    `Activo` VARCHAR(1) NULL,

    INDEX `idx_cod_socio`(`CodSocio`),
    PRIMARY KEY (`IdRegistro`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `aportes` (
    `IdAporte` BIGINT NOT NULL AUTO_INCREMENT,
    `CodSocio` INTEGER NOT NULL DEFAULT 0,
    `CodInterno` BIGINT NULL DEFAULT 0,
    `FecAporte` DATETIME(3) NULL,
    `AporteS` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `AporteP` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `AporteV` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `SumaApo` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `Contabilizado` VARCHAR(1) NULL,
    `FecCarga` DATETIME(3) NULL,
    `Concepto` INTEGER NULL DEFAULT 0,

    INDEX `idx_socio_fecha`(`CodSocio`, `FecAporte`),
    PRIMARY KEY (`IdAporte`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `retiros` (
    `NroRetiro` INTEGER NOT NULL DEFAULT 0,
    `CodSocio` INTEGER NULL,
    `CodInterno` VARCHAR(8) NULL,
    `FecRetiro` DATETIME(3) NULL,
    `MontoRetiro` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `CodigoTipoRetiro` VARCHAR(2) NULL,
    `CodigoMotivo` VARCHAR(2) NULL,
    `Cancelado` VARCHAR(1) NULL,
    `CodBanco` INTEGER NULL DEFAULT 0,
    `NroCheque` VARCHAR(12) NULL,
    `MontoCheque` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `Asiento` VARCHAR(1) NULL,
    `FechaCheque` DATETIME(3) NULL,
    `Anulado` VARCHAR(1) NULL,
    `FecAnulacion` DATETIME(3) NULL,
    `MontoRetiroAS` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `MontoRetiroAP` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `MontoRetiroAV` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `InteresDevuelto` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `ClavePrestamo` INTEGER NULL DEFAULT 0,
    `ReintegroCuotasDemas` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `MontoPrestamosACancelar` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `FormaDePago` VARCHAR(2) NULL,
    `GastosAdm` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `Junta` INTEGER NULL DEFAULT 0,
    `Pcname` VARCHAR(20) NULL,
    `Usuario` VARCHAR(4) NULL,
    `FechaRegistro` DATETIME(3) NULL,
    `CodConBanco` VARCHAR(12) NULL,

    INDEX `idx_socio`(`CodSocio`),
    INDEX `idx_clave_prestamo`(`ClavePrestamo`),
    PRIMARY KEY (`NroRetiro`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `detsolicitudretiro` (
    `NroRetiro` INTEGER NOT NULL,
    `CodSocio` INTEGER NULL DEFAULT 0,
    `CodInterno` BIGINT NULL DEFAULT 0,
    `TotalHaberes` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `OchentaPorciento` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `TotalDeuda` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `TotalDisponible` DECIMAL(18, 2) NULL DEFAULT 0.00,

    PRIMARY KEY (`NroRetiro`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `solicitud` (
    `NroSolicitud` INTEGER NOT NULL,
    `FecSolicitud` DATETIME(3) NULL,
    `CodSocio` INTEGER NULL DEFAULT 0,
    `CodInterno` BIGINT NULL DEFAULT 0,
    `ClavePrestamo` INTEGER NULL DEFAULT 0,
    `Monto` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `FecInicio` DATETIME(3) NULL,
    `FecFinaliza` DATETIME(3) NULL,
    `NroCuotas` INTEGER NULL,
    `MontoCuotas` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `CuotasEspeciales` INTEGER NULL DEFAULT 0,
    `TotalCuotas` INTEGER NULL DEFAULT 0,
    `IntCobAnticipado` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `IntCobAP` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `ComisionGda` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `PorInteres` DECIMAL(10, 4) NULL DEFAULT 0.0000,
    `CodBanco` INTEGER NULL DEFAULT 0,
    `NroCheque` VARCHAR(12) NULL,
    `MontoCheque` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `FechaCheque` DATETIME(3) NULL,
    `MonRefinanciadoMedCor` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `MonRefinanciadoEqu` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `IntDevMedCor` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `IntDevEqu` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `Asiento` VARCHAR(1) NULL,
    `Aprobado` VARCHAR(1) NULL,
    `Anulado` VARCHAR(1) NULL,
    `NombreCompleto` VARCHAR(60) NULL,
    `Descripcion` VARCHAR(40) NULL,
    `FormaDePago` VARCHAR(2) NULL,
    `Junta` INTEGER NULL DEFAULT 0,
    `Pcname` VARCHAR(20) NULL,
    `Usuario` VARCHAR(4) NULL,
    `FechaRegistro` DATETIME(3) NULL,

    INDEX `idx_socio`(`CodSocio`),
    INDEX `idx_clave_prestamo`(`ClavePrestamo`),
    PRIMARY KEY (`NroSolicitud`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `detsolicitudprestamo` (
    `NroSolicitud` INTEGER NOT NULL,
    `CodSocio` INTEGER NULL DEFAULT 0,
    `CodInterno` BIGINT NULL DEFAULT 0,
    `TotalHaberes` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `OchentaPorciento` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `TotalDeuda` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `TotalDisponible` DECIMAL(18, 2) NULL DEFAULT 0.00,

    PRIMARY KEY (`NroSolicitud`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `prestamos` (
    `CodSocio` INTEGER NOT NULL,
    `ClavePrestamo` INTEGER NOT NULL DEFAULT 0,
    `NroSolicitud` INTEGER NOT NULL,
    `FecPrestamo` DATETIME(3) NOT NULL,
    `FecInicio` DATETIME(3) NULL,
    `FecFinaliza` DATETIME(3) NULL,
    `MontoPrestamo` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `Descuento` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `NroCuotas` INTEGER NULL DEFAULT 0,
    `CuotasCanceladas` INTEGER NULL DEFAULT 0,
    `PorInteres` DECIMAL(10, 4) NULL DEFAULT 0.0000,
    `SaldoPrestamo` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `IntCausado` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `IntCausadoAP` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `ComisionGda` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `Refinanciado` VARCHAR(1) NULL DEFAULT 'N',
    `NroSolicitudRefinancia` INTEGER NULL DEFAULT 0,
    `IntDevuelto` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `Cancelado` VARCHAR(1) NULL DEFAULT 'N',
    `FecCancelacion` DATETIME(3) NULL,
    `FecUltimoCierre` DATETIME(3) NULL,
    `CanceladoRetiro` VARCHAR(1) NULL DEFAULT 'N',
    `NroRetiro` INTEGER NULL DEFAULT 0,
    `Informatica` VARCHAR(1) NULL DEFAULT 'S',
    `CodInterno` BIGINT NULL DEFAULT 0,
    `CuotasEspeciales` INTEGER NULL DEFAULT 0,
    `Anulado` VARCHAR(1) NULL DEFAULT 'N',
    `FecAnulacion` DATETIME(3) NULL,
    `Junta` INTEGER NULL DEFAULT 0,
    `Pcname` VARCHAR(20) NULL,
    `Usuario` VARCHAR(4) NULL,

    INDEX `idx_clave_prestamo`(`ClavePrestamo`),
    INDEX `idx_nro_solicitud`(`NroSolicitud`),
    PRIMARY KEY (`CodSocio`, `ClavePrestamo`, `NroSolicitud`, `FecPrestamo`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `amortizacion` (
    `NroSolicitud` INTEGER NOT NULL DEFAULT 0,
    `Fecha` DATETIME(3) NOT NULL,
    `NroCuotas` INTEGER NOT NULL DEFAULT 0,
    `CodSocio` INTEGER NULL DEFAULT 0,
    `CodInterno` BIGINT NULL DEFAULT 0,
    `Saldo` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `SaldoFinal` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `InteresAmortizado` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `CapitalAmortizado` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `InteresAcum` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `CapitalAcum` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `Cobrado` VARCHAR(1) NULL,
    `Reintegrado` VARCHAR(1) NULL,
    `Anulado` VARCHAR(1) NULL,
    `ClavePrestamo` INTEGER NULL DEFAULT 0,

    INDEX `idx_clave_prestamo`(`ClavePrestamo`),
    INDEX `idx_socio`(`CodSocio`),
    PRIMARY KEY (`NroSolicitud`, `Fecha`, `NroCuotas`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cuotasespeciales` (
    `IdCuotaEspecial` BIGINT NOT NULL AUTO_INCREMENT,
    `NroSolicitud` INTEGER NULL,
    `CodSocio` INTEGER NULL,
    `MontoCuotaEsp` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `FechaCuotaEsp` DATETIME(3) NULL,
    `Pagada` VARCHAR(1) NULL,

    INDEX `idx_solicitud`(`NroSolicitud`),
    PRIMARY KEY (`IdCuotaEspecial`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `fianzas` (
    `NroFianza` INTEGER NOT NULL DEFAULT 0,
    `FecFianza` DATETIME(3) NULL,
    `CodSocioFiador` INTEGER NULL DEFAULT 0,
    `CodSocioDeudor` INTEGER NULL DEFAULT 0,
    `MontoFianza` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `NroSolicitud` INTEGER NULL DEFAULT 0,
    `NombreCompletoFiador` VARCHAR(50) NULL,
    `SaldoFianza` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `Junta` INTEGER NULL DEFAULT 0,
    `Pcname` VARCHAR(20) NULL,
    `Usuario` VARCHAR(4) NULL,

    INDEX `idx_fiador`(`CodSocioFiador`),
    INDEX `idx_deudor`(`CodSocioDeudor`),
    INDEX `idx_solicitud`(`NroSolicitud`),
    PRIMARY KEY (`NroFianza`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cancelaciones` (
    `CodBanco` VARCHAR(3) NOT NULL,
    `NroDeposito` VARCHAR(15) NOT NULL,
    `FecDeposito` DATETIME(3) NOT NULL,
    `CuotasCanceladas` INTEGER NULL,
    `CodSocio` INTEGER NULL,
    `MontoCancelado` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `IntDevuelto` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `NroSolicitud` INTEGER NULL,
    `ClavePrestamo` VARCHAR(5) NULL,

    INDEX `idx_socio`(`CodSocio`),
    PRIMARY KEY (`CodBanco`, `NroDeposito`, `FecDeposito`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `reintegros` (
    `NroReintegro` INTEGER NOT NULL DEFAULT 0,
    `CodSocio` INTEGER NULL,
    `ClavePrestamo` VARCHAR(5) NULL,
    `FecReintegro` DATETIME(3) NULL,
    `MontoReintegro` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `CodMotivoReintegro` VARCHAR(2) NULL,
    `Cancelado` VARCHAR(1) NULL,
    `CodBanco` INTEGER NULL DEFAULT 0,
    `NroCheque` INTEGER NULL DEFAULT 0,
    `MontoCheque` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `Asiento` VARCHAR(1) NULL,
    `FechaCheque` DATETIME(3) NULL,
    `Anulado` VARCHAR(1) NULL,

    INDEX `idx_socio`(`CodSocio`),
    PRIMARY KEY (`NroReintegro`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `detreintegros` (
    `IdDetReintegro` BIGINT NOT NULL AUTO_INCREMENT,
    `NroReintegro` INTEGER NULL DEFAULT 0,
    `CodSocio` INTEGER NULL,
    `Clave` VARCHAR(5) NULL,
    `DesClave` VARCHAR(50) NULL,
    `MontoReintegro` DECIMAL(18, 2) NULL DEFAULT 0.00,

    INDEX `idx_reintegro`(`NroReintegro`),
    PRIMARY KEY (`IdDetReintegro`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `intdiferido` (
    `IdIntDiferido` BIGINT NOT NULL AUTO_INCREMENT,
    `NroSolicitud` INTEGER NULL,
    `CalculoAno` INTEGER NULL DEFAULT 0,
    `NroCuotas` INTEGER NULL,
    `MonIntDiferido` DECIMAL(18, 2) NULL DEFAULT 0.00,

    INDEX `idx_solicitud`(`NroSolicitud`),
    PRIMARY KEY (`IdIntDiferido`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `nominarecibida` (
    `FechaNomina` DATETIME(3) NOT NULL,
    `PerteneceA` VARCHAR(1) NOT NULL,
    `MesSemana` INTEGER NOT NULL DEFAULT 0,
    `Cancelada` VARCHAR(1) NULL,
    `NomBanco` VARCHAR(30) NULL,
    `NumeroDeposito` VARCHAR(15) NULL,
    `NumeroCheque` VARCHAR(15) NULL,
    `MontoCheque` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `Monto` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `FechaCancelacion` DATETIME(3) NULL,
    `NombreArchivo` VARCHAR(60) NULL,
    `NumComprobante` BIGINT NULL DEFAULT 0,
    `FechaCarga` DATETIME(3) NULL,

    PRIMARY KEY (`FechaNomina`, `PerteneceA`, `MesSemana`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `descuentose` (
    `IdDescuentoE` BIGINT NOT NULL AUTO_INCREMENT,
    `CodSocio` INTEGER NULL DEFAULT 0,
    `ClavePrestamo` VARCHAR(5) NULL,
    `Quincena` INTEGER NULL,
    `NroCuotas` INTEGER NULL,
    `CuotasPagadas` INTEGER NULL,
    `FecDescuento` DATETIME(3) NULL,
    `Monto` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `TipoMov` VARCHAR(1) NULL,
    `TipoTransaccion` VARCHAR(1) NULL,
    `Contabilizado` VARCHAR(1) NULL,

    INDEX `idx_socio`(`CodSocio`),
    INDEX `idx_clave_prestamo`(`ClavePrestamo`),
    PRIMARY KEY (`IdDescuentoE`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `descuentoso` (
    `IdDescuentoO` BIGINT NOT NULL AUTO_INCREMENT,
    `CodSocio` INTEGER NULL DEFAULT 0,
    `ClavePrestamo` VARCHAR(5) NULL,
    `Semana` INTEGER NULL,
    `NroCuotas` INTEGER NULL,
    `CuotasPagadas` INTEGER NULL,
    `FecDescuento` DATETIME(3) NULL,
    `Monto` DECIMAL(18, 2) NULL DEFAULT 0.00,

    INDEX `idx_socio`(`CodSocio`),
    PRIMARY KEY (`IdDescuentoO`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `variacionesnomina` (
    `CodSocio` INTEGER NOT NULL DEFAULT 0,
    `Porcentaje` INTEGER NULL DEFAULT 0,
    `Accion` VARCHAR(1) NOT NULL,
    `Mes` INTEGER NULL DEFAULT 0,
    `Ano` INTEGER NULL DEFAULT 0,

    PRIMARY KEY (`CodSocio`, `Accion`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `dividendos` (
    `AnoD` INTEGER NOT NULL DEFAULT 0,
    `MontoRepartido` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `Factor` DECIMAL(14, 8) NULL DEFAULT 0.00000000,

    PRIMARY KEY (`AnoD`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `detdividendos` (
    `Ano` INTEGER NOT NULL DEFAULT 0,
    `Mes` INTEGER NOT NULL DEFAULT 0,
    `CodSocio` INTEGER NOT NULL,
    `SumaAportesS` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `SumaAportesP` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `Retiros` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `Interes` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `SaldoMes` DECIMAL(18, 2) NULL DEFAULT 0.00,

    PRIMARY KEY (`Ano`, `Mes`, `CodSocio`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pagodividendos` (
    `CodSocio` INTEGER NOT NULL,
    `AnoD` INTEGER NOT NULL DEFAULT 0,
    `CodBanco` VARCHAR(3) NULL,
    `NroCheque` INTEGER NULL DEFAULT 0,
    `MontoCheque` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `Cheque` VARCHAR(1) NULL,

    PRIMARY KEY (`CodSocio`, `AnoD`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `catcuentas` (
    `CodContable` VARCHAR(9) NOT NULL,
    `CodPrimerAux` VARCHAR(3) NOT NULL,
    `CodContableAux` VARCHAR(8) NOT NULL,
    `DesCuenta` VARCHAR(200) NULL,
    `SInicial` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `SdB01` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `SdB02` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `SdB03` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `SdB04` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `SdB05` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `SdB06` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `SdB07` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `SdB08` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `SdB09` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `SdB10` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `SdB11` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `SdB12` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `Shb01` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `Shb02` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `Shb03` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `Shb04` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `Shb05` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `Shb06` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `Shb07` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `Shb08` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `Shb09` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `Shb10` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `Shb11` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `Shb12` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `TipoCuenta` VARCHAR(2) NULL,
    `SaldoAnterior` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `CtaTitulo` VARCHAR(1) NULL,
    `FechaRegistro` DATETIME(3) NULL,
    `CodigoCompleto` VARCHAR(20) NULL,
    `Pcname` VARCHAR(20) NULL,
    `Usuario` VARCHAR(4) NULL,

    INDEX `idx_codigo_completo`(`CodigoCompleto`),
    PRIMARY KEY (`CodContable`, `CodPrimerAux`, `CodContableAux`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `catcomprobantes` (
    `NumComprobante` VARCHAR(30) NOT NULL DEFAULT '0',
    `Procesado` VARCHAR(1) NULL,
    `FechaComprobante` DATETIME(3) NOT NULL,
    `FechaRegistro` DATETIME(3) NULL,
    `Ajuste` VARCHAR(1) NULL,
    `Observacion` TEXT NULL,
    `TotalDebe` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `TotalHaber` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `AnoProceso` INTEGER NOT NULL DEFAULT 0,
    `Pcname` VARCHAR(20) NULL,
    `Usuario` VARCHAR(4) NULL,
    `NumComproAnt` VARCHAR(15) NULL,

    PRIMARY KEY (`NumComprobante`, `FechaComprobante`, `AnoProceso`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `detcomprobante` (
    `NumComprobante` VARCHAR(30) NOT NULL,
    `NroLinea` INTEGER NOT NULL DEFAULT 0,
    `CodContable` VARCHAR(20) NULL,
    `NumDocumento` VARCHAR(15) NULL,
    `TipoDocumento` VARCHAR(2) NULL,
    `FechaMovimiento` DATETIME(3) NOT NULL,
    `Descripcion` TEXT NULL,
    `Monto` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `DesCuenta` VARCHAR(200) NULL,
    `Oper` VARCHAR(1) NULL,
    `Cerrado` VARCHAR(1) NULL,
    `Pcname` VARCHAR(20) NULL,
    `Usuario` VARCHAR(4) NULL,
    `FechaRegistro` DATETIME(3) NULL,

    INDEX `idx_cod_contable`(`CodContable`),
    PRIMARY KEY (`NumComprobante`, `NroLinea`, `FechaMovimiento`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `detbancos` (
    `IdMovBanco` BIGINT NOT NULL AUTO_INCREMENT,
    `CodigoBanco` VARCHAR(3) NULL,
    `FechaDocumento` DATETIME(3) NULL,
    `TipoMovimiento` VARCHAR(2) NULL,
    `NumeroDocumento` VARCHAR(15) NULL,
    `Monto` DECIMAL(18, 2) NOT NULL DEFAULT 0.00,
    `Descripcion` TEXT NULL,
    `Conciliado` VARCHAR(1) NULL,
    `Transito` VARCHAR(1) NULL,
    `Asiento` VARCHAR(1) NULL,
    `NumComprobante` VARCHAR(30) NULL,
    `Anulado` VARCHAR(1) NULL,
    `FechaAnulacion` DATETIME(3) NULL,
    `Origen` VARCHAR(3) NULL,
    `CodConBanco` VARCHAR(12) NULL,

    INDEX `idx_banco_fecha`(`CodigoBanco`, `FechaDocumento`),
    PRIMARY KEY (`IdMovBanco`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `catconciliacion` (
    `IdConciliacion` BIGINT NOT NULL AUTO_INCREMENT,
    `CodigoBanco` VARCHAR(3) NULL,
    `FechaDocumento` DATETIME(3) NULL,
    `TipoMovimiento` VARCHAR(2) NULL,
    `NumeroDocumento` VARCHAR(15) NULL,
    `Monto` DECIMAL(18, 2) NOT NULL DEFAULT 0.00,
    `Descripcion` TEXT NULL,
    `Conciliado` VARCHAR(1) NULL,
    `Transito` VARCHAR(1) NULL,
    `Asiento` VARCHAR(1) NULL,
    `NumComprobante` VARCHAR(30) NULL,
    `Anulado` VARCHAR(1) NULL,
    `FechaAnulacion` DATETIME(3) NULL,
    `Origen` VARCHAR(3) NULL,
    `CodConBanco` VARCHAR(12) NULL,

    INDEX `idx_banco_doc`(`CodigoBanco`, `NumeroDocumento`),
    PRIMARY KEY (`IdConciliacion`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `catemisionchetrans` (
    `NroSolicitudChequeTransferencia` INTEGER NOT NULL DEFAULT 0,
    `NroDocumento` VARCHAR(15) NULL,
    `CodigoBanco` VARCHAR(3) NULL,
    `FechaCheque` DATETIME(3) NULL,
    `Beneficiario` VARCHAR(150) NULL,
    `CedulaRif` VARCHAR(50) NULL,
    `MontoCheque` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `Concepto` TEXT NULL,
    `NroCuentaATransferir` VARCHAR(20) NULL,
    `Contabilizado` VARCHAR(1) NULL,
    `Tipo` VARCHAR(2) NULL,
    `Anulado` VARCHAR(1) NULL,

    PRIMARY KEY (`NroSolicitudChequeTransferencia`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `detchequetransferencia` (
    `NroSolicitudChequeTransferencia` INTEGER NOT NULL DEFAULT 0,
    `NroLinea` INTEGER NOT NULL DEFAULT 0,
    `CodContable` VARCHAR(20) NULL,
    `DesCuenta` VARCHAR(100) NULL,
    `TipoOperacion` VARCHAR(1) NULL,
    `Monto` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `Anulado` VARCHAR(1) NULL,

    PRIMARY KEY (`NroSolicitudChequeTransferencia`, `NroLinea`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `catcolocaciones` (
    `IdColocacion` INTEGER NOT NULL AUTO_INCREMENT,
    `CodigoBanco` INTEGER NULL DEFAULT 0,
    `RefBancaria` VARCHAR(20) NULL,
    `FecColocacion` DATETIME(3) NULL,
    `FecVencimiento` DATETIME(3) NULL,
    `CodTipoInstrumento` VARCHAR(3) NULL,
    `MontoColocacion` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `Tasa` DECIMAL(10, 4) NULL DEFAULT 0.0000,
    `Estatus` VARCHAR(1) NULL,
    `RefOriginal` VARCHAR(20) NULL,
    `FactorCapitalizacion` INTEGER NULL DEFAULT 0,
    `Plazo` INTEGER NULL DEFAULT 0,
    `MontoInteres` DECIMAL(18, 2) NULL DEFAULT 0.00,

    INDEX `idx_ref_bancaria`(`RefBancaria`),
    PRIMARY KEY (`IdColocacion`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `detproveedores` (
    `IdDetProveedor` BIGINT NOT NULL AUTO_INCREMENT,
    `CodProveedor` VARCHAR(3) NULL,
    `Descripcion` TEXT NULL,
    `Monto` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `Iva` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `MontoTotal` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `TipoDocumento` VARCHAR(2) NULL,
    `NumeroDocumento` VARCHAR(20) NULL,
    `FechaDocumento` DATETIME(3) NULL,
    `Estatus` VARCHAR(1) NULL,
    `FecPago` DATETIME(3) NULL,
    `CodigoBanco` VARCHAR(3) NULL,
    `NumCheque` VARCHAR(12) NULL,
    `SaldoActualPorPagar` DECIMAL(18, 2) NULL DEFAULT 0.00,
    `TipoOperacion` VARCHAR(1) NULL,
    `PartidaContable` VARCHAR(30) NULL,
    `FormaDePago` VARCHAR(2) NULL,

    INDEX `idx_proveedor`(`CodProveedor`),
    PRIMARY KEY (`IdDetProveedor`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `mesescerrados` (
    `Ano` INTEGER NOT NULL DEFAULT 0,
    `Mes` INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY (`Ano`, `Mes`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `anocerrados` (
    `Id` INTEGER NOT NULL AUTO_INCREMENT,
    `AnoCerrado` INTEGER NULL,

    PRIMARY KEY (`Id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `usuarios` (
    `Codigo` INTEGER NOT NULL AUTO_INCREMENT,
    `Usuario` VARCHAR(20) NULL,
    `NombreUsuario` VARCHAR(70) NULL,
    `Contrasena` VARCHAR(255) NULL,
    `Administrador` VARCHAR(1) NULL,
    `Permisos` VARCHAR(1) NULL,

    UNIQUE INDEX `uk_usuario`(`Usuario`),
    PRIMARY KEY (`Codigo`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `permisologia` (
    `IdPermiso` INTEGER NOT NULL AUTO_INCREMENT,
    `Usuario` VARCHAR(20) NULL,
    `Modulo` VARCHAR(15) NULL,
    `Incluir` BOOLEAN NULL DEFAULT false,
    `Modificar` BOOLEAN NULL DEFAULT false,
    `Eliminar` BOOLEAN NULL DEFAULT false,
    `Consultar` BOOLEAN NULL DEFAULT false,
    `Reportes` BOOLEAN NULL DEFAULT false,

    INDEX `idx_usuario_modulo`(`Usuario`, `Modulo`),
    PRIMARY KEY (`IdPermiso`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `auditoria` (
    `Nro` INTEGER NOT NULL AUTO_INCREMENT,
    `Usuario` VARCHAR(50) NULL,
    `Modulo` VARCHAR(50) NULL,
    `Submodulo` VARCHAR(50) NULL,
    `Programa` VARCHAR(50) NULL,
    `NombrePc` VARCHAR(50) NULL,
    `Fecha` DATETIME(3) NULL,

    PRIMARY KEY (`Nro`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `auditoriadet` (
    `IdAuditoriaDet` BIGINT NOT NULL AUTO_INCREMENT,
    `NroAuditoria` VARCHAR(50) NULL,
    `Usuario` VARCHAR(50) NULL,
    `Modulo` VARCHAR(50) NULL,
    `Submodulo` VARCHAR(50) NULL,
    `Programa` VARCHAR(50) NULL,
    `NombrePc` VARCHAR(50) NULL,
    `Accion` TEXT NULL,
    `Fecha` DATETIME(3) NULL,

    INDEX `idx_nro_auditoria`(`NroAuditoria`),
    PRIMARY KEY (`IdAuditoriaDet`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Proveedor` ADD CONSTRAINT `Proveedor_cuenta_contable_id_fkey` FOREIGN KEY (`cuenta_contable_id`) REFERENCES `CuentaContable`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `FacturaProveedor` ADD CONSTRAINT `FacturaProveedor_proveedor_id_fkey` FOREIGN KEY (`proveedor_id`) REFERENCES `Proveedor`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CuentaPorPagar` ADD CONSTRAINT `CuentaPorPagar_factura_id_fkey` FOREIGN KEY (`factura_id`) REFERENCES `FacturaProveedor`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PagoProveedor` ADD CONSTRAINT `PagoProveedor_cuenta_por_pagar_id_fkey` FOREIGN KEY (`cuenta_por_pagar_id`) REFERENCES `CuentaPorPagar`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CuentaContable` ADD CONSTRAINT `CuentaContable_cuentaPadre_fkey` FOREIGN KEY (`cuentaPadre`) REFERENCES `CuentaContable`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AsientoContable` ADD CONSTRAINT `AsientoContable_comprobante_id_fkey` FOREIGN KEY (`comprobante_id`) REFERENCES `ComprobanteContable`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AsientoContable` ADD CONSTRAINT `AsientoContable_cuenta_contable_id_fkey` FOREIGN KEY (`cuenta_contable_id`) REFERENCES `CuentaContable`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `solicitud` ADD CONSTRAINT `solicitud_CodSocio_fkey` FOREIGN KEY (`CodSocio`) REFERENCES `socios`(`CodSocio`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `solicitud` ADD CONSTRAINT `solicitud_ClavePrestamo_fkey` FOREIGN KEY (`ClavePrestamo`) REFERENCES `tipoprestamo`(`ClavePrestamo`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `detsolicitudprestamo` ADD CONSTRAINT `detsolicitudprestamo_NroSolicitud_fkey` FOREIGN KEY (`NroSolicitud`) REFERENCES `solicitud`(`NroSolicitud`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `prestamos` ADD CONSTRAINT `prestamos_CodSocio_fkey` FOREIGN KEY (`CodSocio`) REFERENCES `socios`(`CodSocio`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `prestamos` ADD CONSTRAINT `prestamos_ClavePrestamo_fkey` FOREIGN KEY (`ClavePrestamo`) REFERENCES `tipoprestamo`(`ClavePrestamo`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `prestamos` ADD CONSTRAINT `prestamos_NroSolicitud_fkey` FOREIGN KEY (`NroSolicitud`) REFERENCES `solicitud`(`NroSolicitud`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `amortizacion` ADD CONSTRAINT `amortizacion_NroSolicitud_fkey` FOREIGN KEY (`NroSolicitud`) REFERENCES `solicitud`(`NroSolicitud`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `amortizacion` ADD CONSTRAINT `amortizacion_CodSocio_fkey` FOREIGN KEY (`CodSocio`) REFERENCES `socios`(`CodSocio`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `amortizacion` ADD CONSTRAINT `amortizacion_ClavePrestamo_fkey` FOREIGN KEY (`ClavePrestamo`) REFERENCES `tipoprestamo`(`ClavePrestamo`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cuotasespeciales` ADD CONSTRAINT `cuotasespeciales_NroSolicitud_fkey` FOREIGN KEY (`NroSolicitud`) REFERENCES `solicitud`(`NroSolicitud`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cuotasespeciales` ADD CONSTRAINT `cuotasespeciales_CodSocio_fkey` FOREIGN KEY (`CodSocio`) REFERENCES `socios`(`CodSocio`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `fianzas` ADD CONSTRAINT `fianzas_CodSocioFiador_fkey` FOREIGN KEY (`CodSocioFiador`) REFERENCES `socios`(`CodSocio`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `fianzas` ADD CONSTRAINT `fianzas_CodSocioDeudor_fkey` FOREIGN KEY (`CodSocioDeudor`) REFERENCES `socios`(`CodSocio`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `fianzas` ADD CONSTRAINT `fianzas_NroSolicitud_fkey` FOREIGN KEY (`NroSolicitud`) REFERENCES `solicitud`(`NroSolicitud`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cancelaciones` ADD CONSTRAINT `cancelaciones_CodSocio_fkey` FOREIGN KEY (`CodSocio`) REFERENCES `socios`(`CodSocio`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cancelaciones` ADD CONSTRAINT `cancelaciones_NroSolicitud_fkey` FOREIGN KEY (`NroSolicitud`) REFERENCES `solicitud`(`NroSolicitud`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `reintegros` ADD CONSTRAINT `reintegros_CodSocio_fkey` FOREIGN KEY (`CodSocio`) REFERENCES `socios`(`CodSocio`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `detreintegros` ADD CONSTRAINT `detreintegros_NroReintegro_fkey` FOREIGN KEY (`NroReintegro`) REFERENCES `reintegros`(`NroReintegro`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `detreintegros` ADD CONSTRAINT `detreintegros_CodSocio_fkey` FOREIGN KEY (`CodSocio`) REFERENCES `socios`(`CodSocio`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `intdiferido` ADD CONSTRAINT `intdiferido_NroSolicitud_fkey` FOREIGN KEY (`NroSolicitud`) REFERENCES `solicitud`(`NroSolicitud`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `descuentose` ADD CONSTRAINT `descuentose_CodSocio_fkey` FOREIGN KEY (`CodSocio`) REFERENCES `socios`(`CodSocio`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `descuentoso` ADD CONSTRAINT `descuentoso_CodSocio_fkey` FOREIGN KEY (`CodSocio`) REFERENCES `socios`(`CodSocio`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `variacionesnomina` ADD CONSTRAINT `variacionesnomina_CodSocio_fkey` FOREIGN KEY (`CodSocio`) REFERENCES `socios`(`CodSocio`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `detdividendos` ADD CONSTRAINT `detdividendos_CodSocio_fkey` FOREIGN KEY (`CodSocio`) REFERENCES `socios`(`CodSocio`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pagodividendos` ADD CONSTRAINT `pagodividendos_CodSocio_fkey` FOREIGN KEY (`CodSocio`) REFERENCES `socios`(`CodSocio`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pagodividendos` ADD CONSTRAINT `pagodividendos_AnoD_fkey` FOREIGN KEY (`AnoD`) REFERENCES `dividendos`(`AnoD`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `detchequetransferencia` ADD CONSTRAINT `detchequetransferencia_NroSolicitudChequeTransferencia_fkey` FOREIGN KEY (`NroSolicitudChequeTransferencia`) REFERENCES `catemisionchetrans`(`NroSolicitudChequeTransferencia`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `catcolocaciones` ADD CONSTRAINT `catcolocaciones_CodTipoInstrumento_fkey` FOREIGN KEY (`CodTipoInstrumento`) REFERENCES `tipoinstrumento`(`CodTipoInstrumento`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `detproveedores` ADD CONSTRAINT `detproveedores_CodProveedor_fkey` FOREIGN KEY (`CodProveedor`) REFERENCES `catproveedores`(`CodProveedor`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `permisologia` ADD CONSTRAINT `permisologia_Usuario_fkey` FOREIGN KEY (`Usuario`) REFERENCES `usuarios`(`Usuario`) ON DELETE SET NULL ON UPDATE CASCADE;
