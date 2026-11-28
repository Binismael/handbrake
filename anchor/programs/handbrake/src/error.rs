use anchor_lang::prelude::*;

#[error_code]
pub enum HandbrakeError {
    #[msg("Guardian must be a different wallet from the owner")]
    GuardianIsOwner,
    #[msg("Delay must be between 1 hour and 30 days")]
    InvalidDelay,
    #[msg("Amount must be greater than zero")]
    ZeroAmount,
    #[msg("Amount exceeds the vault's available balance")]
    InsufficientAvailableBalance,
    #[msg("Destination cannot be the vault itself")]
    InvalidDestination,
    #[msg("Withdrawal is not pending")]
    NotPending,
    #[msg("The withdrawal delay has not elapsed")]
    DelayNotElapsed,
    #[msg("The cancellation window has closed")]
    CancellationWindowClosed,
    #[msg("Only the vault guardian or owner can cancel")]
    UnauthorizedCanceller,
    #[msg("Destination does not match the withdrawal request")]
    DestinationMismatch,
    #[msg("Arithmetic overflow")]
    Overflow,
    #[msg("The settings change is still in its waiting period")]
    ConfigChangeNotReady,
    #[msg("The proposed settings are the same as the current ones")]
    NoConfigChange,
}
