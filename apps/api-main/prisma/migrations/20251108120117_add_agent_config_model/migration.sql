-- CreateTable
CREATE TABLE `AgentConfig` (
    `id` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `whatsappPhoneNumberId` VARCHAR(191) NOT NULL,
    `whatsappToken` VARCHAR(191) NOT NULL,
    `businessId` INTEGER NOT NULL,
    `ownerUserId` INTEGER NOT NULL,

    UNIQUE INDEX `AgentConfig_whatsappPhoneNumberId_key`(`whatsappPhoneNumberId`),
    UNIQUE INDEX `AgentConfig_businessId_key`(`businessId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `AgentConfig` ADD CONSTRAINT `AgentConfig_businessId_fkey` FOREIGN KEY (`businessId`) REFERENCES `Business`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AgentConfig` ADD CONSTRAINT `AgentConfig_ownerUserId_fkey` FOREIGN KEY (`ownerUserId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
