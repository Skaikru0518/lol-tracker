-- CreateTable
CREATE TABLE "LadderName" (
    "puuid" TEXT NOT NULL,
    "gameName" TEXT NOT NULL,
    "tagLine" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LadderName_pkey" PRIMARY KEY ("puuid")
);
