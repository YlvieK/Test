
import { HardhatUserConfig } from "hardhat/config";
import "@nomicfoundation/hardhat-ethers";
import "@nomicfoundation/hardhat-chai-matchers";
import * as dotenv from "dotenv";
dotenv.config();

const config: HardhatUserConfig = {
  solidity: {
    version: "0.8.24",
    settings: {
      optimizer: { enabled: true, runs: 200 }
    }
  },
  defaultNetwork: "hardhat",
  networks: {
    hardhat: {},
    localA: {
      url: "http://127.0.0.1:8545",
      accounts: process.env.PRIVATE_KEY_A ? [process.env.PRIVATE_KEY_A] : undefined
    },
    localB: {
      url: "http://127.0.0.1:9545",
      accounts: process.env.PRIVATE_KEY_B ? [process.env.PRIVATE_KEY_B] : undefined
    }
  }
};

export default config;
