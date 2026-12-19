-- Protege la tabla AuditLog contra modificaciones y eliminaciones
-- en MySQL. Ejecutar este script contra la base de datos `sacca`.
--
-- Los triggers impiden UPDATE y DELETE en cualquier fila de audit_log,
-- garantizando inmutabilidad del rastro de auditoría a nivel de base
-- de datos, no solo a nivel de aplicación.

DROP TRIGGER IF EXISTS trg_auditlog_before_update;
DROP TRIGGER IF EXISTS trg_auditlog_before_delete;

DELIMITER //

CREATE TRIGGER trg_auditlog_before_update
BEFORE UPDATE ON AuditLog
FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000'
    SET MESSAGE_TEXT = 'audit_log es inmutable: UPDATE prohibido';
END;
//

CREATE TRIGGER trg_auditlog_before_delete
BEFORE DELETE ON AuditLog
FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000'
    SET MESSAGE_TEXT = 'audit_log es inmutable: DELETE prohibido';
END;
//

DELIMITER ;
