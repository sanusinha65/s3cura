import mongoose, { Schema, Model } from "mongoose";
import { Chain } from "@/types/chain";

const ChainSchema = new Schema<Chain>(
  {
    chainId: {
      type: String,
      required: true,
    },
    chatId: {
      type: String,
      required: false,
    },
    title: {
      type: String,
      required: false,
    },
    userId: {
      type: String,
      required: true,
      index: true,
    },
    nodes: {
      type: Array,
      required: true,
    },
    createdAt: {
      type: String,
      required: true,
    },
    updatedAt: {
      type: String,
      required: true,
    },
    x: {
      type: Number,
      required: true,
    },
    y: {
      type: Number,
      required: true,
    },
  },
  {
    timestamps: false,
  }
);

// Compound index for efficient queries
ChainSchema.index({ userId: 1, chainId: 1 }, { unique: true });

const ChainModel: Model<Chain> =
  mongoose.models.Chain || mongoose.model<Chain>("Chain", ChainSchema);

export default ChainModel;
