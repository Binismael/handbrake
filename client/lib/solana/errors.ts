export class ProgramNotDeployedError extends Error {
  constructor() {
    super(
      "The HandBrake program has not been deployed yet. No vault data can be read or written on-chain.",
    );
    this.name = "ProgramNotDeployedError";
  }
}

export class ProgramNotIntegratedError extends Error {
  constructor(operation: string) {
    super(
      `"${operation}" requires the HandBrake program IDL, which has not been integrated yet.`,
    );
    this.name = "ProgramNotIntegratedError";
  }
}

export class WalletRequiredError extends Error {
  constructor() {
    super("Connect a wallet to continue.");
    this.name = "WalletRequiredError";
  }
}
