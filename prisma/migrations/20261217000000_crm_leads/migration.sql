-- Delivery of website leads to the admissions CRM (ExtraaEdge). One row per enquiry or application.
CREATE TABLE IF NOT EXISTS `crm_leads` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `leadType` VARCHAR(20) NOT NULL,
  `leadId` INTEGER NOT NULL,
  `form` VARCHAR(20) NOT NULL,
  `details` JSON NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'NOT_SENT',
  `attempts` INTEGER NOT NULL DEFAULT 0,
  `nextAttemptAt` DATETIME(3) NULL,
  `lastError` VARCHAR(500) NULL,
  `crmLeadId` VARCHAR(80) NULL,
  `sentAt` DATETIME(3) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `crm_leads_leadType_leadId_key`(`leadType`, `leadId`),
  INDEX `crm_leads_status_nextAttemptAt_idx`(`status`, `nextAttemptAt`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
