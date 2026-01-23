import connectDB from "./connection";
import ChainModel from "./models/Chain";
import { Chain } from "@/types/chain";

export async function saveChain(chain: Chain): Promise<void> {
  await connectDB();
  await ChainModel.findOneAndUpdate(
    { userId: chain.userId, chainId: chain.chainId },
    chain,
    { upsert: true, new: true }
  );
}

export async function loadUserChains(userId: string): Promise<Chain[]> {
  try {
    await connectDB();
    const chains = await ChainModel.find({ userId }).lean();
    return chains as Chain[];
  } catch (error) {
    console.error("Error loading user chains:", error);
    return [];
  }
}

export async function getChain(
  userId: string,
  chainId: string
): Promise<Chain | null> {
  try {
    await connectDB();
    const chain = await ChainModel.findOne({ userId, chainId }).lean();
    return chain ? (chain as Chain) : null;
  } catch (error) {
    console.error("Error getting chain:", error);
    return null;
  }
}

export async function updateChain(chain: Chain): Promise<void> {
  await connectDB();
  await ChainModel.findOneAndUpdate(
    { userId: chain.userId, chainId: chain.chainId },
    chain,
    { upsert: true, new: true }
  );
}

export async function deleteChain(userId: string, chainId: string): Promise<void> {
  await connectDB();
  await ChainModel.findOneAndDelete({ userId, chainId });
}
