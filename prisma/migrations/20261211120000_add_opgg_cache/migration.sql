-- CreateTable
CREATE TABLE "OpggCache" (
    "key" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "fetchedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OpggCache_pkey" PRIMARY KEY ("key")
);
