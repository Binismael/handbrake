use anchor_lang::prelude::*;

#[account]
#[derive(InitSpace)]
pub struct Vault {
    pub owner: Pubkey,
    pub guardian: Pubkey,
    pub delay_seconds: i64,
    pub created_at: i64,
    /// Sum of all pending withdrawal amounts; these lamports cannot be requested again.
    pub locked_lamports: u64,
    pub withdrawal_count: u64,
    pub bump: u8,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, InitSpace, Debug)]
pub enum WithdrawalStatus {
    Pending,
    Cancelled,
    Executed,
}

#[account]
#[derive(InitSpace)]
pub struct Withdrawal {
    pub vault: Pubkey,
    pub id: u64,
    pub amount: u64,
    pub destination: Pubkey,
    pub requested_at: i64,
    pub unlocks_at: i64,
    pub status: WithdrawalStatus,
    pub resolved_at: i64,
    pub resolved_by: Pubkey,
    pub bump: u8,
}

/// A pending guardian/delay change. Takes effect only after the vault's current delay.
#[account]
#[derive(InitSpace)]
pub struct ConfigChange {
    pub vault: Pubkey,
    pub new_guardian: Pubkey,
    pub new_delay_seconds: i64,
    pub proposed_at: i64,
    pub effective_at: i64,
    pub bump: u8,
}

#[event]
pub struct ConfigChangeProposed {
    pub vault: Pubkey,
    pub new_guardian: Pubkey,
    pub new_delay_seconds: i64,
    pub effective_at: i64,
    pub timestamp: i64,
}

#[event]
pub struct ConfigChangeCancelled {
    pub vault: Pubkey,
    pub cancelled_by: Pubkey,
    pub timestamp: i64,
}

#[event]
pub struct ConfigChangeApplied {
    pub vault: Pubkey,
    pub old_guardian: Pubkey,
    pub new_guardian: Pubkey,
    pub old_delay_seconds: i64,
    pub new_delay_seconds: i64,
    pub timestamp: i64,
}

#[event]
pub struct VaultCreated {
    pub vault: Pubkey,
    pub owner: Pubkey,
    pub guardian: Pubkey,
    pub delay_seconds: i64,
    pub timestamp: i64,
}

#[event]
pub struct Deposited {
    pub vault: Pubkey,
    pub depositor: Pubkey,
    pub amount: u64,
    pub timestamp: i64,
}

#[event]
pub struct WithdrawalRequested {
    pub vault: Pubkey,
    pub withdrawal: Pubkey,
    pub id: u64,
    pub amount: u64,
    pub destination: Pubkey,
    pub unlocks_at: i64,
    pub timestamp: i64,
}

#[event]
pub struct WithdrawalCancelled {
    pub vault: Pubkey,
    pub withdrawal: Pubkey,
    pub id: u64,
    pub amount: u64,
    pub cancelled_by: Pubkey,
    pub timestamp: i64,
}

#[event]
pub struct WithdrawalExecuted {
    pub vault: Pubkey,
    pub withdrawal: Pubkey,
    pub id: u64,
    pub amount: u64,
    pub destination: Pubkey,
    pub timestamp: i64,
}
