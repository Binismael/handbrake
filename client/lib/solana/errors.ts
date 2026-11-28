export class ProgramNotDeployedError extends Error {
  constructor() {
    super(
      "The Handbrake program has not been deployed yet. No vault data can be read or written on-chain.",
    );
    this.name = "ProgramNotDeployedError";
  }
}

export class WalletRequiredError extends Error {
  constructor() {
    super("Connect a wallet to continue.");
    this.name = "WalletRequiredError";
  }
}
