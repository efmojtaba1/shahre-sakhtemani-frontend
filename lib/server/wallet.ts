import { isDatabaseEnabled, prisma } from "@/lib/prisma";
import { mem } from "@/lib/server/memory-data";
import type { MockWalletTx } from "@/data/mock-panel-data";

export interface WalletDto {
  balance: number;
  transactions: MockWalletTx[];
}

export async function getWallet(userId: number): Promise<WalletDto> {
  if (!isDatabaseEnabled()) return mem.wallet;

  let wallet = await prisma.wallet.findUnique({
    where: { userId },
    include: {
      transactions: { orderBy: { createdAt: "desc" }, take: 50 },
    },
  });

  if (!wallet) {
    wallet = await prisma.wallet.create({
      data: {
        userId,
        balance: 1_250_000,
        transactions: {
          create: [
            {
              amount: 500_000,
              type: "deposit",
              description: "شارژ اولیه",
            },
          ],
        },
      },
      include: {
        transactions: { orderBy: { createdAt: "desc" } },
      },
    });
  }

  return {
    balance: wallet.balance,
    transactions: wallet.transactions.map((t) => ({
      id: t.id,
      amount: t.amount,
      type: t.type as MockWalletTx["type"],
      description: t.description ?? "",
      created_at: t.createdAt.toISOString().slice(0, 10),
    })),
  };
}

export async function chargeWallet(
  userId: number,
  amount: number
): Promise<{ balance: number }> {
  if (!isDatabaseEnabled()) {
    mem.wallet.balance += amount;
    mem.wallet.transactions.unshift({
      id: Date.now(),
      amount,
      type: "deposit",
      description: "شارژ کیف پول",
      created_at: new Date().toISOString().slice(0, 10),
    });
    return { balance: mem.wallet.balance };
  }

  const wallet = await prisma.wallet.upsert({
    where: { userId },
    create: { userId, balance: amount },
    update: { balance: { increment: amount } },
  });

  await prisma.walletTransaction.create({
    data: {
      userId,
      amount,
      type: "deposit",
      description: "شارژ از درگاه",
    },
  });

  return { balance: wallet.balance };
}
