-- CreateTable
CREATE TABLE `WhatsAppConversation` (
    `id` VARCHAR(191) NOT NULL,
    `customerPhone` VARCHAR(191) NOT NULL,
    `lastMessageAt` DATETIME(3) NOT NULL,
    `conversationData` JSON NULL,
    `businessId` INTEGER NOT NULL,

    INDEX `WhatsAppConversation_lastMessageAt_idx`(`lastMessageAt`),
    UNIQUE INDEX `WhatsAppConversation_businessId_customerPhone_key`(`businessId`, `customerPhone`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `WhatsAppConversation` ADD CONSTRAINT `WhatsAppConversation_businessId_fkey` FOREIGN KEY (`businessId`) REFERENCES `Business`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
