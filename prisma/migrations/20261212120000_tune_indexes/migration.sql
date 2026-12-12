-- DropIndex
DROP INDEX "RankedEntry_puuid_idx";

-- DropIndex
DROP INDEX "ChampionMastery_puuid_idx";

-- DropIndex
DROP INDEX "LPHistory_puuid_queueType_idx";

-- DropIndex
DROP INDEX "PlayerAchievement_puuid_idx";

-- CreateIndex
CREATE INDEX "Match_updatedAt_idx" ON "Match"("updatedAt");

-- CreateIndex
CREATE INDEX "LPHistory_puuid_queueType_createdAt_idx" ON "LPHistory"("puuid", "queueType", "createdAt");

