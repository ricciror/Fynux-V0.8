-- CreateTable
CREATE TABLE `WhatsAppAnalytics` (
    `id` VARCHAR(191) NOT NULL,
    `date` DATE NOT NULL,
    `totalMessages` INTEGER NOT NULL DEFAULT 0,
    `aiResponses` INTEGER NOT NULL DEFAULT 0,
    `leadsCaptured` INTEGER NOT NULL DEFAULT 0,
    `averageResponse` DOUBLE NOT NULL DEFAULT 0,
    `businessId` INTEGER NOT NULL,

    UNIQUE INDEX `WhatsAppAnalytics_businessId_date_key`(`businessId`, `date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `WhatsAppAnalytics` ADD CONSTRAINT `WhatsAppAnalytics_businessId_fkey` FOREIGN KEY (`businessId`) REFERENCES `Business`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
