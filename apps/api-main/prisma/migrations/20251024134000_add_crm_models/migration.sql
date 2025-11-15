-- CreateTable
CREATE TABLE `Contact` (
    `id` VARCHAR(191) NOT NULL,
    `businessId` INTEGER NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NULL,
    `source` ENUM('IG', 'TIKTOK', 'WEBSITE', 'REFERRAL', 'OTHER') NULL,
    `status` ENUM('LEAD', 'PROSPECT', 'CUSTOMER', 'VIP', 'LOST') NULL DEFAULT 'LEAD',
    `stage` ENUM('NEW', 'FOLLOW_UP', 'NEGOTIATING', 'WON', 'LOST') NULL DEFAULT 'NEW',
    `notes` TEXT NULL,
    `last_contact_at` DATETIME(3) NULL,
    `next_follow_up_at` DATETIME(3) NULL,
    `assignedToId` INTEGER NULL,
    `lifetime_value` DECIMAL(12, 2) NULL,
    `last_order_at` DATETIME(3) NULL,
    `preferred_product` VARCHAR(191) NULL,
    `tags` TEXT NULL,
    `company_name` VARCHAR(191) NULL,
    `industry` VARCHAR(191) NULL,
    `address` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Contact_email_key`(`email`),
    INDEX `Contact_businessId_assignedToId_status_stage_idx`(`businessId`, `assignedToId`, `status`, `stage`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Contact` ADD CONSTRAINT `Contact_businessId_fkey` FOREIGN KEY (`businessId`) REFERENCES `Business`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Contact` ADD CONSTRAINT `Contact_assignedToId_fkey` FOREIGN KEY (`assignedToId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
